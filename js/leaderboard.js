// Simple Leaderboard backed by Vercel KV via Edge Config-like JSON route
// For local dev fallback, we use localStorage.

const KV_ENDPOINT = '/api/leaderboard';

export async function getLeaderboard() {
  try {
    const res = await fetch(KV_ENDPOINT, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed');
    return await res.json();
  } catch (_) {
    const raw = localStorage.getItem('leaderboard');
    return raw ? JSON.parse(raw) : [];
  }
}

export async function saveScore(username, wpm) {
  const payload = { username, wpm: Math.round(wpm), ts: Date.now() };
  try {
    const res = await fetch(KV_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed');
    return await res.json();
  } catch (_) {
    // local fallback keeps only best WPM per user
    const list = await getLeaderboard();
    const existing = list.find((x) => x.username === username);
    if (!existing || wpm > existing.wpm) {
      const updated = existing
        ? list.map((x) => (x.username === username ? payload : x))
        : [...list, payload];
      localStorage.setItem('leaderboard', JSON.stringify(updated));
      return { ok: true };
    }
    return { ok: true };
  }
}


