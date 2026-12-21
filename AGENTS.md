# Git rules for this project

Follow these rules every time you use git or gh.

## Branches
- master has released code. develop has finished features.
- Never commit or push directly on master or develop.
- Start each new branch from the newest develop.
- Names: feature/..., fix/... or hotfix/... (a hotfix starts from master).
- One branch has one feature.

## Every commit must be
- Complete: the app starts, the change works, and all the files it needs are in it.
- One feature: one change only. If the message needs "and", make two commits.
- Not too big: about 100 changed lines or less, in 1 to 5 files (not counting package-lock.json).

## How to commit
- Message: "type: what you did". Types: feat, fix, docs, refactor, chore.
- Add files by name. Do not use "git add ." or "git add -A".
- Never commit .env or node_modules.
- Show me the files and the message, then wait for my yes.

## Pull requests
- Use gh. The base branch is develop. The reviewer is KimangKhenng.
- The text says what I did and how to test it.
- Show me the title and the text before you create it.
- Never merge before the reviewer approves.

## Release and hotfix
- Release: pull request from develop into master. Never delete develop.
- Hotfix: branch from master, pull request into master, then into develop too.

## Never
- No git push --force and no git reset --hard.
- Do not change or remove the branch protection on GitHub.
- Do not delete files or branches without asking me.