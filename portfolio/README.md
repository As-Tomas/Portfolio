# Portfolio

Run `npm ci`, `npm test`, and `npm run dev` in this directory to work on the React app. Vite serves the app directly during frontend development.

Production runs on Cloudflare Workers. `npm run deploy` builds the app and publishes the Worker and its assets together. Configure `PORTFOLIO_PIN` as a six-digit Worker secret and `SESSION_SECRET` as an independently generated random secret of at least 32 characters. Both are required for the Worker to serve the portfolio. Changing either secret invalidates existing sessions.

To test the PIN screen locally, run `npm run build`, put test values for both secrets in the ignored `.dev.vars` file, and run `npx --yes wrangler@4.169.1 dev`. The Worker checks the PIN before serving the portfolio or any of its files. It rate-limits login attempts and remembers access for eight hours.
