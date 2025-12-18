
import React, { useState, useEffect, useCallback } from 'react';
import { Book, AppView, ReaderPersona, User, MainTab } from './types';
import { extractTextFromPDF } from './services/pdfService';
import { generateLearningCanvas } from './services/geminiService';
import { supabase } from './services/supabaseClient';
import Navbar from './components/Navbar';
import LearningCanvas from './components/LearningCanvas';
import LoadingOverlay from './components/LoadingOverlay';
import Auth from './components/Auth';

const personaLabels: Record<ReaderPersona, string> = {
  casual: "Casual",
  author: "Author's Voice",
  serious: "Serious",
  founder: "Founder"
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<AppView>('auth');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [books, setBooks] = useState<Book[]>([]);
  const [currentBook, setCurrentBook] = useState<Book | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [persona, setPersona] = useState<ReaderPersona>('author');
  const [isExtending, setIsExtending] = useState(false);

  // SUPABASE AUTH INITIALIZATION & LISTENER
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setCurrentUser({
          id: session.user.id,
          email: session.user.email || '',
          username: session.user.user_metadata?.username || session.user.email?.split('@')[0] || 'User'
        });
        setView('dashboard');
      } else {
        setView('auth');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setCurrentUser({
          id: session.user.id,
          email: session.user.email || '',
          username: session.user.user_metadata?.username || session.user.email?.split('@')[0] || 'User'
        });
        setView('dashboard');
      } else {
        setCurrentUser(null);
        setBooks([]);
        setView('auth');
        setCurrentBook(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // FETCH BOOKS FROM CLOUD
  const fetchBooks = useCallback(async (forceRetry = false) => {
    if (!currentUser) return;
    if (forceRetry) setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from('books')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('timestamp', { ascending: false });

      if (fetchError) {
        console.error("Cloud Fetch Error Details:", fetchError);
        const msg = fetchError.message.toLowerCase();
        const isTableMissing = 
          fetchError.code === '42P01' || 
          msg.includes("public.books") || 
          msg.includes("schema cache") ||
          msg.includes("not found") ||
          msg.includes("does not exist");
        
        if (isTableMissing) {
          setError("DATABASE_TABLE_MISSING");
        } else {
          setError(`Database Error: ${fetchError.message}`);
        }
        return;
      }

      setError(null);
      if (data) {
        const mappedBooks: Book[] = data.map(item => ({
          id: item.id,
          userId: item.user_id,
          title: item.title,
          bookType: item.book_type,
          persona: item.persona,
          overview: item.overview,
          canvas: item.canvas,
          timestamp: item.timestamp,
          fullText: item.full_text
        }));
        setBooks(mappedBooks);
      }
    } catch (e: any) {
       console.error("Unexpected fetch failure:", e);
       setError(`System failure: ${e.message}`);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const saveBookToCloud = async (book: Book) => {
    if (!currentUser) return;
    
    const { error: upsertError } = await supabase
      .from('books')
      .upsert({
        id: book.id,
        user_id: currentUser.id,
        title: book.title,
        book_type: book.bookType,
        persona: book.persona,
        overview: book.overview,
        canvas: book.canvas,
        timestamp: book.timestamp,
        full_text: book.fullText
      });

    if (upsertError) {
      console.error("Cloud Save Error:", upsertError.message);
      if (upsertError.message.includes("books") || upsertError.message.includes("schema cache")) {
        setError("DATABASE_TABLE_MISSING");
      } else {
        setError(`Failed to save to cloud: ${upsertError.message}`);
      }
    }
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setView('dashboard');
    setActiveTab('home');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !currentUser) return;

    if (file.type !== 'application/pdf') {
      setError("Please upload a standard PDF document.");
      return;
    }

    try {
      setView('loading');
      setError(null);
      
      const text = await extractTextFromPDF(file);
      if (!text || text.length < 100) {
        throw new Error("PDF text content is too sparse for reconstruction.");
      }

      const { canvas, type, overview } = await generateLearningCanvas(text, persona);
      
      const newBook: Book = {
        id: Math.random().toString(36).substr(2, 9),
        userId: currentUser.id,
        title: file.name.replace('.pdf', ''),
        canvas: canvas,
        overview: overview,
        bookType: type,
        persona: persona,
        timestamp: Date.now(),
        fullText: text 
      };

      await saveBookToCloud(newBook);
      setBooks(prev => [newBook, ...prev]);
      setCurrentBook(newBook);
      setView('reading');
    } catch (err: any) {
      setError(err.message || "Cognitive traversal failed due to structural inconsistency.");
      setView('dashboard');
    }
  };

  const handleExtendBook = async () => {
    if (!currentBook || !currentBook.fullText || !currentUser) return;
    
    try {
      setIsExtending(true);
      const { canvas, overview } = await generateLearningCanvas(
        currentBook.fullText, 
        currentBook.persona, 
        currentBook.overview
      );

      if (canvas.length === 0 && !overview.isFullyReconstructed) {
        throw new Error("No new logical units detected in this sequence.");
      }

      const updatedBook: Book = {
        ...currentBook,
        canvas: [...currentBook.canvas, ...canvas],
        overview: overview
      };

      await saveBookToCloud(updatedBook);
      setBooks(prev => prev.map(b => b.id === updatedBook.id ? updatedBook : b));
      setCurrentBook(updatedBook);
    } catch (err: any) {
      alert(err.message || "Reconstruction stalled. Try adjusting reading mode.");
    } finally {
      setIsExtending(false);
    }
  };

  const openBook = async (book: Book) => {
    setCurrentBook(book);
    setView('reading');
    setActiveTab('books');
    window.scrollTo(0, 0);
  };

  const deleteBook = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Permanently remove this cognitive volume from cloud storage?")) {
      const { error: deleteError } = await supabase
        .from('books')
        .delete()
        .eq('id', id);

      if (deleteError) {
        alert("Failed to delete from cloud: " + deleteError.message);
        return;
      }

      setBooks(prev => prev.filter(b => b.id !== id));
      if (currentBook?.id === id) setCurrentBook(null);
    }
  };

  // NAVIGATION COMPONENT
  const SegmentedTabs = () => (
    <div className="flex justify-center my-8">
      <div className="bg-neutral-100/50 p-1.5 rounded-3xl flex gap-1 border border-neutral-100 shadow-sm backdrop-blur-sm">
        {(['books', 'chatbot', 'home'] as MainTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${
              activeTab === tab 
              ? 'bg-neutral-900 text-white shadow-xl shadow-neutral-900/20' 
              : 'text-neutral-400 hover:text-neutral-900 hover:bg-white'
            }`}
          >
            {tab === 'books' ? 'Book Read' : tab === 'chatbot' ? 'AI Chatbot' : 'Home'}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50/50 selection:bg-neutral-900 selection:text-white overflow-hidden">
      {view === 'auth' ? (
        <Auth onLogin={handleLogin} />
      ) : (
        <div className="flex-1 p-4 md:p-6 flex flex-col h-screen overflow-hidden">
          {/* Main Content Area - Inset and Rounded */}
          <div className="flex-1 bg-white rounded-[3rem] border border-neutral-100 shadow-2xl shadow-neutral-200/50 overflow-hidden flex flex-col relative">
            <Navbar onGoHome={() => setActiveTab('home')} user={currentUser} onLogout={handleLogout} />
            
            <div className="flex-1 overflow-y-auto custom-scrollbar relative">
              {view === 'loading' && <LoadingOverlay />}

              {/* Tab Navigation Segmented Bar */}
              <SegmentedTabs />

              {activeTab === 'home' && (
                <div className="max-w-7xl mx-auto px-6 py-16 text-center">
                  {/* Home Page Content - Blank */}
                </div>
              )}

              {activeTab === 'chatbot' && (
                <div className="max-w-7xl mx-auto px-6 py-16">
                  <header className="mb-20 text-center md:text-left">
                    <span className="text-[10px] font-black uppercase tracking-[0.4em] text-neutral-400 mb-6 block">Cognitive Assistant</span>
                    <h1 className="text-6xl md:text-7xl font-serif text-neutral-900 mb-8 leading-[0.9] tracking-tighter">
                      AI <br/><span className="italic text-neutral-300">Chatbot.</span>
                    </h1>
                  </header>
                  <div className="h-[400px] border border-dashed border-neutral-100 rounded-[3rem] flex items-center justify-center">
                    <p className="text-neutral-300 italic font-serif text-xl">System interface pending implementation.</p>
                  </div>
                </div>
              )}

              {activeTab === 'books' && (
                <div className="max-w-7xl mx-auto px-6 pb-24">
                  {view === 'dashboard' && (
                    <div className="py-8 md:py-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
                      {error === "DATABASE_TABLE_MISSING" && (
                        <div className="mb-12 p-8 bg-red-50 border border-red-100 rounded-[3rem] shadow-2xl shadow-red-200/50">
                          <div className="flex items-start gap-6">
                            <div className="w-12 h-12 bg-red-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-red-600/30">
                              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                            </div>
                            <div className="flex-1">
                              <h3 className="text-xl font-bold text-red-900 mb-2">Supabase Table Sync Required</h3>
                              <p className="text-sm text-red-700/80 font-medium mb-6 leading-relaxed">
                                Lumina can't find the 'books' table. If you just created it, click <strong>"Retry Sync"</strong> below. 
                              </p>
                              <div className="bg-neutral-900 rounded-3xl p-6 shadow-2xl">
                                <pre className="text-[10px] font-mono text-neutral-300 overflow-x-auto leading-relaxed whitespace-pre">
{`CREATE TABLE public.books (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  title TEXT NOT NULL,
  book_type TEXT,
  persona TEXT,
  overview JSONB,
  canvas JSONB,
  full_text TEXT,
  timestamp BIGINT DEFAULT (extract(epoch from now()) * 1000)
);

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own books" 
ON public.books FOR ALL USING (auth.uid() = user_id);`}
                                </pre>
                              </div>
                              <div className="mt-6 flex items-center gap-4">
                                <button onClick={() => fetchBooks(true)} className="text-xs font-black uppercase tracking-widest bg-red-600 text-white px-8 py-4 rounded-xl hover:bg-red-700 transition-all shadow-xl shadow-red-600/20 active:scale-95">Retry Sync Now</button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="mb-12 flex flex-col items-center md:items-start">
                         <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-4">Reading Persona</h2>
                         <div className="bg-white border border-neutral-100 p-1.5 rounded-2xl flex flex-wrap gap-1 shadow-sm">
                            {(['casual', 'author', 'serious', 'founder'] as ReaderPersona[]).map((p) => (
                              <button
                                key={p}
                                onClick={() => setPersona(p)}
                                className={`px-7 py-2.5 rounded-xl text-xs font-bold transition-all ${
                                  persona === p 
                                  ? 'bg-neutral-900 text-white shadow-lg' 
                                  : 'text-neutral-400 hover:text-neutral-900 hover:bg-neutral-50'
                                }`}
                              >
                                {personaLabels[p]}
                              </button>
                            ))}
                         </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                        <div className="lg:col-span-5">
                          <label className="relative group block cursor-pointer h-full">
                            <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
                            <div className="border border-neutral-200 rounded-[3rem] p-12 h-full min-h-[400px] flex flex-col items-center justify-center text-center transition-all bg-white hover:border-neutral-900 hover:shadow-2xl hover:shadow-neutral-200/40 group-active:scale-[0.98]">
                              <div className="w-20 h-20 bg-neutral-900 text-white rounded-[2rem] flex items-center justify-center mb-8 shadow-2xl shadow-neutral-900/20 group-hover:-translate-y-2 transition-transform duration-700">
                                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                </svg>
                              </div>
                              <h3 className="text-2xl font-serif mb-3 tracking-tight">Initiate Sequence</h3>
                              <p className="text-neutral-400 text-sm max-w-[240px] leading-relaxed">
                                PDF Reconstruction Protocol active.
                              </p>
                            </div>
                          </label>
                        </div>

                        <div className="lg:col-span-7">
                          <div className="flex items-center justify-between mb-8 pb-4 border-b border-neutral-100">
                            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-neutral-400">Distilled Volumes</h2>
                            <div className="flex items-center gap-4">
                              <button onClick={() => fetchBooks(true)} className="text-[9px] font-bold text-neutral-400 hover:text-neutral-900">REFRESH</button>
                              <span className="text-[10px] font-bold text-neutral-900 bg-neutral-100 px-2.5 py-1 rounded-md">{books.length} ACTIVE</span>
                            </div>
                          </div>

                          {books.length === 0 ? (
                            <div className="h-full min-h-[400px] border border-dashed border-neutral-200 rounded-[3rem] flex items-center justify-center">
                              <p className="text-neutral-300 font-serif italic text-xl">Cloud library vacant.</p>
                            </div>
                          ) : (
                            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                              {books.map((book) => (
                                <div key={book.id} onClick={() => openBook(book)} className="group bg-white border border-neutral-100 rounded-[2rem] p-8 hover:border-neutral-900 hover:shadow-2xl hover:shadow-neutral-200/40 transition-all cursor-pointer flex items-center gap-6">
                                  <div className="w-16 h-16 bg-neutral-50 rounded-2xl flex items-center justify-center text-neutral-300 group-hover:bg-neutral-900 group-hover:text-white transition-all duration-500 shrink-0">
                                     <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.168.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <h3 className="text-2xl font-serif font-bold text-neutral-900 truncate tracking-tight mb-2">{book.title}</h3>
                                    <div className="flex items-center gap-4">
                                      <span className="text-[9px] font-black uppercase tracking-widest text-neutral-400">{book.overview.primaryType}</span>
                                      <span className="w-1 h-1 rounded-full bg-neutral-200"></span>
                                      <span className="text-[9px] font-bold text-neutral-800 bg-neutral-100 px-2 py-0.5 rounded">{personaLabels[book.persona]}</span>
                                    </div>
                                  </div>
                                  <button onClick={(e) => deleteBook(book.id, e)} className="opacity-0 group-hover:opacity-100 text-neutral-300 hover:text-red-500 transition-all p-3">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {view === 'reading' && currentBook && (
                    <div className="bg-white min-h-screen">
                      <LearningCanvas 
                        book={currentBook} 
                        onContinue={currentBook.fullText ? handleExtendBook : undefined}
                        isContinuing={isExtending}
                      />
                      <div className="fixed bottom-12 right-12 z-[100]">
                        <button 
                          onClick={() => setView('dashboard')}
                          className="bg-neutral-900 text-white px-10 py-6 rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-4 font-black text-[10px] tracking-[0.4em] uppercase"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                          <span>Dashboard</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
