const BOLD = ['Manrope','DM Sans','Inter','Outfit','Urbanist','Sora','Fraunces','Space Grotesk','Inter Tight','Schibsted Grotesk','Familjen Grotesk','Bricolage Grotesque','Syne','Unbounded','Orbitron','Oswald','Big Shoulders Display','Playfair Display','Cormorant Garamond'];
export const weight = n => BOLD.includes(n) || n === 'Passion One' ? 700 : 400;
const one = n => 'family=' + n.replace(/ /g, '+') + (n === 'Passion One' ? ':wght@400;700' : BOLD.includes(n) ? ':wght@400;600;700' : '');
export const fontUrl = d => 'https://fonts.googleapis.com/css2?' + [...new Set([d.font, d.body])].map(one).join('&') + '&display=swap';
