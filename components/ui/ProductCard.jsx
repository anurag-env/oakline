import AppLink from './AppLink.jsx';
import Button from './Button.jsx';
import Media from './Media.jsx';
import { money } from '../../lib/format.js';

export default function ProductCard({ item, cfg, index = 0, image, shop, imageAlt, onAdd }) {
  const canBuy = shop && item.price > 0;
  return (
    <article className="p-card">
      <AppLink to={`item/${item.id}`} className="p-card-media">
        <Media
          src={image}
          alt={imageAlt || item.name}
          cfg={cfg}
          artIndex={index}
          ratio="4 / 3"
          sizes="(max-width: 1023px) 50vw, 25vw"
        />
      </AppLink>
      <div className="p-card-body">
        {item.cat && <span className="p-cat">{item.cat}</span>}
        <h3 className="p-name">
          <AppLink to={`item/${item.id}`}>{item.name}</AppLink>
        </h3>
        <div className="p-row">
          <span className="p-price">{money(item.price)}</span>
          {canBuy ? (
            <Button size="sm" onClick={() => onAdd?.(item)} aria-label={`Add ${item.name} to cart`}>
              Add
            </Button>
          ) : (
            <AppLink to={`item/${item.id}`} className="section-link">
              View <span aria-hidden="true">→</span>
            </AppLink>
          )}
        </div>
      </div>
    </article>
  );
}
