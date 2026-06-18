import type { VercelRequest, VercelResponse } from '@vercel/node';
import { registerTokenSchema } from './lib/validators';
import { supabaseAdmin } from './lib/supabase-admin';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const parsed = registerTokenSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
  }

  const { userId, token, platform } = parsed.data;

  const { error } = await supabaseAdmin
    .from('push_tokens')
    .upsert({ user_id: userId, token, platform }, { onConflict: 'token' });

  if (error) {
    console.error('[/api/register-token]', error);
    return res.status(500).json({ error: 'Failed to register push token' });
  }

  return res.status(200).json({ success: true });
}
