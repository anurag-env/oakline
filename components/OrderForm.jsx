'use client';
import { useEffect, useRef, useState } from 'react';
import Button from './ui/Button.jsx';
import Field from './ui/Field.jsx';

const PHONE_RE = /^\+?\d[\d\s-]{6,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const b = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(b);
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}

function validate(kind, v) {
  const e = {};
  const name = v.name.trim();
  if (!name) e.name = 'Enter your name.';
  else if (name.length > 80) e.name = 'Name is too long (maximum 80 characters).';
  const phone = v.phone.trim();
  const digits = (phone.match(/\d/g) || []).length;
  if (!phone) e.phone = 'Enter your phone number.';
  else if (!PHONE_RE.test(phone) || digits < 7 || digits > 15) {
    e.phone = 'Enter a valid phone number (7 to 15 digits, spaces, + or - allowed).';
  }
  const email = v.email.trim();
  if (email && (email.length > 120 || !EMAIL_RE.test(email))) {
    e.email = 'Enter a valid email address, or leave it blank.';
  }
  if (kind === 'order' && !v.address.trim()) e.address = 'Enter your delivery address.';
  else if (kind === 'order' && v.address.trim().length > 400) {
    e.address = 'Delivery address is too long (maximum 400 characters).';
  }
  if (v.message.trim().length > 1000) e.message = 'Message is too long (maximum 1000 characters).';
  return e;
}

export default function OrderForm({ kind, lines, send, done, options, summary }) {
  const [values, setValues] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    message: '',
    service: options?.[0]?.name || '',
    date: '',
    website: '',
  });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  const [serverError, setServerError] = useState('');
  const formRef = useRef(null);
  const keyRef = useRef(null);
  const signatureRef = useRef('');
  const busyRef = useRef(false);
  const signature = JSON.stringify({
    kind,
    lines: kind === 'order' ? (lines || []).map(l => [l.id, l.qty]) : [],
    name: values.name.trim(),
    phone: values.phone.trim(),
    email: values.email.trim(),
    address: values.address.trim(),
    message: values.message.trim(),
    date: values.date,
    service: values.service,
  });

  // Any change to cart or details starts a fresh idempotency key; retries keep the current one.
  useEffect(() => {
    if (signatureRef.current && signatureRef.current !== signature) {
      keyRef.current = null;
      signatureRef.current = '';
    }
  }, [signature]);

  const set = key => e => {
    const value = e.target.value;
    setValues(v => ({ ...v, [key]: value }));
    setErrors(errs => (errs[key] ? { ...errs, [key]: undefined } : errs));
  };

  async function submit(e) {
    e.preventDefault();
    setServerError('');
    const found = validate(kind, values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      formRef.current?.querySelector(`#${kind}-${firstInvalid}`)?.focus();
      return;
    }
    if (busyRef.current) return;
    if (!keyRef.current || signatureRef.current !== signature) {
      keyRef.current = makeKey();
      signatureRef.current = signature;
    }
    busyRef.current = true;
    setState('busy');
    try {
      const payload = {
        name: values.name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        address: values.address.trim(),
        message: values.message.trim(),
        date: values.date,
        website: values.website,
        type: kind === 'order' ? 'order' : 'enquiry',
        idempotencyKey: keyRef.current,
      };
      if (kind === 'book' && values.service) payload.message = `${values.service}. ${payload.message}`.trim();
      if (kind === 'order') payload.lines = lines?.map(l => ({ id: l.id, qty: l.qty }));
      await send(payload);
      busyRef.current = false;
      keyRef.current = null;
      signatureRef.current = '';
      setState('ok');
      done?.();
    } catch (x) {
      busyRef.current = false;
      setState('idle');
      setServerError(x.message || 'Something went wrong. Please try again.');
    }
  }

  if (state === 'ok') {
    return (
      <div className="form-success" role="status">
        <h2>Thank you!</h2>
        <p>
          {kind === 'order'
            ? 'Your order is placed — we will call you to confirm the details.'
            : 'We have received your message and will call you soon.'}
        </p>
      </div>
    );
  }

  const heading = kind === 'order' ? 'Delivery details' : kind === 'book' ? 'Tell us what you need' : 'Send us a message';
  const submitLabel = kind === 'order' ? 'Place order (pay on delivery)' : kind === 'book' ? 'Send request' : 'Send message';

  return (
    <form className="form-card" onSubmit={submit} noValidate ref={formRef}>
      <h2>{heading}</h2>
      {summary}
      <div className="form-grid">
        <Field
          id={`${kind}-name`}
          name="name"
          label="Your name"
          autoComplete="name"
          maxLength={80}
          value={values.name}
          onChange={set('name')}
          error={errors.name}
        />
        <Field
          id={`${kind}-phone`}
          name="phone"
          label="Phone number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={20}
          value={values.phone}
          onChange={set('phone')}
          error={errors.phone}
        />
        <Field
          id={`${kind}-email`}
          name="email"
          label="Email"
          optional
          type="email"
          autoComplete="email"
          maxLength={120}
          value={values.email}
          onChange={set('email')}
          error={errors.email}
        />
        {kind === 'order' && (
          <Field
            id={`${kind}-address`}
            name="address"
            as="textarea"
            label="Delivery address"
            autoComplete="street-address"
            rows="3"
            maxLength={400}
            value={values.address}
            onChange={set('address')}
            error={errors.address}
          />
        )}
        {kind === 'book' && (
          <>
            <Field
              id={`${kind}-service`}
              name="service"
              as="select"
              label="Service"
              value={values.service}
              onChange={set('service')}
            >
              {options?.map(o => (
                <option key={o.id} value={o.name}>
                  {o.name}
                </option>
              ))}
            </Field>
            <Field
              id={`${kind}-date`}
              name="date"
              type="date"
              label="Preferred date"
              optional
              value={values.date}
              onChange={set('date')}
            />
          </>
        )}
        {kind !== 'order' && (
          <Field
            id={`${kind}-message`}
            name="message"
            as="textarea"
            label="Message"
            optional
            rows="4"
            maxLength={1000}
            value={values.message}
            onChange={set('message')}
          />
        )}
        <div className="honeypot" aria-hidden="true">
          <label htmlFor={`${kind}-website`}>Leave this field empty</label>
          <input
            id={`${kind}-website`}
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={set('website')}
          />
        </div>
      </div>
      {serverError && (
        <p className="form-error" role="alert">
          {serverError}
        </p>
      )}
      <div className="form-actions">
        <Button type="submit" disabled={state === 'busy'}>
          {state === 'busy' ? (kind === 'order' ? 'Placing order…' : 'Sending…') : submitLabel}
        </Button>
      </div>
    </form>
  );
}
