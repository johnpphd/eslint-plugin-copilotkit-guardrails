import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../util/createRule.js";

/**
 * `defineTool` from `@copilotkit/runtime/v2` uses `parameters: z.object(...)`,
 * not `inputSchema: ...` (that's Vercel AI SDK's `tool()` helper shape).
 * Mixing the two ships a runtime agent whose tools have malformed schemas.
 *
 * Also flag raw JSON-schema-shaped values (arrays, plain object literals)
 * passed as `parameters` — `defineTool` expects a Zod schema, not a JSON
 * Schema or an object array.
 */
function isZodObjectCall(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    node.callee.object.type === AST_NODE_TYPES.Identifier &&
    node.callee.object.name === "z" &&
    node.callee.property.type === AST_NODE_TYPES.Identifier &&
    node.callee.property.name === "object"
  );
}

export default createRule<[], "useParameters" | "useZodObject">({
  name: "define-tool-shape",
  meta: {
    type: "problem",
    docs: {
      description:
        "Enforce the defineTool({ name, description, parameters: z.object({...}), execute }) shape. Reject Vercel AI SDK's inputSchema and JSON-schema-array parameter shapes.",
    },
    schema: [],
    messages: {
      useParameters:
        "`defineTool` expects `parameters`, not `inputSchema`. (Vercel AI SDK's `tool()` uses `inputSchema`; CopilotKit's `defineTool` uses `parameters`.)",
      useZodObject:
        "`defineTool` parameters must be a `z.object({...})` call, not a raw array or object literal.",
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      'CallExpression[callee.name="defineTool"]'(
        node: TSESTree.CallExpression
      ) {
        const arg = node.arguments[0];
        if (arg?.type !== AST_NODE_TYPES.ObjectExpression) return;

        for (const prop of arg.properties) {
          if (prop.type !== AST_NODE_TYPES.Property) continue;
          if (prop.key.type !== AST_NODE_TYPES.Identifier) continue;

          if (prop.key.name === "inputSchema") {
            context.report({
              node: prop.key,
              messageId: "useParameters",
            });
            continue;
          }

          if (prop.key.name === "parameters") {
            const v = prop.value;
            // Raw JSON-schema array or object literal — flag.
            if (
              v.type === AST_NODE_TYPES.ArrayExpression ||
              v.type === AST_NODE_TYPES.ObjectExpression
            ) {
              context.report({ node: v, messageId: "useZodObject" });
              continue;
            }
            // Anything else assumed valid (variable reference, z.object call,
            // function return, etc.). Strict z.object check is opt-in:
            if (
              v.type === AST_NODE_TYPES.CallExpression &&
              !isZodObjectCall(v)
            ) {
              // A call that isn't z.object(): probably a helper. Don't flag —
              // false positive risk too high for v0.1.
            }
          }
        }
      },
    };
  },
});
