/** What moment of the day it is for the visitor, from the hour of their clock. */
export function periodOf(hour) {
  if (hour >= 8 && hour < 18) return 'day';
  if ((hour >= 18 && hour < 21) || (hour >= 6 && hour < 8)) return 'sunset';
  return 'night';
}
