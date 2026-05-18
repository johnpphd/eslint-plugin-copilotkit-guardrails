import {
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from "@typescript-eslint/utils";
import { createRule } from "../util/createRule.js";

/**
 * System prompts that pile on ALWAYS / NEVER / MUST caps-stacking
 * tend to produce brittle agents — the rules are a substitute for
 * structural design, and the model handles edge cases the rules
 * didn't anticipate.
 *
 * Heuristic: 2 or more caps-stacking tokens in a single prompt string
 * is suspicious. Two is enough to be a pattern, not a one-off emphasis.
 *
 * Targets:
 *  - Object literal property `prompt: "..."` (BuiltInAgent constructor)
 *  - Top-level `const SYSTEM_PROMPT = "..."` declarations
 *
 * Warn-level by design — the doctrine reasoning, not the syntactic
 * presence, is what matters. Reviewers see the warning and choose.
 */
const CAPS = /\b(ALWAYS|NEVER|MUST|DO NOT|YOU MUST)\b/g;
const MIN_HITS = 2;

function countCaps(text: string): number {
  return (text.match(CAPS) ?? []).length;
}

function templateText(node: TSESTree.TemplateLiteral): string {
  return node.quasis.map((q) => q.value.cooked ?? "").join("");
}

function checkString(
  context: Readonly<TSESLint.RuleContext<"capsStacking", []>>,
  node: TSESTree.Node,
  text: string
): void {
  const hits = countCaps(text);
  if (hits >= MIN_HITS) {
    context.report({
      node,
      messageId: "capsStacking",
      data: { count: String(hits) },
    });
  }
}

export default createRule<[], "capsStacking">({
  name: "no-caps-stacking-in-prompt",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Warn when a system prompt string contains 2+ caps-stacking tokens (ALWAYS / NEVER / MUST / DO NOT / YOU MUST). Caps-stacking is a yellow flag that the prompt is encoding rules where structural design would be better.",
    },
    schema: [],
    messages: {
      capsStacking:
        "Prompt contains {{count}} caps-stacking tokens (ALWAYS / NEVER / MUST / ...). Reframe as transmitted reasoning rather than rules — today's models handle edge cases better when they understand the why.",
    },
  },
  defaultOptions: [],
  create(context) {
    function visitValue(node: TSESTree.Node | null | undefined): void {
      if (!node) return;
      if (
        node.type === AST_NODE_TYPES.Literal &&
        typeof node.value === "string"
      ) {
        checkString(context, node, node.value);
      } else if (node.type === AST_NODE_TYPES.TemplateLiteral) {
        checkString(context, node, templateText(node));
      }
    }

    return {
      'Property[key.name="prompt"]'(prop: TSESTree.Property) {
        visitValue(prop.value);
      },
      "VariableDeclarator[id.name=/SYSTEM_PROMPT/]"(
        node: TSESTree.VariableDeclarator
      ) {
        visitValue(node.init);
      },
    };
  },
});
