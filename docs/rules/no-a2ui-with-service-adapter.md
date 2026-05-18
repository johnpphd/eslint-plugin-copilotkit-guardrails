# `no-a2ui-with-service-adapter`

Reject `new CopilotRuntime({ serviceAdapter, a2ui })` — A2UI middleware does not inject through service adapters.

**Severity:** `error` (recommended)
**Autofixable:** no (architectural choice)
**Applies to:** shape A only (skipped when `settings.copilotkit.shape !== "a"`)

## Rationale

A2UI's `injectA2UITool` middleware looks up agents in the `agents: {}` map on `CopilotRuntime` and injects a `render_a2ui` tool into each one. Service adapters (`AnthropicAdapter`, `OpenAIAdapter`, etc.) have no middleware slot — they are the legacy v1 LLM-adapter path, predating the agent-and-middleware model.

When you combine `serviceAdapter: new AnthropicAdapter()` with `a2ui: { injectA2UITool: true }`, A2UI silently does nothing: the catalog registers on the frontend but the agent never sees `render_a2ui` in its tool list. The failure mode is invisible until manual smoke testing reveals that A2UI components never render.

## Examples

❌ Incorrect:

```ts
const runtime = new CopilotRuntime({
  serviceAdapter: new AnthropicAdapter({ anthropic }),
  actions: [...],
  a2ui: { injectA2UITool: true }, // silently does nothing
});
```

✅ Correct (shape A):

```ts
import { BuiltInAgent } from "@copilotkit/runtime/v2";
import { ExperimentalEmptyAdapter } from "@copilotkit/runtime";

const agent = new BuiltInAgent({
  model: "anthropic/claude-opus-4-7",
  prompt: SYSTEM_PROMPT,
  tools: [
    /* defineTool calls */
  ],
});

const runtime = new CopilotRuntime({
  agents: { default: agent },
  a2ui: { injectA2UITool: true },
});
// pair with new ExperimentalEmptyAdapter() in the endpoint wiring
```

## When not to use

If you are using A2UI through a CoAgent (shape B/C/D), the `agents: {}` map is populated with a different agent type, and this rule is irrelevant — set `settings.copilotkit.shape` to `"b"`/`"c"`/`"d"` to skip this rule.

If you are using a service adapter for legitimate v1-style chat (no A2UI), remove the `a2ui` field rather than disabling the rule.
