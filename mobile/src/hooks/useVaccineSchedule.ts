import { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { storage } from '../services/storage';
import type { VaccineScheduleEntry, VaccineHistoryEntry } from '../types/app';
import type { Language } from '../types/app';

export interface VaccineWithStatus extends VaccineScheduleEntry {
  status: 'completed' | 'due' | 'upcoming' | 'overdue';
  administeredAt?: string;
  daysUntilDue: number;
}

export function useVaccineSchedule(babyAgeDays: number, language: Language, userId: string | null, refreshKey = 0) {
  const [schedule, setSchedule] = useState<VaccineWithStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    async function load() {
      const cacheKey = `vaccine:${language}`;
      let scheduleData: VaccineScheduleEntry[] = [];

      const cached = await storage.getCache<VaccineScheduleEntry[]>(cacheKey);
      if (cached && Date.now() - cached.cachedAt < 24 * 60 * 60 * 1000) {
        scheduleData = cached.data;
      } else {
        const { data } = await supabase
          .from('vaccine_schedule')
          .select('*')
          .eq('language', language)
          .order('age_in_days');
        if (data) {
          scheduleData = data as VaccineScheduleEntry[];
          await storage.setCache(cacheKey, data);
        }
      }

      const { data: history } = await supabase
        .from('vaccine_history')
        .select('*')
        .eq('user_id', userId!);

      const historyMap = new Map<string, VaccineHistoryEntry>();
      (history ?? []).forEach((h) => historyMap.set(h.age_label, h as VaccineHistoryEntry));

      const TOLERANCE_DAYS = 7;

      const withStatus: VaccineWithStatus[] = scheduleData.map((v) => {
        const histEntry = historyMap.get(v.age_label);
        const daysUntilDue = v.age_in_days - babyAgeDays;

        if (histEntry) {
          return { ...v, status: 'completed', administeredAt: histEntry.administered_at, daysUntilDue };
        }
        if (daysUntilDue < -TOLERANCE_DAYS) return { ...v, status: 'overdue', daysUntilDue };
        if (daysUntilDue <= TOLERANCE_DAYS) return { ...v, status: 'due', daysUntilDue };
        return { ...v, status: 'upcoming', daysUntilDue };
      });

      setSchedule(withStatus);
      setLoading(false);
    }

    load();
  }, [babyAgeDays, language, userId, refreshKey]);

  const nextDue = schedule.find((v) => v.status === 'due' || v.status === 'overdue');
  const upcoming = schedule.filter((v) => v.status === 'upcoming').slice(0, 3);

  return { schedule, loading, nextDue, upcoming };
}
