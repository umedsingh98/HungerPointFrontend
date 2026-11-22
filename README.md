# HungerPoint

A full-stack food ordering platform built with React, Vite, Node.js, Express, and MongoDB.

## Demo Accounts

After running `npm run seed:demo` in the backend:

- Customer: `customer@hungerpoint.demo` / `Demo@123`
- Admin: `admin@hungerpoint.demo` / `Admin@123`

## Demo Payment

- Successful card: `4242 4242 4242 4242`
- Declined card: `4000000000000002`
- Cash on Delivery is also supported.

## Local Setup

### Backend

```bash
cd Backend/HungerPointBackend
npm install
npm run seed:demo
npm start
```

Configure `.env` with:

```text
PORT=4001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173
```

### Frontend

```bash
cd Frontend/HungerPointFrontend
npm install
npm run dev
```
