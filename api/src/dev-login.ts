import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabaseAdmin } from './lib/supabase-admin';

// ⚠️ TEMPORARY TEST-ONLY BYPASS — see TESTING_NOTES.md at the repo root.
// Mints a real Supabase session for any email without sending a real OTP
// email, so login can be tested without hitting Supabase's email rate limit.
// Refuses to run unless DEV_LOGIN_ENABLED=true is explicitly set.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (process.env.DEV_LOGIN_ENABLED !== 'true') {
    return res.status(403).json({ error: 'Dev login is disabled' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email } = req.body as { email?: string };
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'Missing email' });
  }

  try {
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });
    if (linkError || !linkData?.properties?.email_otp) {
      throw linkError ?? new Error('No email_otp returned');
    }

    const { data: sessionData, error: verifyError } = await supabaseAdmin.auth.verifyOtp({
      email,
      token: linkData.properties.email_otp,
      type: 'email',
    });
    if (verifyError || !sessionData?.session) {
      throw verifyError ?? new Error('No session returned');
    }

    return res.status(200).json({
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
      user_id: sessionData.session.user.id,
    });
  } catch (err: any) {
    console.error('[/api/dev-login]', err);
    return res.status(500).json({ error: 'Dev login failed' });
  }
}
