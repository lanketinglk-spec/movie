// sits between the site and wyzie subs so the api key stays on the server.
// the key comes from the WYZIE_KEY environment variable in vercel.

export default async function handler(req, res) {
  const key = (process.env.WYZIE_KEY || '').trim();
  if (!key) {
    res.status(500).json({ error: 'WYZIE_KEY is not set' });
    return;
  }

  const upstream = new URL('https://sub.wyzie.io/search');
  for (const name of ['id', 'season', 'episode', 'language', 'format', 'source']) {
    const raw = req.query[name];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value) upstream.searchParams.set(name, value);
  }
  upstream.searchParams.set('key', key);

  try {
    const r = await fetch(upstream);
    const body = await r.text();
    // only cache good answers, an error shouldn't stick for an hour
    if (r.ok) res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
    res.status(r.status).setHeader('Content-Type', 'application/json').send(body);
  } catch (e) {
    res.status(502).json({ error: 'Could not reach the subtitle service' });
  }
}
