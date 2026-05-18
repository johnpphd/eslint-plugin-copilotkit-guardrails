import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../util/createRule.js";
import { getShape } from "../util/settings.js";

/**
 * A2UI middleware (`a2ui: { injectA2UITool: true }` on `CopilotRuntime`)
 * injects the `render_a2ui` tool into agents listed under `agents: {}`.
 * Service adapters (`AnthropicAdapter`, `OpenAIAdapter`, etc.) have no
 * middleware slot for A2UI injection. Combining them silently fails:
 * A2UI does nothing, the agent never composes layouts, and the failure
 * mode is invisible until manual smoke testing.
 *
 * Shape-A-only rule. For shape B/C/D, A2UI flows through the CoAgent
 * runtime and this combination is not relevant.
 */
const ADAPTER_NAMES = new Set([
  "AnthropicAdapter",
  "OpenAIAdapter",
  "GoogleGenerativeAIAdapter",
  "GroqAdapter",
  "LangChainAdapter",
  "CopilotServiceAdapter",
]);

export default createRule<[], "a2uiNotInjectedThroughAdapter">({
  name: "no-a2ui-with-service-adapter",
  meta: {
    type: "problem",
    docs: {
      description:
        "Reject `new CopilotRuntime({ serviceAdapter, a2ui })` — A2UI middleware does not inject through service adapters; it only injects through `agents: {}`.",
    },
    schema: [],
    messages: {
      a2uiNotInjectedThroughAdapter:
        "`a2ui` middleware does not inject through service adapters. Use `agents: { default: new BuiltInAgent(...) }` and `ExperimentalEmptyAdapter` as the serviceAdapter placeholder.",
    },
  },
  defaultOptions: [],
  create(context) {
    if (getShape(context) !== "a") return {};

    return {
      'NewExpression[callee.name="CopilotRuntime"]'(
        node: TSESTree.NewExpression
      ) {
        const opts = node.arguments[0];
        if (opts?.type !== AST_NODE_TYPES.ObjectExpression) return;

        let serviceAdapterProp: TSESTree.Property | undefined;
        let a2uiProp: TSESTree.Property | undefined;

        for (const prop of opts.properties) {
          if (prop.type !== AST_NODE_TYPES.Property) continue;
          if (prop.key.type !== AST_NODE_TYPES.Identifier) continue;
          if (prop.key.name === "serviceAdapter") serviceAdapterProp = prop;
          if (prop.key.name === "a2ui") a2uiProp = prop;
        }

        if (!serviceAdapterProp || !a2uiProp) return;

        const v = serviceAdapterProp.value;
        const isKnownAdapter =
          v.type === AST_NODE_TYPES.NewExpression &&
          v.callee.type === AST_NODE_TYPES.Identifier &&
          ADAPTER_NAMES.has(v.callee.name);

        if (!isKnownAdapter) return;

        context.report({
          node: a2uiProp,
          messageId: "a2uiNotInjectedThroughAdapter",
        });
      },
    };
  },
});
