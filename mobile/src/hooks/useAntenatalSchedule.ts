import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { storage } from '../services/storage';
import type { AntenatalContact, Language } from '../types/app';

export function useAntenatalSchedule(language: Language, currentWeek: number) {
  const [contacts, setContacts] = useState<AntenatalContact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cacheKey = `antenatal:${language}`;

    async function load() {
      const cached = await storage.getCache<AntenatalContact[]>(cacheKey);
      let data: AntenatalContact[] = [];

      if (cached && Date.now() - cached.cachedAt < 24 * 60 * 60 * 1000) {
        data = cached.data;
      } else {
        const { data: fetched } = await supabase
          .from('antenatal_schedule')
          .select('*')
          .eq('language', language)
          .order('contact_number');
        if (fetched) {
          data = fetched as AntenatalContact[];
          await storage.setCache(cacheKey, fetched);
        }
      }

      setContacts(data);
      setLoading(false);
    }

    load();
  }, [language]);

  const nextContact = contacts.find((c) => c.gestational_week >= currentWeek);
  const pastContacts = contacts.filter((c) => c.gestational_week < currentWeek);

  return { contacts, loading, nextContact, pastContacts };
}
