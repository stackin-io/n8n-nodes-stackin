# n8n-nodes-stackin

## Install

```bash
npm install @stackin-io/n8n-nodes-stackin
```

## Usage

```ts
import { hello } from "@stackin-io/n8n-nodes-stackin";

hello("ana"); // "hello, ana"
```

## Develop

```bash
nvm use
npm ci
npm test
npm run lint
npm run format
npm run build
```

## Layout

```
src/index.ts      # public API
src/hello.ts      # hello() — dummy
tests/            # vitest
.code_quality/    # eslint, prettier, tsconfig
```

## Publish

Releasing does not publish. The platform deploys a release to a scope by dispatching `.github/workflows/publish.yml` on the tag; a scope of criticality `test` publishes under the dist-tag `next`, any other under `latest`. The workflow publishes with provenance through npm trusted publishing — link the repository to the package on npmjs.com once. `platform.toml` declares the target.
