import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { storage } from '../services/storage';
import type { PregnancyContent } from '../types/app';
import type { Language } from '../types/app';

export function useWeeklyContent(week: number, language: Language) {
  const [content, setContent] = useState<PregnancyContent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!week) {
      setContent(null);
      setLoading(false);
      return;
    }

    const cacheKey = `pregnancy:${week}:${language}`;

    async function load() {
      const cached = await storage.getCache<PregnancyContent>(cacheKey);
      if (cached) {
        setContent(cached.data);
        setLoading(false);
        if (Date.now() - cached.cachedAt < 24 * 60 * 60 * 1000) return;
      }

      const { data } = await supabase
        .from('pregnancy_content')
        .select('*')
        .eq('week', week)
        .eq('language', language)
        .single();

      if (data) {
        setContent(data as PregnancyContent);
        await storage.setCache(cacheKey, data);
      }
      setLoading(false);
    }

    load();
  }, [week, language]);

  return { content, loading };
}
