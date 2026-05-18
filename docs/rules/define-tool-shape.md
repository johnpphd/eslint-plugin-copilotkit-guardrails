# `define-tool-shape`

Enforce the canonical `defineTool({ name, description, parameters: z.object({...}), execute })` shape.

**Severity:** `error` (recommended)
**Autofixable:** no
**Applies to:** all shapes

## Rationale

CopilotKit's `defineTool` and Vercel AI SDK's `tool()` are similar in spirit but use different option names:

- **CopilotKit `defineTool`**: `parameters: z.object({...})`
- **Vercel AI SDK `tool`**: `inputSchema: z.object({...})`

Crossing them ships a runtime agent whose tools register with empty parameters — the LLM cannot call them coherently and the failure looks like "the model just doesn't use my tools."

This rule rejects `inputSchema` on `defineTool` calls, and flags raw JSON-schema-shaped values (arrays, plain object literals) where a Zod schema is required.

## Examples

❌ Incorrect:

```ts
defineTool({
  name: "fetch_data",
  description: "...",
  inputSchema: z.object({ id: z.string() }), // wrong key — Vercel AI SDK shape
  execute: async ({ id }) => ({
    /* ... */
  }),
});

defineTool({
  name: "fetch_data",
  parameters: [{ name: "id", type: "string" }], // wrong value — JSON-schema array
  execute: async () => ({}),
});

defineTool({
  name: "fetch_data",
  parameters: { id: "string" }, // wrong value — raw object literal
  execute: async () => ({}),
});
```

✅ Correct:

```ts
defineTool({
  name: "fetch_data",
  description: "...",
  parameters: z.object({ id: z.string() }),
  execute: async ({ id }) => ({
    /* ... */
  }),
});
```

## Limitations (v0.1)

- The rule checks for `z.object(...)` literally. Aliased imports (`import { z as zod }`) bypass the check. Use scope analysis for v0.2.
- If `parameters` is a variable reference (e.g., `parameters: schema`), the rule does not validate it. Type-aware checking can be added later.

## When not to use

Disable if your codebase intentionally uses a custom `defineTool` helper that takes a different shape. The rule is keyed off the literal name `defineTool`.
