'use client';

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body>
        <main style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
          <div>
            <h1>Something went wrong</h1>
            <p>This page couldn’t load. Try again, or go back home.</p>
            <p style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => reset()}>Try again</button>
              <a href="/">Back to home</a>
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
