import Button from './ui/Button.jsx';

export default function StaticPage({ page }) {
  if (!page) return null;
  return (
    <article className="page-section static-page">
      <div className="wrap">
        <header className="static-head reveal">
          <h1>{page.title}</h1>
          {page.note && <p className="static-note" role="note">{page.note}</p>}
          <p className="static-intro">{page.intro}</p>
          {page.updated && <p className="static-updated">Last updated: {page.updated}</p>}
        </header>
        <div className="static-body reveal">
          {page.sections?.map(section => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map(text => (
                <p key={text}>{text}</p>
              ))}
              {section.list?.length > 0 && (
                <ul>
                  {section.list.map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
        <div className="static-actions hero-actions">
          <Button to="contact" variant="secondary">
            Contact us
          </Button>
          <Button to="list">Browse furniture</Button>
        </div>
      </div>
    </article>
  );
}
