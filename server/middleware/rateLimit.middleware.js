// Lightweight sliding-window in-memory rate limiter for Lost & Found routes
const buckets = new Map();

// Periodic cleanup to avoid unbounded memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
}, 60 * 1000).unref();

exports.createRateLimiter = ({ windowMs = 60 * 1000, max = 30, keyPrefix = 'lf' } = {}) => {
  return (req, res, next) => {
    const actor = req.user?.id || req.ip || 'anon';
    const key = `${keyPrefix}:${actor}`;
    const now = Date.now();

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        success: false,
        error: `Too many requests. Please try again in ${retryAfter} seconds.`
      });
    }

    next();
  };
};
