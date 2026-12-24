import test from 'node:test';
import assert from 'node:assert/strict';
import { readJsonBody, HttpError, MAX_JSON_BYTES } from '../lib/http.js';

function jsonReq(body, contentType = 'application/json') {
  const headers = {};
  if (contentType) headers['content-type'] = contentType;
  return new Request('http://localhost/api/orders', { method: 'POST', headers, body });
}
const expectHttp = (req, status) => assert.rejects(
  readJsonBody(req),
  e => e instanceof HttpError && e.status === status,
);

test('readJsonBody parses valid JSON objects and accepts charset', async () => {
  const v = await readJsonBody(jsonReq('{"name":"A"}', 'application/json; charset=utf-8'));
  assert.deepEqual(v, { name: 'A' });
});

test('readJsonBody rejects wrong or missing Content-Type', async () => {
  await expectHttp(jsonReq('{"a":1}', 'text/plain'), 415);
  await expectHttp(jsonReq('{"a":1}', null), 415);
});

test('readJsonBody rejects malformed JSON and non-object bodies', async () => {
  await expectHttp(jsonReq('{bad'), 400);
  await expectHttp(jsonReq('[1,2]'), 400);
  await expectHttp(jsonReq('"text"'), 400);
  await expectHttp(jsonReq(''), 400);
});

test('readJsonBody rejects oversized bodies before parsing', async () => {
  const big = JSON.stringify({ x: 'a'.repeat(MAX_JSON_BYTES) });
  await expectHttp(jsonReq(big), 413);

  const stream = new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode(big));
      c.close();
    },
  });
  const req = new Request('http://localhost/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: stream,
    duplex: 'half',
  });
  await expectHttp(req, 413);
});
