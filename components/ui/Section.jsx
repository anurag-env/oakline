import AppLink from './AppLink.jsx';

export default function Section({ id, className = '', title, lead, action, children, ...rest }) {
  const headingId = title && id ? `${id}-title` : undefined;
  return (
    <section id={id} className={['section', className].filter(Boolean).join(' ')} aria-labelledby={headingId} {...rest}>
      <div className="wrap">
        {(title || action) && (
          <div className="section-head">
            <div>
              {title && <h2 id={headingId}>{title}</h2>}
              {lead && <p className="section-lead">{lead}</p>}
            </div>
            {action && (
              <AppLink to={action.to} href={action.href} className="section-link">
                {action.label} <span aria-hidden="true">→</span>
              </AppLink>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
