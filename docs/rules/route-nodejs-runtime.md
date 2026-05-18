# `route-nodejs-runtime`

Require `export const runtime = "nodejs"` in `app/api/copilotkit/route.{ts,tsx,js,jsx}`.

**Severity:** `error` (recommended)
**Autofixable:** yes
**Applies to:** all shapes

## Rationale

`BuiltInAgent` (and CopilotKit's runtime more broadly) depends on Node APIs that are not available in the default Vercel edge runtime. Routes deployed to edge fail at request time with cryptic errors that look like missing globals or undefined imports.

Next.js App Router routes opt out of the default by exporting `runtime = "nodejs"`. This rule enforces that export on the specific path where `CopilotRuntime` is mounted.

## Examples

❌ Incorrect:

```ts
// app/api/copilotkit/route.ts
import { CopilotRuntime } from "@copilotkit/runtime/v2";

export async function POST(req: Request) {
  /* ... */
}
// missing: export const runtime = "nodejs"
```

```ts
// app/api/copilotkit/route.ts
export const runtime = "edge"; // breaks BuiltInAgent
export async function POST() {}
```

✅ Correct:

```ts
// app/api/copilotkit/route.ts
export const runtime = "nodejs";

export async function POST(req: Request) {
  /* ... */
}
```

The autofixer inserts the missing declaration or rewrites `"edge"` to `"nodejs"`.

## File-path scope (v0.1)

The rule fires only on files matching the regex `(^|\/)app\/api\/copilotkit\/route\.(ts|tsx|js|jsx)$`. If you host the runtime at a different path (e.g., `app/api/agent/route.ts`), this rule is currently a no-op for that file. Configurable `paths` option is planned for v0.2.

## When not to use

If you have a custom edge-compatible CopilotKit runtime build, you can disable this rule. There is no such build in standard CopilotKit 1.57.x.
