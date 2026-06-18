import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { BabyMilestone, Language } from '../types/app';

const CACHE_KEY = (language: Language) => `baby_milestones_${language}`;
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export function useBabyMilestones(language: Language) {
  const [milestones, setMilestones] = useState<BabyMilestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const cacheKey = CACHE_KEY(language);
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_TTL_MS) {
            if (!cancelled) {
              setMilestones(data);
              setLoading(false);
            }
            return;
          }
        }

        const { data, error: dbErr } = await supabase
          .from('baby_milestones')
          .select('*')
          .eq('language', language)
          .order('age_in_months', { ascending: true });

        if (dbErr) throw new Error(dbErr.message);
        if (!cancelled) {
          setMilestones(data ?? []);
          setLoading(false);
          await AsyncStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }));
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, [language]);

  function getMilestoneForAge(ageInMonths: number): BabyMilestone | null {
    const MILESTONE_AGES = [1, 2, 3, 4, 6, 9, 12, 15, 18];
    let closest = MILESTONE_AGES[0];
    for (const age of MILESTONE_AGES) {
      if (ageInMonths >= age) closest = age;
      else break;
    }
    return milestones.find(m => m.age_in_months === closest) ?? null;
  }

  return { milestones, loading, error, getMilestoneForAge };
}
