import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { PostnatalScheduleEntry, PostnatalHistoryEntry, Language } from '../types/app';

const SCHEDULE_CACHE_KEY = (language: Language) => `postnatal_schedule_${language}`;
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export function usePostnatalSchedule(language: Language, userId: string | null) {
  const [schedule, setSchedule] = useState<PostnatalScheduleEntry[]>([]);
  const [history, setHistory] = useState<PostnatalHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadSchedule() {
    const cacheKey = SCHEDULE_CACHE_KEY(language);
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_TTL_MS) {
        return data as PostnatalScheduleEntry[];
      }
    }
    const { data, error: dbErr } = await supabase
      .from('postnatal_schedule')
      .select('*')
      .eq('language', language)
      .order('visit_number', { ascending: true });
    if (dbErr) throw new Error(dbErr.message);
    await AsyncStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }));
    return data ?? [];
  }

  async function loadHistory(uid: string) {
    const { data, error: dbErr } = await supabase
      .from('postnatal_history')
      .select('*')
      .eq('user_id', uid)
      .order('visit_number', { ascending: true });
    if (dbErr) throw new Error(dbErr.message);
    return data ?? [];
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [scheduleData, historyData] = await Promise.all([
          loadSchedule(),
          userId ? loadHistory(userId) : Promise.resolve([]),
        ]);
        if (!cancelled) {
          setSchedule(scheduleData);
          setHistory(historyData);
          setLoading(false);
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
  }, [language, userId]);

  const markAttended = useCallback(async (visitNumber: number, notes?: string) => {
    if (!userId) return;
    const { data, error: dbErr } = await supabase
      .from('postnatal_history')
      .upsert(
        { user_id: userId, visit_number: visitNumber, attended_at: new Date().toISOString().split('T')[0], notes: notes ?? null },
        { onConflict: 'user_id,visit_number' }
      )
      .select()
      .single();
    if (dbErr) throw new Error(dbErr.message);
    setHistory(prev => {
      const existing = prev.findIndex(h => h.visit_number === visitNumber);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = data;
        return updated;
      }
      return [...prev, data];
    });
  }, [userId]);

  function isVisitAttended(visitNumber: number) {
    return history.some(h => h.visit_number === visitNumber);
  }

  function getAttendedDate(visitNumber: number): string | null {
    return history.find(h => h.visit_number === visitNumber)?.attended_at ?? null;
  }

  return { schedule, history, loading, error, markAttended, isVisitAttended, getAttendedDate };
}
