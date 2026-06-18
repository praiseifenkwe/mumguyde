import { differenceInDays } from 'date-fns';

export function useBabyAge(babyDob: string | null): number {
  if (!babyDob) return 0;
  return Math.max(0, differenceInDays(new Date(), new Date(babyDob)));
}

export function formatBabyAge(ageInDays: number): string {
  if (ageInDays < 14) return `${ageInDays} day${ageInDays !== 1 ? 's' : ''} old`;
  if (ageInDays < 84) {
    const weeks = Math.floor(ageInDays / 7);
    return `${weeks} week${weeks !== 1 ? 's' : ''} old`;
  }
  const months = Math.floor(ageInDays / 30.44);
  return `${months} month${months !== 1 ? 's' : ''} old`;
}
