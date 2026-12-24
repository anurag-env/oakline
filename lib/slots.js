// Every image space on the site. The admin panel and the image guide both read this list.
// Dimensions match the rendered aspect ratio so uploaded photos are not cropped by mistake.
const HERO = {
  pop: [1200, 1500, 'BIG: main product photo, PNG with transparent background is best'],
  edit: [1600, 1200, 'BIG: wide hero photo, landscape 4:3'],
  bold: [2400, 1350, 'BIG: full-width banner, keep the lower left calm for text'],
  studio: [1920, 1080, 'BIG: wide screenshot or team photo'],
  soft: [1200, 1200, 'HALF screen, square'],
};
export function slots(look, kind, items) {
  const s = [
    { key: 'hero', label: 'Main hero', w: HERO[look][0], h: HERO[look][1], note: HERO[look][2], page: 'Home, top' },
    { key: 'about', label: 'About / story', w: 1600, h: 1200, note: 'Landscape 4:3', page: 'Home and About' },
  ];
  for (let i = 1; i <= 4; i++)
    s.push({
      key: 'gallery' + i,
      label: 'Gallery ' + i,
      w: 1200,
      h: 1200,
      note: 'Square tile',
      page: 'Home and About',
    });
  for (const it of items)
    s.push({
      key: 'item-' + it.id,
      label: it.name,
      w: 1200,
      h: 900,
      note: 'Product card, landscape 4:3',
      page: (kind === 'shop' ? 'Shop' : 'Services') + ' and detail page',
    });
  return s;
}
