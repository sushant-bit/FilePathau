# FilePathau

FilePathau transfers files between phones and a PC over the same trusted Wi-Fi network. The PC runs a Node.js HTTPS server; phones connect using a browser. File transfers are stored in a local shared directory rather than sent through a cloud service.

> **Network safety:** Use FilePathau only on a trusted network and with people you trust. Anyone who is authenticated and approved can access shared files. The built-in TLS certificate is self-signed, so browsers may show a certificate warning on first use. Review [SECURITY.md](SECURITY.md) before exposing the service to other networks.

## Technology

- Frontend: React 19 and Vite
- Backend: Node.js (ES modules) and Express 5
- Upload handling: Multer
- Tests: Node.js built-in test runner
- Quality checks: ESLint
- Repository: npm workspaces with one root lockfile

See [docs/architecture.md](docs/architecture.md) for the inspected application structure and API overview.

## Requirements

- Node.js 22 or later (the root package declares `node >=22`)
- npm compatible with the lockfile (npm 10 is used in the current CI workflow)
- A PC and phone connected to the same trusted local network

## Local development

```bash
npm ci
npm run dev
```

The root development script starts the backend and Vite frontend. The Vite development server proxies `/api` requests to `https://localhost:3000`; the backend uses a self-signed certificate. Open the Vite URL printed by the frontend process.

For a production-style local run:

```bash
npm ci
npm run build
npm start
```

The server prints its URL, QR code, PIN, and TLS certificate fingerprint. Open the printed address on the PC or scan the QR code from a phone on the same network, then enter the PIN. The PC can approve or reject connecting devices.

Stop the server with `Ctrl+C` when finished.

## Environment configuration

The server reads `PORT`, `PIN`, `SHARE_DIR`, `CERT_FILE`, and `KEY_FILE` from the process environment. See [.env.example](.env.example) for descriptions and example values.

The application does **not** currently load `.env` files automatically. Export variables in your shell or configure them in the process manager. If supplying a custom certificate, set both `CERT_FILE` and `KEY_FILE`. Never commit real `.env` files, certificates, or private keys.

Default values:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Listener port |
| `PIN` | Random 8-digit value | Device authentication PIN |
| `SHARE_DIR` | `./shared` | Uploaded-file storage |
| `CERT_FILE` | Generated certificate | Optional custom TLS certificate |
| `KEY_FILE` | Generated key | Optional custom TLS private key |

## Quality checks

Run from the repository root:

```bash
npm run lint
npm test
npm run build
```

- `npm run lint` runs ESLint across the repository.
- `npm test` runs the client and server workspace test scripts.
- `npm run build` builds the Vite frontend into `client/dist`.

The server test suite uses Node's built-in test runner. There is no separate backend compilation step because the backend is plain JavaScript executed by Node.js.

## Repository workflow

- `main` is the protected, production-ready branch.
- `develop` is the shared integration branch.
- Work on short-lived `feature/*`, `fix/*`, `hotfix/*`, and `release/*` branches.
- Open a Pull Request and wait for review and required CI checks before merging.

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/git-workflow.md](docs/git-workflow.md) before contributing.

## Deployment and operations

Deployment is intentionally not automated by this repository setup. Review [docs/deployment.md](docs/deployment.md) for environment separation, secrets, storage, backups, rollout, and rollback guidance. A successful build is not a production-readiness or security certification.

## Project documentation

- [Architecture](docs/architecture.md)
- [Git and branch workflow](docs/git-workflow.md)
- [Deployment and operations](docs/deployment.md)
- [GitHub repository settings](docs/github-settings.md)
- [Repository audit](docs/repository-audit.md)
- [Contributing guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

## License

No license file was present in the supplied project archive. Add a license only after the project owner has selected the intended terms.
