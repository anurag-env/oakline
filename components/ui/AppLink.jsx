'use client';
import Link from 'next/link';

// Internal links go through Next's router (prefetch + client navigation);
// external / protocol links stay plain anchors.
export default function AppLink({ to, href, children, ...rest }) {
  if (href) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  const target = String(to ?? '');
  const url = target.startsWith('/') || target.startsWith('#') ? target : '/' + target;
  return (
    <Link href={url} {...rest}>
      {children}
    </Link>
  );
}
