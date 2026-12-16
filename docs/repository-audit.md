# FilePathau Repository Audit

**Audit basis:** supplied `FilePathau (1).zip` archive, inspected 16 December 2026. This is a source/configuration review of the supplied snapshot, not an independent security audit or penetration test.

## Executive summary

The project is an npm-workspaces monorepo containing a React 19/Vite frontend and a Node.js/Express 5 backend. It already has a root lockfile, ESLint, client and server tests, GitHub Actions CI, CodeQL, Dependabot, and basic contribution/security documentation. The archive does not contain `.git` metadata, so commit history, remotes, tags, and existing branch state could not be inspected.

## Architecture and entry points

- Root `package.json`: declares `client` and `server` npm workspaces and shared `dev`, `lint`, `test`, `build`, and `start` scripts.
- `client/src/main.jsx`: React mount point.
- `client/src/App.jsx`: main browser application and user interactions.
- `client/vite.config.js`: Vite configuration and `/api` proxy to the local HTTPS backend.
- `server/src/index.js`: Node process startup, environment configuration, network address discovery, TLS setup, and server listener.
- `server/src/app.js`: Express app, authentication/session middleware, device approval, file APIs, upload handling, transfer status, and static frontend serving.
- `server/src/tls.js`: custom or generated TLS certificate handling.
- `server/src/device.js`: device label and picture lookup.
- `server/src/models.js`: device model list parsing and caching.

## Dependencies and scripts

The root workspace uses ESLint 9 and React-related ESLint plugins. The client uses React 19, React DOM, Vite, and the React Vite plugin. The server uses Express 5, Multer, qrcode-terminal, and selfsigned. The project declares Node.js `>=22`.

Existing scripts:

| Location | Script | Actual action |
| --- | --- | --- |
| Root | `dev` | Starts server and client development scripts |
| Root | `lint` | `eslint .` |
| Root | `test` | Runs tests in all npm workspaces |
| Root | `build` | Runs the client Vite build |
| Root | `start` | Starts the server workspace |
| Client | `test` | `node --test` |
| Server | `test` | `node --test` |

There is no separate backend compile/build script because backend code is plain Node.js JavaScript. The server is exercised by integration tests and a CI smoke test.

## API surface

The backend source defines `GET /api/health`, `POST /api/login`, `GET /api/status`, `POST /api/logout`, `GET /api/me`, `GET /api/picture`, `GET /api/files`, `POST /api/files`, `GET /api/files/:name`, `DELETE /api/files/:name`, `GET /api/devices`, `POST /api/devices/:id`, and `GET /api/transfers`.

## Environment and runtime data

The server reads `PORT`, `PIN`, `SHARE_DIR`, `CERT_FILE`, and `KEY_FILE`. Default storage is `shared/`; generated TLS material is stored under `.certs/`; device model data may be cached in `.device-names.csv`; upload metadata is `.meta.json` inside the shared directory. The app does not load `.env` files itself. A custom TLS certificate and key are used only when both paths are supplied.

No database engine, migration, or database schema was found in the archive. The current application stores files and associated metadata on disk.

## Existing functionality observed

The source implements PIN login, session cookies, device approval/rejection by the PC, file listing/upload/download/deletion, upload progress reporting, transfer status, file-kind filtering, device naming/pictures, file-size and storage quota checks, and HTTPS. The audit changes do not modify frontend or backend source files.

## Existing GitHub and quality configuration

The original archive included `.gitignore`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/dependabot.yml`, and a PR template. The original CI ran install, full npm audit, lint, tests, frontend build, server health/static smoke checks, and packaged an artifact. The original CI push trigger covered `main`; PRs were not restricted to target branches.

## Findings and recommendations

1. The ZIP contains no `.git` directory. Preserve an existing clone if one exists; otherwise initialize a new repository only after review.
2. Add a safe `.env.example` and ensure the ignore rules do not ignore that example while continuing to ignore real environment files.
3. Expand setup and architecture documentation and document the existing scripts accurately.
4. Document the proposed `main`/`develop` and short-lived branch model, PR review, and conflict resolution.
5. Add issue templates and improve the PR template.
6. Run CI on pushes to the working branch types and PRs targeting integration/release branches; retain full dependency audit, lint, tests, frontend build, and server smoke test.
7. Add explicit deployment, backup, rollback, and manual GitHub protection guidance. No deployment workflow is added.
8. Increase automated test coverage over time, particularly browser-level UI tests, device/browser compatibility, and edge cases around uploads, cancellation, storage exhaustion, and recovery.
9. Review the supplied PDF code book before treating it as current documentation. Its startup/transfer description differs from the inspected current source in places.
10. A successful local build does not prove production readiness. Obtain an independent security review and verify deployment controls, backup restoration, monitoring, and file-handling policy before broad production use.

## Validation performed and limitations

- Archive extraction and source/configuration inspection completed.
- Node.js v22.16.0 and npm 10.9.2 were available.
- JSON syntax validation passed for root/client/server package manifests and lockfile.
- YAML syntax parsing passed for CI, CodeQL, and Dependabot workflows.
- A targeted scan found no PEM private-key headers, common AWS access-key IDs, GitHub token prefixes, or Slack token prefixes in the inspected source snapshot. This is not a comprehensive secret scanner.
- Original application source, tests, package manifests, PDFs, and device picture README were hash-compared after preparation; none were changed.
- Dependency installation could not be completed in the audit environment: the first `npm ci` timed out, and a retry against the partially populated `node_modules` directory failed with a filesystem permission error. ESLint was consequently unavailable. The two client helper tests passed when run directly with `node --test client/src/*.test.js` (2 passed, 0 failed). The full workspace test command, backend integration tests, frontend build, npm audit, and runtime smoke test remain unverified in this environment.
- No Git repository was initialized, no commit was created, no remote was configured, no branch was pushed, no GitHub settings were changed, and nothing was deployed.
