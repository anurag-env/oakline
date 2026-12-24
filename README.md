# Oakline Atelier (Furniture)

Next.js front end, Node.js API routes (the backend), MongoDB database, admin panel at `/admin`.

## Run on your computer
1. Install Node.js 20.9 or newer.
2. `npm install`
3. Copy `.env.example` to `.env.local` and fill the values.
4. `npm run dev`, then open http://localhost:3000 and http://localhost:3000/admin

## Go live
1. Create a MongoDB Atlas cluster and copy its connection string.
2. Upload this folder to a GitHub repository and import it in Vercel (or any Node.js host: `npm run build && npm start`, behind HTTPS).
3. Add MONGODB_URI, MONGODB_DB, ADMIN_PASSWORD and SESSION_SECRET in the host's environment settings.
4. Connect your domain, open `/admin`, upload images, edit text and prices.

## Before real customers
- Replace all sample text and prices with the real ones, and add phone, email and address.
- Orders are pay on delivery. No online payment gateway is included.
- There is no privacy policy or terms page yet. Add what your business needs.
- The business name is made up. Check that it is free to use (name and trademark).
- Images must be JPG, PNG or WEBP, under 4 MB each.
