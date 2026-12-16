# Deployment and Operations Guide

This document describes a safe deployment process; it does not deploy FilePathau or configure any infrastructure. The supplied project contains no deployment platform configuration, infrastructure-as-code, database service, or production hosting definition.

## Environment separation

| Environment | Purpose | Data and access |
| --- | --- | --- |
| Development | Local coding and debugging | Developer-owned test files and non-production credentials |
| Staging | Private pre-production validation | Isolated test storage, restricted access, staging-only secrets |
| Production | Live service for intended users | Persistent protected storage, restricted administrative access, monitored backups |

Do not reuse production PINs, certificates, uploaded files, or secrets in development or staging.

## Configuration

The backend reads `PORT`, `PIN`, `SHARE_DIR`, `CERT_FILE`, and `KEY_FILE` from the process environment. The project does not currently load `.env` files automatically. Configure variables through the shell, service manager, or hosting platform's secret/environment settings.

- Use a strong, private PIN if setting `PIN`; otherwise the application generates a random 8-digit PIN at startup.
- Set `SHARE_DIR` to a persistent volume with sufficient free space and restrictive OS permissions.
- Set both `CERT_FILE` and `KEY_FILE` when using a managed TLS certificate and private key. Protect the private key and restrict file permissions.
- Keep environment values and private credentials out of source control and build artifacts.

## Staging process

1. Merge approved changes into the integration/release flow.
2. Build from a reviewed commit or release candidate.
3. Deploy to an isolated staging host manually using the organization's approved process.
4. Inject staging-only settings and credentials through the host's secret manager.
5. Verify health endpoint, browser access, PIN login, device approval, upload/download/delete, storage limits, and logs using test data.
6. Record test evidence and obtain release approval before production.

## Production process

1. Confirm the release commit, PR approvals, CI checks, dependency alerts, and release notes.
2. Confirm the target host, network exposure, TLS certificate, persistent storage, access controls, and backup recovery procedure.
3. Take and verify a pre-release backup of required runtime data.
4. Deploy using a controlled maintenance/release window and the organization's approved process.
5. Run smoke tests with non-sensitive test data and monitor errors, disk space, and service availability.
6. Record the deployed commit and operator/time for traceability.

No automated deployment is configured by this repository setup.

## File storage and metadata

The application stores uploaded files in `SHARE_DIR` (default `shared/`) and writes `.meta.json` in that directory. There is no database schema or database service in the supplied project. The directory must be persistent and protected from unrelated users/processes. Confirm the volume supports the file sizes and atomic rename behavior expected by the application. Do not place the shared folder inside a public web root or commit it to Git.

The application currently has per-file and total quota limits in its source. Confirm operational disk capacity separately; application quotas are not a substitute for disk monitoring.

## Backups

Back up the shared directory, including `.meta.json`, using an encrypted and access-controlled backup destination. Define retention and recovery-point objectives with the service owner. Test restores periodically into an isolated directory. If custom TLS credentials are required for recovery, store them in a separate approved secret-management/backup system, not in the application archive or Git.

## Rollback

1. Stop or drain the affected service according to the host's procedure.
2. Redeploy the last known-good reviewed build/commit.
3. Preserve current logs and failed-release details for diagnosis.
4. Do not overwrite or restore user-uploaded files blindly. Restore storage only when data corruption/loss is confirmed and the owner approves the recovery point.
5. Verify health, login, device approval, and file operations.
6. Document the incident and follow up with a reviewed fix.

Because the project has no database migrations in the supplied archive, no database rollback procedure is defined here. If a database is introduced later, schema migration and backward-compatibility procedures must be designed before deployment.

## Production readiness limitations

A passing build does not establish production readiness. Before public or broad deployment, arrange an independent security review, verify TLS and network exposure, test backup restoration, add operational monitoring/alerting, decide on malware scanning and file-retention policy, and expand automated coverage. Uploaded files are not scanned by the current application.
