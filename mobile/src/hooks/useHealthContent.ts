import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { HealthContent, HealthContentCategory, Language } from '../types/app';

const CACHE_KEY = (category: HealthContentCategory, language: Language) =>
  `health_content_${category}_${language}`;
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export function useHealthContent(category: HealthContentCategory, language: Language) {
  const [items, setItems] = useState<HealthContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const cacheKey = CACHE_KEY(category, language);
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_TTL_MS) {
            if (!cancelled) {
              setItems(data);
              setLoading(false);
            }
            return;
          }
        }

        const { data, error: dbErr } = await supabase
          .from('health_content')
          .select('*')
          .eq('category', category)
          .eq('language', language)
          .order('sort_order', { ascending: true });

        if (dbErr) throw new Error(dbErr.message);
        if (!cancelled) {
          setItems(data ?? []);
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
  }, [category, language]);

  return { items, loading, error };
}
