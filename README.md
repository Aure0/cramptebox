# Cramptebox

A fast, 100% static dark-themed personal media journal for tracking, rating, reviewing, and organizing **movies, TV series, and books** in one unified interface — ready to host for free on **GitHub Pages**.

## Features

- **French Cinema & Release Explore Dashboard** — Browse the 18 most popular movies currently screening in theaters in France (highlighting films nearing the end of their theatrical run), 18 upcoming theatrical releases in France with release dates, and 12 popular series with upcoming episodes or seasons.
- **English / French Language Switcher (`EN / FR`)** — Toggle the entire interface and TMDB movie/series metadata (`en-US` / `fr-FR`) in one click.
- **First-Launch TMDB API Key Setup & Built-in Tutorial** — No backend or secret env vars required on GitHub Pages. On first launch, a 4-step guide helps you create a free TMDB v3 API key, validates it live, and saves it locally in your browser.
- **Books Library (Open Library)** — Search original editions with real page counts, Open Library ratings (when available), reading status (`Want to read`, `Currently reading`, `Finished`), page progress tracking, and a dedicated **Currently Reading** shelf.
- **TV Series Progress Tracking** — Track `Watching` / `Completed` / `Plan to watch` status, current Season & Episode (`S# · E#`), and `+1 ep` quick updates surfaced on your **Currently Reading & Watching** shelf.
- **Diary Editing, Watchlist & Collections** — Chronological activity log with half-star ratings, inline entry editing, rewatch tracking, likes, tags, and custom collections.
- **Simple Local Accounts & Friend Sync (Import / Export)** — Create simple username/password accounts right in your browser, export/merge full Cramptebox JSON backups to share data with a friend, or import existing **Letterboxd CSV** and **Goodreads CSV** histories.
- **Profiles, Insights & Achievements** — Top 4 pinned favorites, rating histograms, genre & decade breakdowns, watch-time and pages-read metrics, unlockable milestones, and four accent themes (Emerald, Arctic, Amber, Silver).

## Tech Stack

- **Framework:** React 19 + TypeScript 5 + Vite 6
- **Styling:** Tailwind CSS 4 + CSS custom properties
- **Charts & Icons:** Recharts, Lucide React, React Markdown
- **Data APIs:** [TMDB API v3](https://developer.themoviedb.org/) (movies & TV, using your browser-saved key) and [Open Library API](https://openlibrary.org/developers/api) (books, no key required)
- **Persistence:** 100% client-side `localStorage` + portable JSON / CSV export & merge

## Hosting on GitHub Pages (Free, Zero Backend)

1. Push this repository to GitHub (on the `main` branch).
2. In your GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` workflow builds `dist/` and deploys automatically on every push to `main`.
4. Open your live site — on first launch, Cramptebox guides you through pasting your free TMDB v3 API key and stores it safely in your browser.

## Local Development

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/cramptebox.git
cd cramptebox

# 2. Install dependencies
npm install

# 3. Start dev server (optional: configure VITE_TMDB_API_KEY in .env, or enter it in the UI)
npm run dev
```

The app runs at `http://localhost:3000`.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port `3000` |
| `npm run build` | Build the static production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Remove the `dist/` build directory |

## Project Structure

```text
├── .github/workflows/
│   ├── ci.yml                 # Type-check & build CI
│   └── deploy.yml             # Automatic GitHub Pages deployment
├── public/favicon.svg         # App icon
├── src/
│   ├── components/            # Navigation, cards, modals (TMDB Key, Import/Export, Log, Auth)
│   │   └── views/             # Explore, Catalog, Books, Diary, Lists, Profile, Stats, Achievements
│   ├── context/               # LanguageContext, AuthContext & MediaContext
│   ├── data/                  # Avatars, tag presets, initial catalog structure
│   ├── services/              # TMDB and Open Library API clients
│   ├── types.ts               # Core TypeScript domain types
│   ├── index.css              # Design tokens and theme variables
│   └── App.tsx                # Root layout and lazy-loaded view routing
├── .env.example               # Optional local environment variable template
└── vite.config.ts             # Vite config (base: './' for GitHub Pages)
```

## API Attribution

- This product uses the [TMDB API](https://www.themoviedb.org/) but is not endorsed or certified by TMDB.
- Book metadata and covers are provided by [Open Library](https://openlibrary.org/).

## License

Released under the [MIT License](./LICENSE).
