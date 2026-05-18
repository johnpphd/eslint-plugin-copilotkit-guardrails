# `copilotkit-runtime-v2-import`

Require `CopilotRuntime` to be imported from `@copilotkit/runtime/v2`, not the root subpath.

**Severity:** `error` (recommended)
**Autofixable:** yes
**Applies to:** all shapes

## Rationale

`@copilotkit/runtime` ships two classes named `CopilotRuntime`:

- **Root subpath** — legacy v1 class. Constructor params do NOT include `a2ui`.
- **`/v2` subpath** — current class. Accepts `a2ui: { injectA2UITool: true }` and is the path that wires `BuiltInAgent` + A2UI middleware.

Importing from the wrong subpath type-checks silently for any code that doesn't touch a v2-only field. The trap surfaces only when you add `a2ui:` — TypeScript reports `"a2ui" does not exist on type ...` and the natural-feeling fix is to delete the line, which ships an agent with A2UI silently disabled.

This rule prevents that class of incident at lint time.

## Examples

❌ Incorrect:

```ts
import { CopilotRuntime } from "@copilotkit/runtime";

const runtime = new CopilotRuntime({
  agents: { default: agent },
  a2ui: { injectA2UITool: true }, // typecheck failure here
});
```

✅ Correct:

```ts
import { CopilotRuntime } from "@copilotkit/runtime/v2";

const runtime = new CopilotRuntime({
  agents: { default: agent },
  a2ui: { injectA2UITool: true },
});
```

Other root-subpath exports (`ExperimentalEmptyAdapter`, `copilotRuntimeNextJSAppRouterEndpoint`, legacy service adapters) are correct from the root and not flagged. The autofixer splits mixed imports:

```ts
// Before:
import { CopilotRuntime, ExperimentalEmptyAdapter } from "@copilotkit/runtime";

// After fix:
import { CopilotRuntime } from "@copilotkit/runtime/v2";
import { ExperimentalEmptyAdapter } from "@copilotkit/runtime";
```

## When not to use

If you are intentionally on the legacy v1 runtime and never use `a2ui`, you can disable this rule. There is no good reason to do so in new code.

## Autofix safety

The fixer bails (report-only) when the import contains a default specifier, namespace specifier, or inline comments — splitting those cleanly is error-prone. Hand-edit those cases.
