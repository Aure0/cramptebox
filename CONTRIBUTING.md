# Contributing to Cramptebox

Thank you for your interest in contributing to Cramptebox.

## Development Workflow

1. Fork the repository and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Install dependencies and copy `.env.example` to `.env` with your own `VITE_TMDB_API_KEY`.
3. Run the app locally with `npm run dev`.
4. Before opening a pull request, verify that type-checking and the production build succeed:
   ```bash
   npm run lint
   npm run build
   ```

## Guidelines

- **Never commit secrets or API keys** (keep `.env` untracked).
- **Use real API data** from TMDB and Open Library — avoid fabricated ratings or placeholder metrics.
- **Follow the design token system** in `src/index.css` (`.cb-panel`, `.cb-inset`, `var(--accent)`, etc.) so changes remain consistent across all four accent themes.
- Keep pull requests focused and include a short summary of what changed and why.
