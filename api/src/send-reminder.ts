import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabaseAdmin } from './lib/supabase-admin';
import { sendExpoPushBatch } from './lib/expo-push';
import type { PushMessage } from './lib/expo-push';

function daysPregnant(dueDate: string): number {
  const due = new Date(dueDate);
  const today = new Date();
  const daysUntilDue = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return 280 - daysUntilDue;
}

function currentWeek(dueDate: string): number {
  return Math.max(1, Math.min(40, Math.floor(daysPregnant(dueDate) / 7)));
}

function babyAgeDays(babyDob: string): number {
  const dob = new Date(babyDob);
  const today = new Date();
  return Math.max(0, Math.round((today.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24)));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Verify cron secret to prevent unauthorized calls
  const authHeader = req.headers['authorization'];
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const messages: PushMessage[] = [];

  try {
    // ─── Pregnant users: weekly pregnancy tip ─────────────────────────────
    const { data: pregnantUsers } = await supabaseAdmin
      .from('users')
      .select('id, due_date, language')
      .eq('status', 'pregnant')
      .not('due_date', 'is', null);

    if (pregnantUsers) {
      for (const user of pregnantUsers) {
        const week = currentWeek(user.due_date!);

        const { data: tokens } = await supabaseAdmin
          .from('push_tokens')
          .select('token')
          .eq('user_id', user.id);

        if (!tokens?.length) continue;

        for (const { token } of tokens) {
          messages.push({
            to: token,
            title: `Week ${week} Update`,
            body: `You are ${week} weeks pregnant. Open MumGuide to see this week's pregnancy guide.`,
            data: { type: 'weekly_pregnancy', week },
          });
        }

        await supabaseAdmin.from('notifications_log').insert({
          user_id: user.id,
          type: `weekly_pregnancy_week_${week}`,
        });
      }
    }

    // ─── Delivered users: upcoming vaccine reminders ───────────────────────
    // Fetch schedule from DB (English entries give age_in_days for all languages)
    const { data: scheduleRows } = await supabaseAdmin
      .from('vaccine_schedule')
      .select('age_in_days, age_label')
      .eq('language', 'en')
      .order('age_in_days');
    const VACCINE_SCHEDULE = (scheduleRows ?? []) as { age_in_days: number; age_label: string }[];

    const { data: deliveredUsers } = await supabaseAdmin
      .from('users')
      .select('id, baby_dob, language')
      .eq('status', 'delivered')
      .not('baby_dob', 'is', null);

    if (deliveredUsers) {
      for (const user of deliveredUsers) {
        const ageInDays = babyAgeDays(user.baby_dob!);

        const { data: givenVaccines } = await supabaseAdmin
          .from('vaccine_history')
          .select('age_label')
          .eq('user_id', user.id);
        const givenLabels = new Set((givenVaccines ?? []).map((v: { age_label: string }) => v.age_label));

        const upcoming = VACCINE_SCHEDULE.filter(
          (v) => !givenLabels.has(v.age_label) && v.age_in_days > ageInDays && v.age_in_days - ageInDays <= 7
        );

        if (!upcoming.length) continue;

        const { data: tokens } = await supabaseAdmin
          .from('push_tokens')
          .select('token')
          .eq('user_id', user.id);

        if (!tokens?.length) continue;

        for (const vaccine of upcoming) {
          const daysUntil = vaccine.age_in_days - ageInDays;

          for (const { token } of tokens) {
            messages.push({
              to: token,
              title: `Vaccine Due Soon`,
              body: daysUntil === 0
                ? `Your baby's ${vaccine.age_label} vaccines are due TODAY. Go to your nearest health center.`
                : `Your baby's ${vaccine.age_label} vaccines are due in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}. Plan your health center visit.`,
              data: { type: 'vaccine_reminder', age_label: vaccine.age_label },
            });
          }

          await supabaseAdmin.from('notifications_log').insert({
            user_id: user.id,
            type: `vaccine_reminder_${vaccine.age_label.replace(/\s/g, '_')}`,
          });
        }
      }
    }

    if (messages.length > 0) {
      await sendExpoPushBatch(messages);
    }

    return res.status(200).json({ sent: messages.length });
  } catch (err) {
    console.error('[/api/send-reminder]', err);
    return res.status(500).json({ error: 'Reminder send failed' });
  }
}
