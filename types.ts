
export enum CognitiveLevel {
  LEVEL_3 = 3, // Deep Integration
  LEVEL_2 = 2, // Standard Reasoning
  LEVEL_1 = 1, // Concrete Lite
  LEVEL_0 = 0  // Support Mode
}

export enum AudioStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED'
}

export type UserRole = 'Student' | 'TA' | 'Professor';

export type SupportNeed = 'ADHD' | 'Dyslexia' | 'Slow Learner' | 'Neurodivergent';

export interface UserProfile {
  id: string;
  fullName: string;
  university: string; // Used as School Name
  year: string;
  role: UserRole;
  supportNeeds: SupportNeed[];
  createdAt: number;
}

export interface UserSettings {
  explainItBackEnabled: boolean;
}

export interface DocumentSection {
  title: string;
  content: string;
}

export interface SectionSummary {
  title: string;
  summary: string;
  level: CognitiveLevel;
  date: number;
}

export interface InlineTextExplanation {
  summary: string;
  steps: string[];
  example?: string;
  tts: string;
  terms: string[];
}

export interface InlineTermDefinition {
  definition: string;
  example: string;
  prerequisite?: string;
}

export interface InlineGraphExplanation {
  interpretation: string;
  axisExplain: string;
  realExample: string;
  simpleGraphHint: string;
}

export interface InlineExplanation {
  id: string;
  selection: string;
  type: 'text' | 'term' | 'graph';
  content: InlineTextExplanation | InlineTermDefinition | InlineGraphExplanation;
  level: CognitiveLevel;
  timestamp: number;
}

export interface ExplanationContent {
  text: string;
  visualDescription?: string;
  voiceText: string;
  level: CognitiveLevel;
  prerequisites?: string[];
  humanInstructorQuestion?: string;
}

export interface InstructorQuestion {
  subject: string;
  body: string;
  context: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  explanation?: ExplanationContent;
  isSummary?: boolean;
  inlineExplanations?: InlineExplanation[];
  isVerificationPrompt?: boolean;
  instructorQuestion?: InstructorQuestion;
  // Visual Simplification Fields
  canSimplifyVisual?: boolean;
  generatedVisual?: string; // base64 data URI
  sectionIndex?: number; // Tracks which document section this message explains
}

export interface StudySession {
  id: string;
  title: string;
  date: number;
  status: 'active' | 'completed';
  material: string;
  image?: string;
  currentLevel: CognitiveLevel;
  baselineLevel: CognitiveLevel;
  messages: Message[];
  sections?: DocumentSection[];
  activeSectionIndex?: number;
  sectionSummaries?: SectionSummary[];
  flashcards?: Flashcard[];
  quiz?: QuizQuestion[];
}

export interface Summary {
  id: string;
  sessionId: string;
  sessionTitle: string;
  content: string;
  date: number;
  level: CognitiveLevel;
  exportMarkdown?: string;
}

export type TextLevelMap = Record<string, CognitiveLevel>;
