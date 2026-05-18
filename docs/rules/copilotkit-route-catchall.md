# `copilotkit-route-catchall`

Require the CopilotKit v2 route handler to live at `app/api/copilotkit/[[...route]]/route.ts` (Next.js optional catch-all syntax).

**Severity:** `error` (recommended)
**Autofixable:** no (file move)
**Applies to:** shape A only (skipped when `settings.copilotkit.shape !== "a"`)

## Rationale

CopilotKit v2's runtime serves nested endpoints under the base URL:

```
GET  /api/copilotkit/info
POST /api/copilotkit/agent/<name>/run
POST /api/copilotkit/agent/<name>/state
```

A flat `app/api/copilotkit/route.ts` in Next.js App Router only handles `/api/copilotkit` exactly. Every nested call 404s silently. From the user's perspective, the sidebar appears idle, the chat input does nothing, and no error surfaces in the UI. The browser console shows 404s but nothing in the React tree reflects them.

This was a real incident in a Chainalysis scaffold: the doctrine prescribed a flat `route.ts`, the agent was correctly wired, and the user typed "Hi" in the sidebar and got nothing. Diagnosis required reading the browser console and noticing the nested 404s.

The fix is to use Next.js optional catch-all routing:

```
app/api/copilotkit/[[...route]]/route.ts
```

This file catches both `/api/copilotkit` (no segments) and any nested path under it. `createCopilotRuntimeHandler({ basePath: "/api/copilotkit" })` knows how to route based on the full URL.

## Detection logic

The rule fires when ALL of these are true:

1. The file path matches `app/api/copilotkit/route.{ts,tsx,js,jsx}` exactly (flat, no catch-all).
2. The file imports at least one symbol from `@copilotkit/runtime/v2` (shape A intent), OR imports `BuiltInAgent` / `defineTool` / `createCopilotRuntimeHandler` from the root `@copilotkit/runtime` (dual-export trap; user is trying to use v2 from the wrong subpath).
3. `settings.copilotkit.shape` is `"a"` (default).

A flat route file using only v1 root imports (`copilotRuntimeNextJSAppRouterEndpoint` with `AnthropicAdapter`) is the legacy path and NOT flagged — that combination still works for v1 service-adapter scaffolds.

## Examples

❌ Incorrect (flat path + v2 imports):

```ts
// app/api/copilotkit/route.ts
import {
  CopilotRuntime,
  BuiltInAgent,
  createCopilotRuntimeHandler,
} from "@copilotkit/runtime/v2";

export const POST = handler; // 404s on /info, /agent/<name>/run, etc.
```

✅ Correct (catch-all path + v2 imports):

```ts
// app/api/copilotkit/[[...route]]/route.ts
import {
  CopilotRuntime,
  BuiltInAgent,
  createCopilotRuntimeHandler,
} from "@copilotkit/runtime/v2";

const handleRequest = createCopilotRuntimeHandler({
  runtime,
  basePath: "/api/copilotkit",
});

export const POST = handleRequest;
export const GET = handleRequest;
```

## Fix

This rule is not autofixable because it requires moving the file. The fix:

1. Create the directory: `mkdir -p app/api/copilotkit/'[[...route]]'`
2. Move the file: `mv app/api/copilotkit/route.ts app/api/copilotkit/'[[...route]]'/route.ts`
3. Make sure both `POST` and `GET` are exported from the moved file
4. If you have Next-generated artifacts: `rm -rf .next` and rerun typecheck

## When not to use

If you have a legitimate reason to host the v2 runtime at a base path other than `/api/copilotkit` (e.g., `/api/agent-bridge/[[...route]]/route.ts`), this rule's path matcher won't catch it. Configurable `paths` option is planned for v0.2+.

For shape B/C/D (CoAgent), the rule bails — those runtimes use different routing patterns through `remoteEndpoints` or framework adapters.
