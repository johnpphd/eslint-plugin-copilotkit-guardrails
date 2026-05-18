# `no-caps-stacking-in-prompt`

Warn when a system prompt contains 2+ caps-stacking tokens (ALWAYS / NEVER / MUST / DO NOT / YOU MUST).

**Severity:** `warn` (recommended)
**Autofixable:** no (semantic review needed)
**Applies to:** all shapes

## Rationale

Today's models have good theory of mind: when you transmit reasoning, they handle edge cases the rules didn't anticipate. When you pile on `ALWAYS` / `NEVER` rules in caps, you are encoding rules where structural design would be better — and the model handles them brittlely. The pattern shows up most when a prompt is being asked to substitute for a missing capability gate, retry policy, or routing layer.

A single caps token in a prompt is often legitimate emphasis. Two or more is a yellow flag worth a reviewer's eye.

This rule warns rather than errors because the call is semantic, not syntactic — a `warn` shows up in CI logs without blocking a build, and the reviewer decides whether to reframe.

## Examples

❌ Flagged:

```ts
const agent = new BuiltInAgent({
  prompt: "ALWAYS verify the contract. NEVER trust market cap claims.",
});

const SYSTEM_PROMPT = `
  MUST corroborate against on-chain reads.
  MUST emit submit_verdict to terminate.
  NEVER skip the proxy check.
`;
```

✅ Not flagged:

```ts
const agent = new BuiltInAgent({
  prompt: `
    You are an adversarial protocol risk analyst. Corroborate claims against
    on-chain data before weighting them; protocols often misrepresent reality
    and the user is relying on you to catch that. You MUST verify the contract
    before submitting a verdict — there is no fallback if you skip this.
  `,
});
```

(A single `MUST` is fine when it pins one load-bearing constraint; the surrounding paragraph carries the reasoning.)

## Tuning

The rule keys off the regex `/\b(ALWAYS|NEVER|MUST|DO NOT|YOU MUST)\b/g` and flags strings with ≥2 matches. The token list and threshold are not currently configurable; if you have a domain (e.g., regulator-facing) where formal `MUST` language is required throughout, disable the rule for those files.

## When not to use

Disable for prompts intentionally written in formal compliance language (e.g., regulator-facing agents where `MUST` / `MUST NOT` is the required register). The rule is heuristic; it does not understand context.
