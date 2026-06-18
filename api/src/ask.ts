import type { VercelRequest, VercelResponse } from '@vercel/node';
import { askSchema } from './lib/validators';
import { askMamaBot, askVaxLlama, translate9jaToEng, translateEngTo9ja } from './lib/huggingface';
import { checkRateLimit } from './lib/rate-limiter';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ?? 'unknown';
  const { limited } = checkRateLimit(ip);
  if (limited) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  }

  const parsed = askSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
  }

  const { question, language, topic = 'pregnancy' } = parsed.data;

  try {
    let englishQuestion = question;
    if (language !== 'en') {
      englishQuestion = await translate9jaToEng(question);
    }

    const englishAnswer = topic === 'vaccine'
      ? await askVaxLlama(englishQuestion)
      : await askMamaBot(englishQuestion);

    let finalAnswer = englishAnswer;
    if (language !== 'en') {
      finalAnswer = await translateEngTo9ja(englishAnswer, language as 'yo' | 'ig' | 'ha');
    }

    return res.status(200).json({ answer: finalAnswer });
  } catch (err: any) {
    if (err.code === 'MODEL_LOADING') {
      return res.status(503).json({ error: 'AI assistant is warming up. Please try again in 30 seconds.' });
    }
    console.error('[/api/ask]', err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
