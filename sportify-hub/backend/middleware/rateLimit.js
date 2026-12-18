// Slows password guessing. Counts live in memory, so on serverless hosting each
// instance counts separately; use a shared store for a strict global limit.
function rateLimit({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) {
      for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
    }
    let entry = hits.get(req.ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(req.ip, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ message: 'Too many attempts. Please wait a few minutes and try again.' });
    }
    next();
  };
}

module.exports = { rateLimit };
