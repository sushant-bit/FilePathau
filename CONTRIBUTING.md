# Contributing to FilePathau

Thank you for helping improve FilePathau. This guide describes the expected team workflow. Keep changes focused and avoid changing application behavior unless the issue explicitly calls for it.

## Before starting

1. Read the README and relevant documentation under `docs/`.
2. Check existing issues and Pull Requests. Open an issue for substantial work so the team can agree on the scope.
3. Never put real credentials, `.env` files, TLS private keys, certificates, uploaded files, or personal data in a commit.

## Clone and install

```bash
git clone <repository-url>
cd FilePathau
npm ci
```

Replace `<repository-url>` with the repository's HTTPS or SSH clone URL.

## Branches

Start from the correct base branch and create a descriptive branch:

```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/short-description
```

Use `feature/*` for features, `fix/*` for bugs, `hotfix/*` for urgent production corrections, and `release/*` for release preparation. Follow the target branch rules in [docs/git-workflow.md](docs/git-workflow.md).

## Make and verify changes

- Keep a change focused on one issue.
- Do not commit generated output, dependencies, local uploads, secrets, or private credentials.
- Add or update tests when behavior changes.
- Preserve existing API contracts unless an approved issue explicitly requires a change.
- Run these checks from the repository root:

```bash
npm run lint
npm test
npm run build
```

If a command cannot run, include the exact command and reason in the Pull Request rather than claiming it passed.

## Commit and push

Use Conventional Commit-style messages, for example:

```bash
git add <files>
git diff --cached --check
git commit -m "docs: add deployment guidance"
git push -u origin feature/short-description
```

Do not force-push shared branches. Do not rewrite another developer's commits without coordinating with them.

## Pull Requests

1. Open a PR from your work branch into the target branch (`develop` for normal feature work; `main` only for approved release or hotfix flow).
2. Explain the problem, the solution, risks, and any operational impact.
3. Link the related issue.
4. List tests and checks actually run, including failures or omissions.
5. Include screenshots only when a visual change is explicitly part of the work.
6. Request review from the appropriate code owner/team member.
7. Resolve review comments and wait for required CI checks before merge.

Reviewers should check correctness, scope, security, maintainability, test coverage, documentation, and whether secrets or unrelated files are included. The author should not approve their own PR when branch protection requires independent approval.

## Merge conflicts

Fetch the latest target branch, merge it into your branch, resolve conflicts carefully, run checks again, and push the resolution. Never blindly accept all incoming or current changes. Ask the relevant author when the intended behavior is unclear.

## Reporting security issues

Do not disclose vulnerabilities in public issues. Follow the private reporting instructions in [SECURITY.md](SECURITY.md).
