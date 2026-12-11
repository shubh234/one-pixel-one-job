# One Pixel, One Job

A no-login experiment: a world map made from tiny pixels. Add one pixel to represent your current work situation.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Included

- Pixelated world map with simplified continent outlines
- Hover a pixel to inspect its work status and optional country / role
- Six employment-status colors
- One contribution per browser using localStorage
- Optional country and profession fields
- Share / copy-link actions
- Responsive layout

## Important MVP limitation

This is still a local prototype. Pixels are stored in each visitor's browser, so visitors on different devices do **not** see one another's contributions. The map includes a small set of sample pixels for visual context. To make it genuinely global, connect a backend such as Supabase and enforce one contribution per anonymous browser token server-side.
