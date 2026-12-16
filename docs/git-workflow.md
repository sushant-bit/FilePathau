# Git and Branch Workflow

## Branch roles

| Branch | Purpose | Typical base/merge target |
| --- | --- | --- |
| `main` | Stable, production-ready history | Release PRs; protected |
| `develop` | Integration branch for completed work | Feature and fix PRs |
| `feature/<name>` | New functionality | Branch from `develop`; PR into `develop` |
| `fix/<name>` | Non-urgent bug correction | Branch from `develop`; PR into `develop` |
| `hotfix/<name>` | Urgent correction to production | Branch from `main`; PR into `main`, then propagate to `develop` |
| `release/<version>` | Stabilization, release notes, final checks | Branch from `develop`; PR into `main`, then synchronize `develop` |

Keep work branches short-lived. Use lowercase kebab-case names such as `feature/device-history` and `fix/upload-error-message`.

## Typical feature lifecycle

```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/short-description
# edit files and add tests
git status --short
git add <specific-files>
git diff --cached --check
git commit -m "feat: describe the change"
git push -u origin feature/short-description
```

Open a PR into `develop`. CI and reviewers check it. After approval and required checks pass, merge using the repository's selected merge method. Delete the remote feature branch after merge when appropriate.

## Bug fixes

Use `fix/<name>` for ordinary defects and target `develop`. For an urgent production issue, use `hotfix/<name>` from `main`, review and merge into `main`, then create a follow-up PR or merge to bring the same fix into `develop`. Avoid allowing the branches to diverge.

## Release lifecycle

Create `release/<version>` from a tested `develop`. Only release-blocking fixes and release documentation should normally enter this branch. Run the full checks and acceptance testing. Open a PR into `main`; after release, synchronize `main` back into `develop` and tag the approved release commit according to the team's release policy.

## Commit message convention

Use Conventional Commit-style prefixes:

- `feat:` new functionality
- `fix:` bug fix
- `docs:` documentation only
- `test:` tests
- `refactor:` internal restructuring without intended behavior change
- `build:` build/dependency tooling
- `ci:` automation workflows
- `chore:` maintenance

Examples: `docs: explain local environment setup`, `ci: test develop pull requests`.

## Pull Request expectations

- Keep one PR focused and reasonably small.
- State the problem, solution, risk, and test evidence.
- Link an issue where one exists.
- Do not include secrets, local runtime data, dependency folders, or generated build output.
- Require review and green required checks before merge.

## Updating a branch and resolving conflicts

```bash
git fetch origin
git switch feature/short-description
git merge origin/develop
# resolve conflicts in an editor; inspect every resolution
npm run lint
npm test
npm run build
git add <resolved-files>
git commit
git push
```

Do not blindly choose "ours" or "theirs" for all files. Understand the conflicting intent, preserve both valid changes where possible, and ask the relevant author when uncertain. Never force-push shared branches.

## First-time repository setup

The supplied ZIP does not contain `.git` metadata, so the previous history, remotes, tags, and branch state cannot be recovered from this archive. If this is the intended first Git repository, initialize it only after reviewing the files and ensuring secrets/runtime data are absent:

```bash
git init -b main
git add .
git status --short
git diff --cached --check
# Inspect staged filenames and scan for secrets before proceeding.
git commit -m "chore: initial FilePathau repository setup"
git branch develop
git remote add origin <github-repository-url>
# Push only after you have reviewed the repository and explicitly decided to publish.
git push -u origin main
git push -u origin develop
```

If the project already has a Git repository elsewhere, do not initialize a second repository over it. Work from the original clone so its history and remotes are preserved.
