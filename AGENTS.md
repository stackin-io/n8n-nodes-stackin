# AGENTS.md

Rules an AI agent (or a new contributor) follows in this repo.

## Commits and branches

[Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope)!: description`, in English, imperative, lowercase, no period. One commit per concern; stage files explicitly, never `git add .`.

Git-flow: work on `<kind>/<code>[-slug]` (`feature/42-login`). Never commit on `main`; every change goes through a pull request whose `gitflow` and `conventional-commit` checks pass.

## What this is

An n8n community node package. Everything it ships must pass n8n's verification for n8n Cloud:

- No runtime `dependencies`. Only `n8n-workflow` as a peer. Node built-ins such as `node:crypto` are fine.
- No `process`, `setTimeout` or other restricted globals; no environment or file access.
- Requests with credentials go through `this.helpers.httpRequestWithAuthentication`.
- English only in the interface, errors and docs.
- Published from GitHub Actions with npm provenance, never from a laptop.

## Layout

```
credentials/                      the OAuth2 and API key credentials
nodes/Stackin/Stackin.node.ts     the node: description and execute loop
nodes/Stackin/operations.ts       one handler per resource and operation
nodes/Stackin/StackinTrigger.node.ts   the webhook trigger and its signature check
nodes/Stackin/transport.ts        the HTTP call, pagination and API error mapping
nodes/Stackin/loadOptions.ts      the dropdowns (companies, clients, items)
nodes/Stackin/descriptions/       the parameters of each resource
tests/                            vitest
```

## Checks before a pull request

```bash
npm run lint
npm test
npm run build
npx @n8n/scan-community-package .
```

## Do not

- Add a field, option or operation the API does not honour today.
- Hardcode secrets, or URLs of other environments.
- Edit `LAST_VERSION` by hand; the release workflow writes it from the tag.

## Public repository

This repository is public.

- Never commit secrets, tokens, internal hostnames or infrastructure details.
- Never reference private repositories or internal planning, and never add staff contact data.
- README and docs speak to users of the product only.
- Write issues, pull requests and commits so they stand alone.
