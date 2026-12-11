# One Pixel, One Job

A no-login MVP built with React + Vite.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Included
- 32 × 32 shared-looking pixel canvas
- Employment status color picker
- One contribution per browser using localStorage
- Optional country and role fields
- Share / copy-link actions
- Responsive layout

## Important MVP limitation
This first version is a local prototype. Contributions are stored in the visitor's browser, so different visitors do **not** see one another's pixels yet. To make it genuinely global, connect a small backend such as Supabase (table + realtime subscription) and enforce one contribution per anonymous browser token server-side. The sample canvas is seeded for visual testing.
