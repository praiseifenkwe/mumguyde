import { differenceInDays } from 'date-fns';

export function usePregnancyWeek(dueDate: string | null): number {
  if (!dueDate) return 0;
  const today = new Date();
  const due = new Date(dueDate);
  const daysUntilDue = differenceInDays(due, today);
  const daysPregnant = 280 - daysUntilDue;
  return Math.max(1, Math.min(40, Math.floor(daysPregnant / 7)));
}
