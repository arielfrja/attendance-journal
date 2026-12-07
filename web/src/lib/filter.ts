/** Autocomplete ranking: starts-with matches first, then substring — max 50 (as the original). */
export function filterList(suggestions: string[], query: string): string[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) return suggestions.slice(0, 50);
  const starts: string[] = [];
  const rest: string[] = [];
  for (const s of suggestions) {
    const pos = s.toLowerCase().indexOf(q);
    if (pos === 0) starts.push(s);
    else if (pos > 0) rest.push(s);
  }
  return [...starts, ...rest].slice(0, 50);
}
