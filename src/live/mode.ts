// Which mode runs? Pure: the URL and the bridge check decide.
export type Mode = 'live' | 'rules';

export function pickMode(search: string, bridgeFound: boolean): Mode {
  const q = new URLSearchParams(search);
  if (q.get('demo') === 'plantpal') return 'rules'; // demo is always Theatre
  if (q.get('mode') === 'rules') return 'rules';
  return bridgeFound ? 'live' : 'rules';
}

// ?mode=live with no bridge: the page says so, then plays Theatre.
export const wantsLive = (search: string): boolean => new URLSearchParams(search).get('mode') === 'live';
