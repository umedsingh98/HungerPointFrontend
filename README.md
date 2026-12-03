# HungerPoint

A full-stack food ordering platform built with React, Vite, Node.js, Express, and MongoDB.

## Demo Accounts

After running `npm run seed:demo` in the backend:

- Customer: `customer@hungerpoint.demo` / `Demo@123`
- Admin: `admin@hungerpoint.demo` / `Admin@123`

## Stripe Test Checkout

Card payments use Stripe Checkout; no card details are handled by HungerPoint.
Configure `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in the backend to
enable card checkout. Without those keys, customers can still use Cash on
Delivery and card checkout is disabled server-side.

In Stripe test mode, use `4242 4242 4242 4242` for a successful test payment or
`4000 0000 0000 0002` to test a declined payment, with any future expiry date
and CVC.

For local webhook testing, run:

```bash
stripe listen --forward-to localhost:4001/api/order/webhook
```

Set `STRIPE_WEBHOOK_SECRET` to the signing secret printed by Stripe CLI. In
production, register `/api/order/webhook` in the Stripe dashboard and subscribe
to `checkout.session.completed`, `checkout.session.expired`, and
`checkout.session.async_payment_failed`.

## Local Setup

### Backend

```bash
cd Backend/HungerPointBackend
npm install
npm run seed:demo:local
npm run start:local
```

The local commands use MongoDB at `127.0.0.1:27017` and an isolated
`hungerpoint_contact_local` database. Start MongoDB locally before running
them. To use another database or a deployed backend, configure `.env` with:

```text
PORT=4001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
DEEPSEEK_API_KEY=your_deepseek_api_key
DEEPSEEK_MODEL=deepseek-chat
```

The optional AI menu assistant uses `DEEPSEEK_API_KEY` on the backend only. Set
it in your backend environment (and on Render) to enable menu recommendations
and cart suggestions. `DEEPSEEK_MODEL` defaults to `deepseek-chat`; DeepSeek's
API endpoint is `https://api.deepseek.com`. The assistant never submits an
order; customers review their cart and complete checkout themselves.

The MongoDB URI must point to MongoDB Atlas or a local replica set; order
placement, cancellation, and inventory updates use MongoDB transactions.
Do not run `npm run seed:demo` against a production database: it resets the
published demo account passwords.

### Frontend

```bash
cd Frontend/HungerPointFrontend
npm install
npm run dev
```

Copy `.env.example` to `.env` to point the frontend to the local backend.
