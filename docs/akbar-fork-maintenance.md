# Akbar fork maintenance guide for `camofox-browser`

This repo is managed as a standard **fork + upstream** setup.

## Canonical GitHub repos

- `origin` → `https://github.com/Rizqiansyah/camofox-browser`
- `upstream` → `https://github.com/jo-inc/camofox-browser`

## Canonical local checkout

Use this checkout as the clean maintained repo:

- `/home/default/ai/camofox-browser-upstream-custom`

There is also an older local checkout and an older GitHub repo (`camofox-browser-monash-okta`). Treat those as legacy/history, not the main maintained fork.

---

## Branch model

### `upstream-main`
Purpose:
- exact mirror of upstream default branch
- no local commits
- read-only except when syncing from upstream

Rule:
- do **not** develop on this branch

### `akbar-main`
Purpose:
- maintained Akbar branch
- carries your accepted custom changes on top of upstream
- should be the default branch of your GitHub fork

Rule:
- merge or rebase feature work here after verification

### feature branches
Examples:
- `feat/upstream-hook-plugin-runtime`
- `feat/persistent-profile`
- `feat/password-manager`

Purpose:
- short-lived working branches
- open PRs against `akbar-main`

---

## Current intended flow

1. sync upstream into `upstream-main`
2. rebase `akbar-main` onto `upstream-main`
3. rebase feature branches onto `akbar-main`
4. test
5. push

---

## Remote sanity check

Run:

```bash
git remote -v
```

Expected:

```bash
origin   https://github.com/Rizqiansyah/camofox-browser.git
upstream https://github.com/jo-inc/camofox-browser.git
```

---

## Daily commands

### 1. update upstream mirror

```bash
git fetch upstream --prune
git checkout upstream-main
git reset --hard upstream/master
git push --force-with-lease origin upstream-main
```

Notes:
- this is safe because `upstream-main` is a mirror branch
- use `reset --hard` here deliberately

### 2. move Akbar branch onto latest upstream

```bash
git checkout akbar-main
git rebase upstream-main
git push --force-with-lease origin akbar-main
```

Use rebase because this fork is primarily maintained by one person and a linear history is easier to reason about.

If you ever want history stability instead of rewrite cleanliness, switch this step to merge:

```bash
git checkout akbar-main
git merge upstream-main
git push origin akbar-main
```

### 3. start a new feature branch

```bash
git checkout akbar-main
git pull --ff-only origin akbar-main
git checkout -b feat/my-change
```

### 4. update a feature branch after Akbar branch moved

```bash
git checkout feat/my-change
git rebase akbar-main
```

### 5. publish a feature branch

```bash
git push -u origin feat/my-change
```

### 6. merge feature branch into Akbar branch

If the branch is small and you want linear history:

```bash
git checkout akbar-main
git pull --ff-only origin akbar-main
git merge --ff-only feat/my-change
git push origin akbar-main
```

If fast-forward is not possible, prefer rebase first:

```bash
git checkout feat/my-change
git rebase akbar-main
git checkout akbar-main
git merge --ff-only feat/my-change
git push origin akbar-main
```

---

## Current repo policy

### Allowed
- small generic hooks in core files
- policy/custom behavior in isolated plugins
- scripts/service glue outside core

### Avoid
- large long-lived direct fork of `server.js`
- uncommitted local runtime hacks
- developing directly on `upstream-main`
- using the legacy `camofox-browser-monash-okta` repo as canonical source of truth

---

## Testing commands

### syntax

```bash
node --check server.js
node --check lib/config.js
node --check lib/launcher.js
node --check lib/plugins.js
```

### focused unit/plugin checks

```bash
npm test -- --runInBand plugins/monash-okta-runtime/plugin.test.js tests/unit/runtimeCustomizationHooks.test.js
npm test -- --runInBand tests/unit/sessionCleanup.test.js tests/unit/typeKeyboardMode.test.js
```

### full e2e

Use the dedicated e2e config, not the generic `npm test` path for isolated e2e files:

```bash
NODE_OPTIONS='--experimental-vm-modules' npx jest --config jest.config.e2e.cjs --runInBand tests/e2e
```

Why:
- e2e relies on `tests/e2e/globalSetup.js`
- generic `npm test ... tests/e2e/foo.test.js` can bypass that setup and give misleading failures

---

## How to inspect branch relationships

```bash
git branch -vv
git log --oneline --graph --decorate --all --max-count=30
```

Useful comparisons:

```bash
git diff upstream-main..akbar-main --stat
git diff akbar-main..feat/my-change --stat
```

---

## How to recover from a bad rebase

Before a risky rebase:

```bash
git branch backup/$(git rev-parse --abbrev-ref HEAD)-$(date +%Y%m%d-%H%M%S)
```

If a rebase goes wrong:

```bash
git rebase --abort
```

If you already completed it and want to go back:

```bash
git reflog
git reset --hard <old-commit>
```

---

## GitHub-side policy

Recommended settings for the fork:
- default branch: `akbar-main`
- keep `upstream-main` pushed and visible
- use feature branches for non-trivial work
- optionally open PRs from feature branches into `akbar-main` even when working solo, to preserve review context

---

## One-time setup checklist

- [x] fork exists on GitHub
- [x] local remotes use `origin` = fork and `upstream` = source repo
- [x] `upstream-main` exists as mirror branch
- [x] `akbar-main` exists as maintained branch
- [ ] migrate or archive any still-needed content from legacy `camofox-browser-monash-okta`

---

## Short version

- `upstream-main` = mirror upstream exactly
- `akbar-main` = your maintained branch
- `feat/*` = work branches
- sync upstream into `upstream-main`
- rebase `akbar-main` onto it
- keep custom behavior isolated from core whenever possible
