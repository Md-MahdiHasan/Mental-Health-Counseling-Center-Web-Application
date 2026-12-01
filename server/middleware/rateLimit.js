// Tiny in-memory rate limiter for auth endpoints (protects against password guessing).
export function rateLimit({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.reset < now) hits.set(key, { count: 1, reset: now + windowMs });
    else entry.count += 1;
    if (hits.get(key).count > max) {
      return res.status(429).json({ success: false, statusCode: 429, message: 'Too many attempts. Please wait a few minutes and try again.' });
    }
    if (hits.size > 10000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    next();
  };
}
