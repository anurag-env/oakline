const ICONS = [
  // Choose — a hand picking a piece
  <>
    <path d="M4 6h16v13H4z" />
    <path d="M8 6V4.5h8V6M9 11h6M9 15h4" />
  </>,
  // Share details — a short note / form
  <>
    <path d="M5 5h14v11H9l-4 3z" />
    <path d="M8.5 9h7M8.5 12.5h4.5" />
  </>,
  // Receive — a delivery truck
  <>
    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
    <circle cx="7.5" cy="18" r="1.8" />
    <circle cx="17" cy="18" r="1.8" />
  </>,
];

export default function Steps({ steps }) {
  return (
    <ol className="steps-list reveal">
      {steps.map(([title, text], i) => (
        <li key={title}>
          <div className="step-top">
            <span className="step-num" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="step-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[i % ICONS.length]}
              </svg>
            </span>
          </div>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}
