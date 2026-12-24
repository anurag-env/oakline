export const money = n => (n ? '₹' + Number(n).toLocaleString('en-IN') : 'On request');

// Pick readable text colour for an arbitrary accent hex from the CMS.
export function onColor(hex) {
  const n = parseInt(String(hex || '').slice(1), 16) || 0;
  const brightness = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return brightness > 150 ? '#111111' : '#ffffff';
}
