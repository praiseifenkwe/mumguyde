import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { storage } from '../services/storage';
import type { DangerSign } from '../types/app';
import type { Language } from '../types/app';

export function useDangerSigns(language: Language, category?: DangerSign['category']) {
  const [signs, setSigns] = useState<DangerSign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cacheKey = `danger:${language}`;

    async function load() {
      const cached = await storage.getCache<DangerSign[]>(cacheKey);
      let allSigns: DangerSign[] = [];

      if (cached && Date.now() - cached.cachedAt < 7 * 24 * 60 * 60 * 1000) {
        allSigns = cached.data;
      } else {
        const { data } = await supabase
          .from('danger_signs')
          .select('*')
          .eq('language', language);
        if (data) {
          allSigns = data as DangerSign[];
          await storage.setCache(cacheKey, data);
        }
      }

      setSigns(category ? allSigns.filter((s) => s.category === category) : allSigns);
      setLoading(false);
    }

    load();
  }, [language, category]);

  return { signs, loading };
}
