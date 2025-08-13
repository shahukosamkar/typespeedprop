# TypeSpeed — Vanilla JS Typing Speed Test

A responsive, accessible 60-second typing test built with vanilla HTML/CSS/JS and Tailwind via CDN. Deploy-ready for Vercel.

## Features
- Start on first keystroke, 60s timer
- Live WPM, accuracy, error highlighting, and a tiny canvas chart
- Sound click on keypress (toggle)
- Dark/Light theme toggle
- Leaderboard via Vercel KV with local fallback

## Local Development
Open `index.html` in a browser via a static server to avoid CORS/file URL issues.

On macOS/Linux:
```bash
python3 -m http.server 5173
```
On Windows (PowerShell):
```powershell
python -m http.server 5173
```
Then visit `http://localhost:5173`.

## Deploy to Vercel
1. Push this repo to GitHub.
2. Import the repo on Vercel and deploy.
3. Create an Edge Function or Serverless Function at `api/leaderboard` to back `leaderboard.json` using Vercel KV.

### Example `api/leaderboard.js` (Node 18, ESM)
```js
export const config = { runtime: 'edge' };

export default async function handler(req) {
  const url = new URL(req.url);
  const KV_URL = process.env.KV_REST_API_URL;
  const KV_TOKEN = process.env.KV_REST_API_TOKEN;
  const KEY = 'typespeed:leaderboard';

  async function getList() {
    const r = await fetch(`${KV_URL}/get/${KEY}`, {
      headers: { Authorization: `Bearer ${KV_TOKEN}` },
      cache: 'no-store',
    });
    if (!r.ok) return [];
    const { result } = await r.json();
    return result ? JSON.parse(result) : [];
  }

  if (req.method === 'GET') {
    const list = await getList();
    return new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } });
  }

  if (req.method === 'POST') {
    const body = await req.json();
    const { username, wpm, ts } = body || {};
    if (!username || typeof wpm !== 'number') return new Response('Bad Request', { status: 400 });
    const list = await getList();
    const existing = list.find((x) => x.username === username);
    const next = existing && existing.wpm >= wpm
      ? list
      : existing
      ? list.map((x) => (x.username === username ? { username, wpm, ts } : x))
      : [...list, { username, wpm, ts }];

    await fetch(`${KV_URL}/set/${KEY}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${KV_TOKEN}` },
      body: JSON.stringify({ value: JSON.stringify(next) }),
    });
    return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
  }

  return new Response('Method Not Allowed', { status: 405 });
}
```

Set Vercel environment variables:
- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`

The client automatically falls back to `localStorage` if the API isn’t available.

## Accessibility
- Keyboard navigable controls, visible focus states
- Screen-reader labels and logical structure
- High contrast colors and prefers-color-scheme aware


