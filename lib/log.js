// Server-only error logging. Never pass request bodies, headers, cookies or customer fields here;
// this keeps logs useful (full stack) without leaking credentials or personal data.
export function redact(text) {
  let out = String(text ?? '');
  out = out.replace(/(mongodb(?:\+srv)?:\/\/)[^\s/@]+@/gi, '$1[redacted]@');
  out = out.replace(/(cookie\s*:\s*)[^\r\n]+/gi, '$1[redacted]');
  out = out.replace(/\b(password|passwd|pwd|secret|token|session|authorization|cookie|admin)\b\s*[:=]\s*[^\s,;"']+/gi, '$1=[redacted]');
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]');
  out = out.replace(/(?<!\w)\+?\d[\d\s-]{8,}\d(?!\w)/g, '[redacted-number]');
  return out;
}

export function errorDetails(error) {
  if (!(error instanceof Error)) return { message: redact(error) };
  return {
    name: error.name,
    code: error.code,
    message: redact(error.message),
    stack: redact(error.stack || ''),
    ...(error.cause ? { cause: errorDetails(error.cause) } : {}),
  };
}

export function logError(event, error) {
  console.error(`[error:${event}] ${JSON.stringify(errorDetails(error))}`);
}
