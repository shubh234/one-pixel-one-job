# One Pixel, One Job

A tiny interactive snapshot of people's work lives. Add one anonymous pixel, then explore the work statuses, roles, and countries represented on the map.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Included

- Pixelated world map generated from Natural Earth country geometry, with selectable pixels
- Choose a country when adding a pixel; the contribution is placed in an available map cell inside that country
- Multiple people can add pixels to the same country; each contribution occupies a separate map cell
- Six work statuses: employed, freelancing, looking for work, student, building something, and in between
- Filter the map by work status
- Community snapshot with contribution, country, and role counts
- Search contributions by role or country
- Country selection uses the map's country boundaries, rather than placing every contribution at a random point on the world map
- Browse anonymous contributions, including what people need and can offer
- Optional public LinkedIn, portfolio, and GitHub links; anonymous by default
- One contribution per browser, stored in localStorage
- Shareable contribution message and copy-link action
- Responsive layout

## Important MVP limitation

Contributions are currently stored in each visitor's browser. This means the map, statistics, and community list are local to that browser; visitors on other devices do not see them. The counts are real for the current browser, not global employment statistics. Do not present them as a representative survey.

To make this a genuinely shared global community, connect a shared database (for example Supabase), add server-side duplicate prevention, and load public contributions from that database. The current MVP intentionally does not fabricate global numbers or sample contributions.
