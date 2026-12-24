export const MAX_JSON_BYTES = 32 * 1024;

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function readJsonBody(req, maxBytes = MAX_JSON_BYTES) {
  const type = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new HttpError(415, 'Send a JSON request (Content-Type: application/json).');

  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new HttpError(413, 'Request is too large.');

  const chunks = [];
  let size = 0;
  if (req.body) {
    const reader = req.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new HttpError(413, 'Request is too large.');
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock?.();
    }
  }

  const text = Buffer.concat(chunks.map(c => Buffer.from(c))).toString('utf8');
  if (!text.trim()) throw new HttpError(400, 'Request body is required.');
  let data;
  try { data = JSON.parse(text); }
  catch { throw new HttpError(400, 'Invalid JSON body.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }
  return data;
}
