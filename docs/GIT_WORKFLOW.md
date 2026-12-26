# Git Workflow - ReservaMe

## 1. Purpose

This document defines the Git workflow for ReservaMe.

All contributors and AI coding agents must follow these conventions.

The project uses a simplified Git Flow strategy.

## 2. Branch Strategy

### Permanent branches

| Branch | Purpose |
|---|---|
| `main` | Production-ready code. |
| `develop` | Integration branch for ongoing development. |

### Temporary branches

Temporary branches must be created from `develop`, unless a specific workflow requires otherwise.

| Prefix | Purpose | Example |
|---|---|---|
| `feature/` | New functionality | `feature/booking-engine` |
| `fix/` | Bug fixes | `fix/availability-calculation` |
| `refactor/` | Code refactoring | `refactor/reservation-service` |
| `docs/` | Documentation | `docs/api-documentation` |
| `test/` | Test-related changes | `test/booking-integration` |
| `tooling/` | Tooling and infrastructure changes | `tooling/docker-postgresql` |

Branch names must:
- Use lowercase.
- Use kebab-case.
- Be descriptive and concise.
- Avoid spaces and special characters.

## 3. Development Workflow

### Starting a new task

Always start from an updated `develop` branch.

```bash
git switch develop
git pull --ff-only
git switch -c feature/feature-name
```

### During development

- Keep changes focused on the assigned task.
- Avoid mixing unrelated changes.
- Commit logical and complete units of work.
- Run relevant tests before considering the task complete.

### Finishing a feature

Push the feature branch when authorized:

```bash
git push -u origin feature/feature-name
```

Create a Pull Request with:

- Base: `develop`.
- Compare: `feature/feature-name`.

Review the changes and checks before merging.

After merging, delete the temporary branch when appropriate.

## 4. Commit Convention

Use Conventional Commits.

### Format

```text
type(scope): description
```

### Allowed types

| Type | Usage |
|---|---|
| `feat` | New functionality. |
| `fix` | Bug fixes. |
| `refactor` | Code restructuring without changing behavior. |
| `test` | Adding or modifying tests. |
| `docs` | Documentation changes. |
| `chore` | Maintenance, tooling and configuration. |
| `style` | Formatting changes without behavioral impact. |
| `perf` | Performance improvements. |
| `build` | Build system and dependency changes. |
| `ci` | Continuous integration changes. |

### Examples

```text
feat(booking): implement availability calculation

fix(reservations): prevent resource double booking

test(booking): add availability unit tests

docs(api): document reservation endpoints

chore(deps): update backend dependencies

ci(github): add backend test workflow
```

### Commit rules

- Write commit messages in English.
- Use the imperative mood in descriptions.
- Keep the subject concise.
- Use lowercase descriptions.
- Do not end the subject with a period.
- Include a scope when it adds useful context.
- Each commit should represent one logical change.
- Never use vague messages such as `update`, `changes` or `fix`.

## 5. Pull Request Policy

### Feature branches → develop

All feature, fix, refactor, docs and test branches must target `develop`.

Requirements:
- Relevant tests must pass.
- Changes must be reviewed.
- No unrelated modifications.
- Resolve review conversations before merging.

Merge strategy:

**Squash and merge**

This keeps the `develop` history clean by grouping each completed task into a single commit.

### develop → main

Production releases must be promoted from `develop` to `main` through a Pull Request.

Requirements:
- All intended changes must be integrated.
- Relevant tests must pass.
- The application must build successfully.
- No known blocking issues.
- The release must be reviewed before merging.

Merge strategy:

**Create a merge commit**

Preserve the integration history between `develop` and `main`.

Do not use Squash and Merge for production promotion.

## 6. GitHub Branch Protection

The following GitHub Rulesets are expected.

### main

Ruleset: `protect-main`

- Enforcement: Active.
- Pull Request required.
- Required approvals: 0.
- Restrict deletions.
- Block force pushes.
- Resolve conversations before merging, when enabled.

### develop

Ruleset: `protect-develop`

- Enforcement: Active.
- Pull Request required.
- Required approvals: 0.
- Restrict deletions.
- Block force pushes.

Required status checks will be introduced when CI is configured.

## 7. Release Strategy

Use Semantic Versioning:

```text
MAJOR.MINOR.PATCH
```

Examples:

| Version | Meaning |
|---|---|
| `0.1.0` | Initial development release. |
| `0.2.0` | New backward-compatible functionality. |
| `0.2.1` | Backward-compatible bug fix. |
| `1.0.0` | First stable production release. |

While the application is in initial development, use `0.x.x` versions.

Create Git tags only for releases integrated into `main`.

Example:

```bash
git switch main
git pull --ff-only
git tag -a v0.1.0 -m "Release v0.1.0"
```

Push the tag when authorized:

```bash
git push origin v0.1.0
```

Do not create a release tag for every commit.

## 8. Hotfixes

Hotfix branches are not part of the initial workflow.

If a production issue requires an urgent correction:
1. Stop and explain the issue.
2. Propose a dedicated hotfix workflow.
3. Obtain approval before creating or merging a hotfix branch.
4. Ensure the correction is also integrated into `develop`.

## 9. Git Safety Rules

- Never commit directly to `main` or `develop`.
- Never use `git push --force` or `git push --force-with-lease`.
- Never rewrite shared branch history.
- Never delete permanent branches.
- Never use destructive Git commands without explicit approval.
- Never discard uncommitted changes without permission.
- Check `git status` before committing.
- Review the diff before creating commits.
- Never commit until the new files and diff have been reviewed and approved by the user.
- Do not stage unrelated files.
- Never commit secrets, credentials or environment files.
- Do not merge Pull Requests without explicit user approval.
- Do not push commits or tags without explicit user approval.

## 10. AI Agent Responsibilities

AI coding agents must:

1. Read this document before performing Git operations.
2. Verify the current branch before modifying files.
3. Check for uncommitted changes before starting work.
4. Create temporary branches from the latest `develop`.
5. Follow the established branch naming conventions.
6. Use Conventional Commits.
7. Run relevant tests before proposing integration.
8. Explain the intended Git operations before executing them.
9. Request authorization before pushing, merging or performing destructive operations.
10. Never bypass GitHub branch protection rules.
11. Show the new files and the diff, and obtain explicit approval before committing.

When the current repository state conflicts with this workflow, stop and explain the conflict instead of attempting to resolve it automatically.