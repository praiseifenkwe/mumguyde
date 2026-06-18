import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabaseAdmin } from './lib/supabase-admin';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = authHeader.slice(7);

  const { userId } = req.body as { userId?: string };
  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ error: 'Missing userId' });
  }

  // Verify the JWT belongs to the user being deleted
  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user || user.id !== userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    // Cascade in DB handles child rows (vaccine_history, push_tokens, etc.)
    await supabaseAdmin.from('users').delete().eq('id', userId);
    // Remove auth record — requires service role
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw error;
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[/api/delete-account]', err);
    return res.status(500).json({ error: 'Account deletion failed' });
  }
}
