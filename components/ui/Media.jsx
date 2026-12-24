import Art from '../Art.jsx';

// One media slot: renders an uploaded photo when present, otherwise the built-in
// illustration. Always wrapped in a fixed-ratio box so layout never shifts.
export default function Media({
  src,
  alt = '',
  cfg,
  artIndex = 0,
  ratio,
  className = '',
  bg,
  bare = false,
  label,
  priority = false,
  sizes,
}) {
  const cls = ['media', className].filter(Boolean).join(' ');
  const style = { ...(ratio ? { aspectRatio: ratio } : null), ...(bg ? { background: bg } : null) };
  if (src) {
    return (
      <span className={cls} style={style}>
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding={priority ? 'sync' : 'async'}
          sizes={sizes}
        />
      </span>
    );
  }
  return (
    <span className={cls} style={style}>
      <Art cfg={cfg} n={artIndex} bare={bare} label={label || alt || cfg?.category || 'Illustration'} />
    </span>
  );
}
