# FilePathau Architecture

This document describes the source structure found in the supplied project archive. It is an architecture overview, not a security certification.

## Repository layout

```text
.
├── client/                 # React/Vite browser application
│   ├── src/
│   │   ├── App.jsx         # Main application and browser interactions
│   │   ├── main.jsx        # React entry point
│   │   ├── style.css       # Existing application styles
│   │   ├── art.jsx         # SVG/icon artwork
│   │   ├── format.js       # File-size formatting helper
│   │   ├── kinds.js        # File-kind classification helpers
│   │   └── *.test.js       # Client helper tests
│   └── vite.config.js      # Vite and /api development proxy
├── server/
│   ├── src/
│   │   ├── index.js        # Process startup, network/TLS setup
│   │   ├── app.js          # Express application and API routes
│   │   ├── tls.js          # TLS certificate loading/generation
│   │   ├── device.js       # Device naming and picture lookup
│   │   └── models.js       # Device model-name list loading/parsing
│   ├── test/app.test.js    # Backend HTTP integration tests
│   └── package.json
├── device-pictures/        # Optional local device images (ignored except README)
├── docs/                   # Project documentation and supplied PDFs
├── .github/                # Actions, Dependabot, PR templates
├── eslint.config.js
├── package.json            # npm workspace root and shared scripts
└── package-lock.json       # Shared dependency lockfile
```

## Runtime architecture

The root package declares `client` and `server` as npm workspaces. The browser application is built with Vite and React. The Node.js process starts an HTTPS server, creates the Express application, serves the built frontend, and exposes the API.

During development, Vite proxies `/api` requests to `https://localhost:3000`. In the normal built run, Express serves the generated frontend from `client/dist`.

## Main components

- `client/src/main.jsx` mounts the React application.
- `client/src/App.jsx` manages authentication state, device approval UI, uploads, downloads, deletion, file filters, and transfer status.
- `server/src/index.js` reads runtime settings, discovers local IPv4 addresses, loads TLS credentials, starts the listener, and prints connection information.
- `server/src/app.js` implements authentication/session handling, authorization middleware, file operations, transfer reporting, health checks, and static frontend serving.
- `server/src/tls.js` uses supplied certificate/key files when both are configured; otherwise it generates and reuses a local self-signed certificate.
- `server/src/device.js` maps browser/model information to device labels and optional pictures.
- `server/src/models.js` parses a public device model list and caches it locally.

## API surface observed

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health response |
| POST | `/api/login` | PIN login and session cookie |
| GET | `/api/status` | Current session state |
| POST | `/api/logout` | End current session |
| GET | `/api/me` | Current and PC device labels |
| GET | `/api/picture` | Optional device picture |
| GET | `/api/files` | List shared files |
| POST | `/api/files` | Upload files |
| GET | `/api/files/:name` | Download a listed file |
| DELETE | `/api/files/:name` | Delete a listed file |
| GET | `/api/devices` | List device requests/status |
| POST | `/api/devices/:id` | Approve or reject a device |
| GET | `/api/transfers` | Current transfer status |

The API table describes routes in source code. It does not replace an API specification or contract test suite.

## Runtime data and environment

The server reads `PORT`, `PIN`, `SHARE_DIR`, `CERT_FILE`, and `KEY_FILE`. By default it stores uploaded files in `shared/`, creates TLS data under `.certs/`, and may cache the model list as `.device-names.csv`. These are runtime/local data and must not be committed.

The application stores upload metadata in `.meta.json` inside the shared directory. No database engine or schema was found in the supplied archive.

## Tests and quality tooling

- Client helper tests use `node:test`.
- Backend tests exercise the Express application over HTTP and temporary directories.
- ESLint is configured at the repository root.
- CI runs lint, tests, frontend build, dependency audit, and a backend/frontend smoke test.

## Known documentation/coverage gaps

The supplied PDF code book and user guide contain outdated descriptions in places. For example, the guide describes per-device approval as future work even though device approval is implemented in the current backend. The code book startup and transfer narrative also does not fully match the current `server/src/index.js` and `server/src/app.js`. Treat source code and automated tests as the current implementation reference. The current automated tests do not provide broad browser-level UI coverage, cross-browser coverage, or a full deployment/infrastructure test.
