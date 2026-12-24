import test from 'node:test';
import assert from 'node:assert/strict';
import { redact, errorDetails, logError } from '../lib/log.js';

test('redact removes credentials, cookies and customer details', () => {
  const text = redact(
    'connect mongodb+srv://admin:supersecret@cluster.example.net failed; ' +
    'password=hunter2 cookie: admin=abc123 email=user@example.com phone=+91 98765 43210'
  );
  assert.equal(text.includes('supersecret'), false);
  assert.equal(text.includes('hunter2'), false);
  assert.equal(text.includes('abc123'), false);
  assert.equal(text.includes('user@example.com'), false);
  assert.equal(text.includes('98765'), false);
  assert.ok(text.includes('[redacted]@'));
});

test('errorDetails keeps full stack and error metadata after redaction', () => {
  const err = new Error('token=leak-me password=also-leak');
  err.code = 'E_TEST';
  const d = errorDetails(err);
  assert.equal(d.name, 'Error');
  assert.equal(d.code, 'E_TEST');
  assert.ok(d.stack.includes('Error:'));
  assert.equal(JSON.stringify(d).includes('leak-me'), false);
  assert.equal(JSON.stringify(d).includes('also-leak'), false);
});

test('logError writes one redacted structured line with stack to server console', () => {
  const calls = [];
  const original = console.error;
  console.error = (...args) => calls.push(args.join(' '));
  try {
    logError('test.event', new Error('cookie: admin=secret\npassword=secret'));
  } finally {
    console.error = original;
  }
  assert.equal(calls.length, 1);
  assert.ok(calls[0].includes('[error:test.event]'));
  assert.ok(calls[0].includes('"stack"'));
  assert.equal(calls[0].includes('secret'), false);
});
