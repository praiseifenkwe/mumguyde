import type { AskRequest, AskResponse, RegisterTokenRequest } from '../types/api';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000';

async function post<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw Object.assign(new Error(error.error ?? 'Request failed'), { status: response.status });
  }

  return response.json();
}

export const api = {
  ask: (req: AskRequest) => post<AskRequest, AskResponse>('/api/ask', req),
  registerToken: (req: RegisterTokenRequest) => post<RegisterTokenRequest, { success: boolean }>('/api/register-token', req),

  warmUp: async () => {
    const warmupQuestion = 'Hi';
    Promise.all([
      post('/api/ask', { question: warmupQuestion, language: 'en', topic: 'pregnancy' }).catch(() => null),
      post('/api/ask', { question: warmupQuestion, language: 'en', topic: 'vaccine' }).catch(() => null),
    ]);
  },
};
