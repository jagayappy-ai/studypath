// Polite HTTP helpers shared by the data scripts.
import { execFile } from 'node:child_process';
export const USER_AGENT = 'StudyPathDataBot/1.0 (https://github.com/jagayappy-ai/studypath)';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Optional curl transport (DATA_FETCH=curl) for machines where Node itself
 * has no direct network access. Returns a minimal Response-like object.
 */
function curlRequest(url, { headers = {}, timeout = 30_000, method = 'GET' } = {}) {
  const args = [
    '-sS',
    '-L',
    '--compressed',
    '--max-time',
    String(Math.ceil(timeout / 1000)),
    '-X',
    method,
  ];
  for (const [k, v] of Object.entries({ 'User-Agent': USER_AGENT, ...headers }))
    args.push('-H', `${k}: ${v}`);
  args.push('-w', '\n%{http_code}', url);
  return new Promise((resolve, reject) => {
    execFile('curl', args, { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 }, (error, stdout) => {
      if (error) return reject(error);
      const cut = stdout.lastIndexOf(10);
      const status = Number(stdout.subarray(cut + 1).toString());
      const body = stdout.subarray(0, cut);
      resolve({
        status,
        ok: status >= 200 && status < 300,
        text: async () => body.toString('utf8'),
        json: async () => JSON.parse(body.toString('utf8')),
        arrayBuffer: async () =>
          body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength),
      });
    });
  });
}

const useCurl = process.env.DATA_FETCH === 'curl';

/**
 * fetch with a timeout and a few retries (exponential backoff).
 * Throws after the last attempt so callers can keep their previous data.
 */
export async function request(url, { retries = 5, timeout = 60_000, headers = {}, ...init } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const res = useCurl
        ? await curlRequest(url, { headers, timeout, method: init.method })
        : await fetch(url, {
            ...init,
            headers: { 'User-Agent': USER_AGENT, ...headers },
            signal: controller.signal,
          });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} for ${url}`);
        err.fatal = true;
        throw err;
      }
      return res;
    } catch (error) {
      lastError = error;
      if (error.fatal) break;
      if (attempt < retries) await sleep(1500 * 2 ** (attempt - 1));
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`Request failed: ${url} (${lastError?.message})`);
}

export const getText = async (url, opts) => (await request(url, opts)).text();
export const getJson = async (url, opts) => (await request(url, opts)).json();
export const getBuffer = async (url, opts) =>
  Buffer.from(await (await request(url, opts)).arrayBuffer());

/** Runs `fn` over items with limited concurrency, keeping result order. */
export async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}
