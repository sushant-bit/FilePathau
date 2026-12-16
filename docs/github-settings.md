# GitHub Repository Settings Checklist

These settings are recommendations for a repository administrator. They are not configured by files in this archive and must be enabled manually in GitHub.

## Branch protection / rulesets

Create rulesets (or classic branch protection rules) for `main` and `develop`:

- Require changes to arrive through a Pull Request; prohibit direct pushes for normal contributors.
- Require at least one approval from someone other than the author. Increase this for higher-risk releases if the team size permits.
- Dismiss stale approvals when new commits are pushed.
- Require approval of the most recent reviewable push where appropriate.
- Require status checks before merge. After the first workflow run, select the actual CI and CodeQL check names shown by GitHub. At minimum require the CI verification job; require CodeQL when its check is available and reliable for the repository.
- Require branches to be up to date before merging if the team accepts the extra CI runs.
- Block force pushes and branch deletion for protected branches.
- Do not allow bypasses except for a small, documented administrator/release-manager group.

For `main`, consider requiring signed commits and linear history if these match the team's tooling. Do not require code-owner review until a `CODEOWNERS` file and responsible reviewers exist.

## Repository access

- Grant the least privilege needed: maintainers/admins, write access for contributors, and read access for observers.
- Use teams rather than sharing personal credentials.
- Require multi-factor authentication for organization members where possible.
- Review collaborators and deploy keys periodically.

## Security features

In **Settings → Code security and analysis**, enable the available options:

- Dependabot alerts.
- Dependabot security updates.
- Secret scanning and push protection, when available for the repository/plan.
- CodeQL code scanning (the repository already contains a CodeQL workflow; confirm it runs successfully).
- Private vulnerability reporting, if supported.

Enable GitHub Actions with least-privilege workflow permissions. The CI workflow currently requests read-only repository contents permission; CodeQL requests the additional security-events write permission required to upload analysis results.

## Pull Request settings

- Require PRs for protected branches.
- Consider enabling automatic deletion of head branches after merge.
- Choose and document a merge method (squash, merge commit, or rebase) and apply it consistently.
- Keep the PR template and issue templates under review as the team evolves.

## Manual verification

After configuring settings, open a test PR and verify that direct pushes are blocked, approval is required, required checks appear, failing checks prevent merge, and force pushes are rejected. Do not assume a settings page being visited means a rule is active; test the rule with an account that has ordinary contributor permissions.
