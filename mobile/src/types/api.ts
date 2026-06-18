import type { Language } from './app';

export interface AskRequest {
  question: string;
  language: Language;
  topic?: 'pregnancy' | 'vaccine';
}

export interface AskResponse {
  answer: string;
}

export interface RegisterTokenRequest {
  userId: string;
  token: string;
  platform: 'ios' | 'android';
}
