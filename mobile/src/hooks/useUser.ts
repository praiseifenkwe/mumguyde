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

  useEffect(() => {
    if (!session?.user || profile) return;

    supabase
      .from('users')
      .select('*')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setProfile(data as UserProfile);
          i18n.changeLanguage(data.language);
        }
      });
  }, [session?.user?.id]);

  return { profile };
}
