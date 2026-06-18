import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ONBOARDING_COMPLETE: 'mumguide:onboarding_complete',
  LANGUAGE: 'mumguide:language',
  PENDING_USER_DATA: 'mumguide:pending_user_data',
  CACHE_PREFIX: 'mumguide:cache:',
} as const;

export const storage = {
  async getOnboardingComplete(): Promise<boolean> {
    const val = await AsyncStorage.getItem(KEYS.ONBOARDING_COMPLETE);
    return val === 'true';
  },
  async setOnboardingComplete(value: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.ONBOARDING_COMPLETE, String(value));
  },

  async getLanguage(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.LANGUAGE);
  },
  async setLanguage(lang: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.LANGUAGE, lang);
  },

  async getPendingUserData(): Promise<Record<string, string> | null> {
    const raw = await AsyncStorage.getItem(KEYS.PENDING_USER_DATA);
    return raw ? JSON.parse(raw) : null;
  },
  async setPendingUserData(data: Record<string, string>): Promise<void> {
    await AsyncStorage.setItem(KEYS.PENDING_USER_DATA, JSON.stringify(data));
  },
  async clearPendingUserData(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.PENDING_USER_DATA);
  },

  async getCache<T>(key: string): Promise<{ data: T; cachedAt: number } | null> {
    const raw = await AsyncStorage.getItem(KEYS.CACHE_PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  },
  async setCache<T>(key: string, data: T): Promise<void> {
    await AsyncStorage.setItem(KEYS.CACHE_PREFIX + key, JSON.stringify({ data, cachedAt: Date.now() }));
  },
};
