# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express application. `server.js` configures the app; `config.js` contains shop, tax, inventory, and coupon settings. API handlers live in `routes/`, business logic in `lib/`, and the browser interface in `public/` (`index.html`, `css/`, and `js/`). `data/db.json` is the local data store. `docs/architecture.svg` documents the application. There is no separate test directory or build output in the current repository.

## Build, Test, and Development Commands

- `npm start` runs `node server.js` and starts the local server on port 3000 by default; `PORT` can override it.
- `npm test` is currently a placeholder that exits with “no test specified”; it does not run a test suite.
- No build or lint command is configured. Do not describe changes as tested unless you have run a relevant check and it succeeds.

Install dependencies using the repository’s package manager only when authorized. Keep generated dependencies such as `node_modules/` out of commits.

## Coding Style & Naming Conventions

Match the existing CommonJS JavaScript style: two-space indentation, single-quoted strings, semicolons, and `var` declarations. Use camelCase for functions and variables, and descriptive lower-case filenames such as `inventory.js`. Keep HTTP request handling in the relevant router and move reusable business rules into `lib/`. Preserve existing field names (for example, product `id`, `stock`, `reserved`; order line `id`, `qty`) when changing persistence or API behavior.

## Testing Guidelines

There is no configured test framework or coverage requirement. For changes, add focused tests if introducing a test setup is part of the task; otherwise perform a narrow manual or static check appropriate to the change. Never claim `npm test` validates behavior until its placeholder is replaced with a real suite.

## Commit & Pull Request Guidelines

Git history was unavailable in this checkout, so no established commit convention could be confirmed. Use concise imperative subjects, for example `Fix inventory restoration on cancellation`. Pull requests should explain the user-visible change, note affected routes or data fields, include verification steps, and provide screenshots for browser UI changes. Call out any `data/db.json` migration or compatibility impact.

## Security & Data Handling

Do not commit real customer data, secrets, or local backups. `data/db.json` contains customer and transaction records; preserve its structure and avoid unnecessary edits. Keep credentials out of source control and review authorization and escaping when adding endpoints or rendering user-provided values.
