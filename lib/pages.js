import cfg from './config.js';

const faq = q => {
  const found = cfg.faq.find(([question]) => question === q);
  return found ? [...found] : [q, ''];
};

// Complete FAQ, grouped for the dedicated /faqs page. Questions come from
// lib/config.js so the home, contact and FAQ pages stay in sync.
export const FAQ_GROUPS = [
  {
    title: 'Orders & payment',
    items: [
      faq('How do I pay?'),
      faq('How do I place an order?'),
      faq('What happens after I place an order?'),
      faq('Can I change my order before placing it?'),
    ],
  },
  {
    title: 'Delivery',
    items: [faq('How long does delivery take?'), faq('Do you help with delivery?')],
  },
  {
    title: 'Products & sizing',
    items: [faq('Can I ask for a different size?'), faq('Can I choose the wood?')],
  },
  {
    title: 'Returns & support',
    items: [faq('Can I return an item?'), faq('What if I have another question?')],
  },
];

export const FOOTER_HELP = [
  ['faqs', 'FAQs'],
  ['shipping', 'Shipping & Delivery'],
  ['returns', 'Returns & Refunds'],
];

export const FOOTER_LEGAL = [
  ['terms', 'Terms & Conditions'],
  ['privacy', 'Privacy Policy'],
];

const UPDATED = '24 December 2026';

export const PAGE_CONTENT = {
  shipping: {
    title: 'Shipping & Delivery',
    intro: 'How Oakline Atelier orders are confirmed and delivered to your home.',
    sections: [
      {
        heading: 'How delivery works',
        paragraphs: [
          'When you place an order, we review the pieces you have chosen and the delivery address you shared with us.',
          'We then call you to confirm the order and the delivery date. Delivery details are confirmed directly with you so there are no surprises.',
        ],
      },
      {
        heading: 'Your delivery address',
        paragraphs: [
          'Please enter a complete delivery address at checkout, including any landmarks or access details that will help the handover.',
          'Accurate contact details matter — we use your phone number to confirm the order and coordinate delivery.',
        ],
      },
      {
        heading: 'Payment on delivery',
        paragraphs: [
          'You pay when your order is delivered. There is no online payment step on this website.',
        ],
      },
      {
        heading: 'Questions about delivery',
        paragraphs: [
          'If you have a question about delivering a piece to your space, send us a message through the contact page and we will help.',
        ],
      },
    ],
  },
  returns: {
    title: 'Returns & Refunds',
    intro: 'What to do if something is not right with your order.',
    sections: [
      {
        heading: 'Talk to us first',
        paragraphs: [
          'If an item arrives damaged, does not match your order, or you are unsure about a piece, contact us through the contact page with your name, phone number and order details.',
        ],
      },
      {
        heading: 'Made-to-order pieces',
        paragraphs: [
          'Our furniture is made to order, and sizes and wood options can be discussed before you buy. If you are unsure about the size, wood or how a piece will fit your room, ask us before placing your order.',
        ],
      },
      {
        heading: 'What applies to your order',
        paragraphs: [
          'Returns and refunds depend on the item and your order. Contact us and we will explain what applies to your order before you send anything back.',
        ],
      },
      {
        heading: 'Need help?',
        paragraphs: [
          'Send us a message through the contact page and we will call you back to talk it through.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: UPDATED,
    intro: 'The terms that apply when you use the Oakline Atelier website or place an order with us.',
    sections: [
      {
        heading: 'Using this website',
        paragraphs: [
          'By browsing or ordering through this website, you agree to these terms. If you do not agree, please do not use the site.',
        ],
      },
      {
        heading: 'Products, prices and availability',
        paragraphs: [
          'We make solid wood furniture to order. Product descriptions, prices and availability may be updated from time to time.',
          'Prices are shown in Indian Rupees (₹). If a price is shown as “On request”, contact us for a quote.',
          'An order is confirmed only after we speak with you by phone. We may contact you if any details need to be clarified.',
        ],
      },
      {
        heading: 'Placing an order',
        paragraphs: [
          'To place an order, add pieces to your cart, share your name, phone number and delivery address, and submit the order form.',
          'We will call you to confirm the order and the delivery arrangements. Payment is made when your order is delivered; there is no online payment gateway on this site.',
        ],
      },
      {
        heading: 'Delivery',
        paragraphs: [
          'Delivery details are confirmed with you by phone. Please provide a complete address and accurate contact details so we can reach you.',
          'See our Shipping & Delivery page for more about how delivery works.',
        ],
      },
      {
        heading: 'Returns',
        paragraphs: [
          'If you need to return an item, contact us first. We will explain what applies to your order — see our Returns & Refunds page for more.',
        ],
      },
      {
        heading: 'Content on this site',
        paragraphs: [
          'The text, layout, images and design of this website belong to Oakline Atelier unless stated otherwise. Please do not copy or reuse them without permission.',
        ],
      },
      {
        heading: 'Third-party services',
        paragraphs: [
          'Our website loads fonts from Google Fonts and may link to third-party services such as WhatsApp. Those services have their own terms and privacy practices.',
        ],
      },
      {
        heading: 'Changes to these terms',
        paragraphs: [
          'We may update these terms as our website or services change. The updated version will appear on this page with a new “Last updated” date.',
        ],
      },
      {
        heading: 'Contact us',
        paragraphs: ['If you have a question about these terms, send us a message through the contact page.'],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: UPDATED,
    intro: 'How Oakline Atelier handles the details you share through this website.',
    sections: [
      {
        heading: 'What we collect',
        paragraphs: [
          'When you send a message or place an order, we collect the details you enter: your name, phone number, email address (optional), delivery address, and the content of your message or order.',
          'Your cart is stored in your browser’s local storage so it stays available when you come back to the site.',
          'If you use the admin area, a session cookie is set to keep you signed in.',
        ],
      },
      {
        heading: 'How we use it',
        paragraphs: [
          'We use your details to respond to your enquiry, call you back, confirm your order and arrange delivery.',
          'We do not sell your personal information.',
        ],
      },
      {
        heading: 'Where it is stored',
        paragraphs: [
          'Messages and order details are stored in our website database.',
          'The site loads fonts from Google Fonts, which may receive basic technical information such as your IP address when your browser requests the font files. Our hosting provider may also process basic request information to deliver the website.',
        ],
      },
      {
        heading: 'How long we keep it',
        paragraphs: [
          'We keep enquiry and order records for as long as needed to respond to your request, fulfil your order and maintain our business records.',
        ],
      },
      {
        heading: 'Your choices',
        paragraphs: [
          'You can contact us through the contact page to ask about your details, request a correction, or ask us to delete information that we do not need to keep.',
        ],
      },
      {
        heading: 'Security',
        paragraphs: [
          'We take reasonable steps to keep your details safe, but no website or internet transmission can be guaranteed to be completely secure.',
        ],
      },
      {
        heading: 'Changes to this policy',
        paragraphs: [
          'We may update this policy as our website or services change. The updated version will appear on this page with a new “Last updated” date.',
        ],
      },
      {
        heading: 'Contact us',
        paragraphs: ['If you have a question about your details or this policy, send us a message through the contact page.'],
      },
    ],
  },
};
