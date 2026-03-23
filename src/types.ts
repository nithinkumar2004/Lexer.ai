export type ToolType = 'humanize' | 'paraphrase' | 'summarize' | 'grammar' | 'note' | 'detect' | 'plagiarism';

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  createdAt: string;
}

export interface Document {
  id?: string;
  userId: string;
  title: string;
  content: string;
  type: ToolType;
  similarityScore?: number;
  aiScore?: number;
  perplexity?: number;
  burstiness?: number;
  sourcesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AIResponse {
  text: string;
  error?: string;
}
