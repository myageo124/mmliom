
import React from 'react';
import { Book, ReadingDepth, LearningSection } from '../types';
import LoadingOverlay from './LoadingOverlay';

interface LearningCanvasProps {
  book: Book;
  onContinue?: () => void;
  isContinuing?: boolean;
}

const LearningCanvas: React.FC<LearningCanvasProps> = ({ book, onContinue, isContinuing }) => {
  const [depth, setDepth] = React.useState<ReadingDepth>('learning');

  const getCategoryColor = (cat: LearningSection['category']) => {
    switch (cat) {
      case 'legal': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'financial': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'operational': return 'bg-blue-50 text-blue-700 border-blue-200';
      default: return 'bg-neutral-50 text-neutral-600 border-neutral-200';
    }
  };

  const getModulatedLabels = (section: LearningSection) => {
    const type = book.overview.primaryType || book.bookType;
    switch(type) {
      case 'narrative':
        return { summary: "Insight Arc", logic: "Core Subtext", models: "Principles", anchor: "Beat", fidelity: "Fidelity" };
      case 'philosophy':
        return { summary: "First Principle", logic: "Dialectic", models: "Frameworks", anchor: "Reference", fidelity: "Precision" };
      case 'technical':
        return { summary: "Process Step", logic: "System Logic", models: "Rules", anchor: "Case", fidelity: "Accuracy" };
      case 'lesson-driven':
        return { summary: "Distilled Lesson", logic: "Mechanism", models: "Mentals", anchor: "Evidence", fidelity: "Coverage" };
      default:
        return { summary: "Takeaway", logic: "Reasoning", models: "Models", anchor: "Context", fidelity: "Depth" };
    }
  };

  // SOURCE OF TRUTH FOR MATH
  const totalUnits = book.overview.lessonsList.length;
  const lastIndex = book.overview.lastProcessedLessonIndex;
  const completedUnits = Math.min(lastIndex + 1, totalUnits);
  const progressPercent = Math.round((completedUnits / totalUnits) * 100);
  const isActuallyComplete = book.overview.isFullyReconstructed || completedUnits >= totalUnits;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 pb-48 selection:bg-neutral-900 selection:text-white">
      {isContinuing && <LoadingOverlay />}
      
      {/* Precision Navigation */}
      <div className="fixed bottom-0 left-0 w-full z-[80] md:sticky md:top-20 md:bottom-auto md:w-full md:mb-16">
        <div className="bg-white/95 backdrop-blur-xl border-t border-neutral-100 p-4 md:p-1.5 md:rounded-2xl md:shadow-2xl md:shadow-neutral-200/40 md:border md:flex md:justify-center md:mx-auto md:max-w-fit flex justify-around gap-1">
          {[
            { id: 'executive', label: 'Brief' },
            { id: 'learning', label: 'Guided' },
            { id: 'reference', label: 'Reference' }
          ].map((mode) => (
            <button
              key={mode.id}
              onClick={() => setDepth(mode.id as ReadingDepth)}
              className={`flex-1 md:flex-none relative px-8 py-3 md:py-2.5 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest ${
                depth === mode.id ? 'bg-neutral-900 text-white shadow-lg' : 'text-neutral-400 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <header className="mb-32 text-center">
        <div className="flex flex-wrap justify-center mb-8 gap-4">
          <span className="px-4 py-1 bg-white text-neutral-400 rounded-full text-[9px] font-black uppercase tracking-[0.3em] border border-neutral-100 shadow-sm">
            {book.overview.primaryType?.toUpperCase() || "UNIVERSAL ADAPTATION"}
          </span>
          <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-[0.3em] border shadow-sm transition-all duration-700 ${isActuallyComplete ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
            {isActuallyComplete ? 'RECONSTRUCTION LOCKED' : `TRAVERSING (${progressPercent}%)`}
          </span>
        </div>
        
        <h1 className="text-6xl md:text-8xl font-serif mb-12 text-neutral-900 leading-[0.9] tracking-tighter">
          {book.title}
        </h1>

        {/* Cognitive Progress Map */}
        <div className="mb-24 max-w-2xl mx-auto bg-neutral-50/50 border border-neutral-100 p-10 rounded-[3rem] text-left shadow-sm">
          <div className="flex justify-between items-end mb-8">
            <div>
               <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-neutral-400 mb-3">Logical Progress</h2>
               <div className="text-3xl font-serif italic text-neutral-900">
                {completedUnits} <span className="text-neutral-300 text-lg not-italic">of</span> {totalUnits} <span className="text-neutral-300 text-lg not-italic">units locked</span>
               </div>
            </div>
            <div className="text-right">
               <span className="text-xs font-black text-neutral-900">{progressPercent}%</span>
            </div>
          </div>
          
          <div className="w-full h-1 bg-neutral-200 rounded-full mb-12 overflow-hidden">
            <div className="h-full bg-neutral-900 transition-all duration-1000 ease-out" style={{ width: `${progressPercent}%` }}></div>
          </div>

          <div className="space-y-4 max-h-64 overflow-y-auto pr-4 custom-scrollbar">
            {book.overview.lessonsList.map((lesson, idx) => (
              <div key={idx} className={`flex items-start gap-4 transition-all duration-700 ${idx <= lastIndex ? 'opacity-100' : 'opacity-20'}`}>
                <span className={`font-serif italic font-bold shrink-0 w-8 ${idx <= lastIndex ? 'text-neutral-900' : 'text-neutral-200'}`}>
                  L{idx + 1}
                </span>
                <p className="text-sm font-medium leading-relaxed text-neutral-600">{lesson}</p>
                {idx <= lastIndex && (
                  <svg className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                )}
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="space-y-48">
        {book.canvas.map((section, sIdx) => {
          const labels = getModulatedLabels(section);
          return (
            <article key={sIdx} className="relative group/section">
              <header className="mb-12">
                <div className="flex items-center gap-4 mb-6">
                  <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border shadow-sm ${getCategoryColor(section.category)}`}>
                    {section.category}
                  </span>
                  <div className="h-px flex-1 bg-neutral-100"></div>
                  <div className="font-serif text-neutral-200 text-sm italic tracking-widest">LOCKED UNIT {String(sIdx + 1).padStart(2, '0')}</div>
                </div>
                <h2 className="text-4xl md:text-5xl font-serif text-neutral-900 leading-[1.1] font-bold tracking-tight">
                  {section.title}
                </h2>
              </header>

              <div className="space-y-16">
                <div className="border-l-4 border-neutral-900 pl-8 py-8 bg-neutral-50/50 rounded-r-3xl">
                  <h3 className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.3em] mb-4">{labels.summary}</h3>
                  <p className="text-2xl md:text-3xl font-serif text-neutral-800 leading-tight font-bold">
                    {section.executiveSummary}
                  </p>
                </div>

                {depth !== 'executive' && (
                  <div className="space-y-16">
                    {section.narrativeAnchor && (
                      <div className="bg-neutral-50/50 border border-neutral-100 p-8 rounded-[2rem] text-neutral-500 italic font-serif leading-relaxed">
                        <span className="text-[9px] font-black uppercase tracking-widest text-neutral-300 block mb-3">{labels.anchor}</span>
                        "{section.narrativeAnchor}"
                      </div>
                    )}
                    
                    <div className="max-w-none">
                      <h3 className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.3em] mb-6">{labels.logic}</h3>
                      <div className="text-lg text-neutral-700 leading-relaxed space-y-8 font-light">
                        {section.narrativeFlow.split('\n').map((p, i) => <p key={i}>{p}</p>)}
                      </div>
                    </div>

                    <div className="grid gap-8 grid-cols-1 md:grid-cols-2">
                      {section.concepts.map((concept, cIdx) => (
                        <div key={cIdx} className="bg-white border border-neutral-100 p-8 rounded-[2.5rem] hover:border-neutral-900 transition-all duration-500 shadow-sm hover:shadow-xl hover:shadow-neutral-200/20">
                          <h4 className="text-xl font-bold mb-4 text-neutral-900">{concept.name}</h4>
                          <p className="text-neutral-600 mb-8 leading-relaxed font-light text-sm">{concept.explanation}</p>
                          <div className="pt-6 border-t border-neutral-50">
                            <span className="text-[9px] font-black uppercase tracking-widest text-neutral-400 block mb-2">Cognitive Link</span>
                            <p className="text-sm text-neutral-800 font-semibold italic">"{concept.application}"</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {depth === 'reference' && section.deepDive && (
                      <div className="bg-neutral-900 text-white rounded-[3rem] p-12 md:p-16 border border-white/5">
                        <div className="flex items-center gap-4 mb-12">
                          <span className="text-[10px] font-black uppercase tracking-[0.5em] text-neutral-500">FIDELITY LAYER</span>
                          <span className="ml-auto text-[9px] font-black text-neutral-600 uppercase border border-neutral-800 px-2 py-0.5 rounded">NODEConf: {(section.fidelityScore * 100).toFixed(1)}%</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                          <div className="space-y-8">
                            <div><h4 className="text-[9px] font-black text-neutral-600 uppercase tracking-widest mb-3">Reasoning Chain</h4><p className="text-neutral-400 text-xs leading-relaxed">{section.deepDive.reasoning}</p></div>
                            <div><h4 className="text-[9px] font-black text-neutral-600 uppercase tracking-widest mb-3">Structural Source</h4><p className="text-neutral-400 text-xs leading-relaxed">{section.deepDive.context}</p></div>
                          </div>
                          <div className="space-y-8">
                            <div className="p-6 bg-neutral-800/40 rounded-2xl"><h4 className="text-[9px] font-black text-neutral-500 uppercase tracking-widest mb-3">Transferable Competence</h4><p className="text-neutral-100 text-xs leading-relaxed font-semibold">{section.deepDive.implementation}</p></div>
                            <div className="p-6 bg-amber-900/10 rounded-2xl border border-amber-500/10"><h4 className="text-[9px] font-black text-amber-600 uppercase tracking-widest mb-3">Contextual Risk</h4><p className="text-amber-100/60 text-xs leading-relaxed italic">{section.deepDive.riskAssessment}</p></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!isActuallyComplete && onContinue && (
        <div className="mt-32 p-12 bg-neutral-900 text-white rounded-[3rem] shadow-2xl shadow-neutral-900/40 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-neutral-700">
             <div className="h-full bg-emerald-400 transition-all duration-1000" style={{ width: `${progressPercent}%` }}></div>
          </div>
          <h3 className="text-3xl font-serif mb-4 italic">Extend Mastery.</h3>
          <p className="text-neutral-400 text-base mb-10 max-w-md mx-auto leading-relaxed font-light">
             System is at {progressPercent}% completion. Distill the next units from the book map. Absolute lock prevents duplication.
          </p>
          <button 
            onClick={onContinue}
            disabled={isContinuing}
            className="px-14 py-6 bg-white text-neutral-900 rounded-full font-black text-[11px] tracking-[0.4em] uppercase hover:scale-105 active:scale-95 transition-all shadow-xl disabled:opacity-50 disabled:scale-100 flex items-center gap-4 mx-auto"
          >
            {isContinuing ? 'Distilling sequence...' : 'Extend Sequence'}
          </button>
        </div>
      )}

      {isActuallyComplete && (
        <div className="mt-32 p-16 bg-emerald-50 border border-emerald-100 rounded-[3rem] text-center shadow-sm">
           <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-emerald-500/20">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
           </div>
           <h3 className="text-3xl font-serif text-emerald-900 mb-4">Competence Achieved.</h3>
           <p className="text-emerald-700/70 text-sm max-w-md mx-auto leading-relaxed font-semibold">
              Reconstruction concluded. All {totalUnits} identified logical units have been distilled. You now possess transferable competence to explain, teach, and apply these frameworks.
           </p>
        </div>
      )}

      <footer className="mt-64 pt-32 border-t border-neutral-100 text-center">
        <p className="text-neutral-300 text-[10px] font-black mb-16 tracking-[0.8em] uppercase">
          {isActuallyComplete ? 'RECONSTRUCTION CONCLUDED' : `SEQUENCE LOCKED AT ${progressPercent}%`}
        </p>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="group inline-flex flex-col items-center">
          <div className="w-16 h-16 rounded-full border border-neutral-200 flex items-center justify-center group-hover:bg-neutral-900 group-hover:text-white transition-all duration-700 mb-6 group-hover:-translate-y-2">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
          </div>
          <span className="text-[10px] font-black text-neutral-900 uppercase tracking-[0.4em]">Back to Top</span>
        </button>
      </footer>
    </div>
  );
};

export default LearningCanvas;
