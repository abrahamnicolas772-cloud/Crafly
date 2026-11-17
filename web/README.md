# Customization Hub — Web

Landing page + merchant SaaS app (Next.js 14).

```bat
cd web
npm.cmd install
npm.cmd run dev
```

- Public: [http://localhost:3000](http://localhost:3000)
- App: [http://localhost:3000/login](http://localhost:3000/login) → dashboard

Demo: `demo@hub.local` / `demo12345`

JWT cookie HttpOnly. Dashboard data is mocked for the UI; login still hits the Express API on port 4000.
