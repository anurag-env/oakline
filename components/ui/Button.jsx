'use client';
import AppLink from './AppLink.jsx';

export default function Button({
  to,
  href,
  variant = 'primary',
  size,
  className = '',
  children,
  type = 'button',
  ...rest
}) {
  const cls = ['btn', `btn--${variant}`, size === 'sm' && 'btn--sm', className].filter(Boolean).join(' ');
  if (to !== undefined || href) {
    return (
      <AppLink to={to} href={href} className={cls} {...rest}>
        {children}
      </AppLink>
    );
  }
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}
