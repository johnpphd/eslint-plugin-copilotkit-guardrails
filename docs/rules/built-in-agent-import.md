# `built-in-agent-import`

Require `BuiltInAgent` to be imported from `@copilotkit/runtime/v2`.

**Severity:** `error` (recommended)
**Autofixable:** yes
**Applies to:** all shapes

## Rationale

`BuiltInAgent` lives at the `/v2` subpath of `@copilotkit/runtime`. It is NOT:

- a separate `@copilotkit/agent` package (that name is not published on npm)
- exported from the root subpath of `@copilotkit/runtime`

Both wrong imports either fail at install time (missing package) or type-check confusingly (missing export). This rule pins the correct subpath at lint time so the failure mode is named, not silent.

## Examples

❌ Incorrect:

```ts
import { BuiltInAgent } from "@copilotkit/agent"; // package doesn't exist
import { BuiltInAgent } from "@copilotkit/runtime"; // wrong subpath
```

✅ Correct:

```ts
import { BuiltInAgent } from "@copilotkit/runtime/v2";
```

The autofixer rewrites the import path. For mixed-specifier imports from `@copilotkit/runtime`, the fixer splits `BuiltInAgent` into a separate `/v2` import while leaving valid root-subpath exports in place.
