'use client';
import Link from 'next/link';

// Internal links go through Next's router (prefetch + client navigation);
// external / protocol / in-page anchor links stay plain anchors so Lenis can
// handle anchor scrolling with the sticky-header offset.
export default function AppLink({ to, href, children, ...rest }) {
  const target = String(to ?? '');
  if (href || target.startsWith('#')) {
    return (
      <a href={href || target} {...rest}>
        {children}
      </a>
    );
  }
  const url = target.startsWith('/') ? target : '/' + target;
  return (
    <Link href={url} {...rest}>
      {children}
    </Link>
  );
}
