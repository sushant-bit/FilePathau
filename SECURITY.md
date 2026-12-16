# Security Policy

## Reporting a vulnerability

Please do not report security vulnerabilities in public issues or discussions. If GitHub private vulnerability reporting is enabled for this repository, use **Security → Report a vulnerability**. Otherwise, contact the repository maintainers through a private channel and request a secure reporting method.

Do not include exploit details or sensitive user data in a public report.

## Operational security notes

- Use FilePathau only on trusted networks.
- Keep the PIN private and do not reuse a production PIN.
- Anyone with an approved session can access shared files; device approval is not per-file authorization.
- Treat device names as labels, not verified identities.
- Uploaded files are not malware-scanned by the application.
- Protect the TLS private key and any environment configuration outside Git.
- Keep Node.js and dependencies updated; review Dependabot alerts and CI results.

The presence of security headers, PIN throttling, HTTPS, and automated analysis does not constitute an independent security audit or penetration test.
