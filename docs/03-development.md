# Development

## Setup

For development with hot-reload:

```bash
npm install
npm run dev
```

`npm run dev` runs the server with [tsx](https://tsx.is/) under nodemon (`nodemon.json`), restarting on changes in `server/`.

The project is ESM (`"type": "module"`): relative imports under `server/` carry their `.js` extension (`./x.js`, `./dir/index.js`), even from `.ts` files. `server/` uses relative imports only; the `@server/*` alias is for tests (Vitest resolves it).

No build emits decorator metadata (tsx, Vitest and `tsc` alike), so TypeORM cannot infer a column type from its TypeScript type: every `@Column` must declare it (`@Column({ type: 'varchar' })`, `'integer'`, `'boolean'`, `'datetime'`…). A column without a type crashes the server at startup with `ColumnTypeUndefinedError`, and `tests/server/entityColumnTypes.test.ts` fails.

Or using the dev Docker Compose (includes Audiobookshelf, Readarr, Mailpit, and Authelia for OIDC testing):

```bash
docker compose -f docker-compose.dev.yml up
```

## Useful commands

```bash
npm run lint             # Biome (lint + format check)
npm run lint:fix         # Biome, apply safe fixes and formatting
npm run typecheck        # TypeScript type-check
npm run test             # Unit tests (Vitest)
npm run test:e2e         # E2E tests (Playwright)
npm run test:coverage    # Unit tests with coverage
```

## Migrations

The TypeORM CLI runs through tsx against `server/datasource.ts`, using the database in `CONFIG_DIR` (default `config/`):

```bash
npm run migration:generate -- server/migration/<Name>   # Diff entities against the database
npm run migration:run                                   # Apply pending migrations
```

A generated migration must then be imported and added to `migrations` in `server/datasource.ts`: migrations are listed explicitly, not loaded by glob (a glob matching nothing skips them without any error). `tests/server/datasource.test.ts` fails while a file of `server/migration/` is not registered.

## Dev services

The dev Docker Compose stack includes:

| Service              | Purpose                          |
|----------------------|----------------------------------|
| **Audiobookshelf**   | Local library source             |
| **Readarr**          | Local download manager           |
| **Mailpit**          | Email testing (catches all SMTP) |
| **Authelia**         | Local OIDC provider              |

### Authelia (OIDC testing)

[Authelia](https://www.authelia.com/) is preconfigured as a local OIDC provider:

- **Test user**: `authelia` / `password` (email: authelia@example.com)
- **OIDC client**: ID `librarr`, secret `librarr-dev-secret`
- **Callback URL**: `http://localhost:5055/api/v1/auth/oidc/authelia/callback`

## Environment variables

| Variable         | Dev value     | Description                              |
|------------------|---------------|------------------------------------------|
| `DB_SYNCHRONIZE` | `true`        | Auto-sync database schema (dev only)     |
| `NODE_ENV`       | `development` | Enables dev features and verbose logging |
