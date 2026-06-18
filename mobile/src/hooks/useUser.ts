import { useEffect } from 'react';
import { useUserStore } from '../store/userStore';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../services/supabase';
import i18n from '../i18n';
import type { UserProfile } from '../types/app';

export function useUser() {
  const profile = useUserStore((s) => s.profile);
  const setProfile = useUserStore((s) => s.setProfile);
  const session = useAuthStore((s) => s.session);
  const setSession = useAuthStore((s) => s.setSession);

  useEffect(() => {
    if (!session?.user || profile) return;

    supabase
      .from('users')
      .select('*')
      .eq('id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (data) {
          setProfile(data as UserProfile);
          i18n.changeLanguage(data.language);
        } else if (error) {
          // Authenticated but no matching profile row (e.g. the users table
          // was reset while the auth session survived) — sign out so the
          // app routes back to login instead of spinning forever.
          console.error('[useUser] profile fetch failed, signing out:', error.message);
          supabase.auth.signOut().then(() => {
            setSession(null);
            setProfile(null);
          });
        }
      });
  }, [session?.user?.id]);

  return { profile };
}
