/** Link to the Day View for a calendar date. */
export function dayHref(date: string): string {
  return `/?date=${encodeURIComponent(date)}`;
}
