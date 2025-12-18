
export interface Concept {
  name: string;
  explanation: string;
  application: string;
}

export interface DeepDive {
  context: string;
  reasoning: string;
  implementation: string;
  riskAssessment: string;
}

export type BookType = 'narrative' | 'lesson-driven' | 'philosophy' | 'technical' | 'hybrid';
export type SectionTone = 'emotional' | 'instructional' | 'analytical';
export type ReaderPersona = 'casual' | 'author' | 'serious' | 'founder';
export type MainTab = 'home' | 'chatbot' | 'books';

export interface LearningSection {
  title: string;
  executiveSummary: string; 
  narrativeFlow: string;    
  deepDive?: DeepDive;      
  concepts: Concept[];
  transition?: string;      
  category: 'conceptual' | 'operational' | 'legal' | 'financial' | 'general';
  narrativeAnchor?: string; 
  tone: SectionTone;
  fidelityScore: number;
}

export interface BookOverview {
  totalCoreLessons: number;
  lessonsList: string[];
  reconstructionDisclaimer: string;
  isFullyReconstructed: boolean;
  lastProcessedLessonIndex: number;
  primaryType: BookType;
  secondaryType: string;
  estimatedGenerations: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
  password?: string;
}

export interface Book {
  id: string;
  userId: string; // Scoped to user
  title: string;
  author?: string;
  bookType: BookType;
  persona: ReaderPersona;
  overview: BookOverview;
  canvas: LearningSection[];
  timestamp: number;
  fullText?: string; 
}

export type AppView = 'auth' | 'dashboard' | 'reading' | 'loading';
export type ReadingDepth = 'executive' | 'learning' | 'reference';
