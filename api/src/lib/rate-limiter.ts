// In-memory rate limiter (sufficient for MVP; replace with Upstash Redis for multi-instance)
const requests = new Map<string, { count: number; resetAt: number }>();

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 10;

export function checkRateLimit(key: string): { limited: boolean; remaining: number } {
  const now = Date.now();
  const record = requests.get(key);

  if (!record || now > record.resetAt) {
    requests.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { limited: false, remaining: MAX_REQUESTS - 1 };
  }

  if (record.count >= MAX_REQUESTS) {
    return { limited: true, remaining: 0 };
  }

  record.count++;
  return { limited: false, remaining: MAX_REQUESTS - record.count };
}

// Clean up old entries periodically to prevent memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of requests.entries()) {
    if (now > record.resetAt) requests.delete(key);
  }
}, 5 * 60_000);
