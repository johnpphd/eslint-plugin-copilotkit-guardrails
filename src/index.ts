import type { TSESLint } from "@typescript-eslint/utils";

import copilotkitRuntimeV2Import from "./rules/copilotkit-runtime-v2-import.js";
import builtInAgentImport from "./rules/built-in-agent-import.js";
import defineToolShape from "./rules/define-tool-shape.js";
import noA2uiWithServiceAdapter from "./rules/no-a2ui-with-service-adapter.js";
import routeNodejsRuntime from "./rules/route-nodejs-runtime.js";
import copilotkitRouteCatchall from "./rules/copilotkit-route-catchall.js";
import noCapsStackingInPrompt from "./rules/no-caps-stacking-in-prompt.js";

const rules = {
  "copilotkit-runtime-v2-import": copilotkitRuntimeV2Import,
  "built-in-agent-import": builtInAgentImport,
  "define-tool-shape": defineToolShape,
  "no-a2ui-with-service-adapter": noA2uiWithServiceAdapter,
  "route-nodejs-runtime": routeNodejsRuntime,
  "copilotkit-route-catchall": copilotkitRouteCatchall,
  "no-caps-stacking-in-prompt": noCapsStackingInPrompt,
} satisfies Record<string, TSESLint.RuleModule<string, readonly unknown[]>>;

const plugin = {
  meta: {
    name: "eslint-plugin-copilotkit-guardrails",
    version: "0.2.0",
  },
  rules,
  configs: {} as Record<string, TSESLint.FlatConfig.Config>,
};

// Self-reference for flat config. Assigned after plugin object exists.
plugin.configs.recommended = {
  plugins: { "copilotkit-guardrails": plugin },
  rules: {
    "copilotkit-guardrails/copilotkit-runtime-v2-import": "error",
    "copilotkit-guardrails/built-in-agent-import": "error",
    "copilotkit-guardrails/define-tool-shape": "error",
    "copilotkit-guardrails/no-a2ui-with-service-adapter": "error",
    "copilotkit-guardrails/route-nodejs-runtime": "error",
    "copilotkit-guardrails/copilotkit-route-catchall": "error",
    "copilotkit-guardrails/no-caps-stacking-in-prompt": "warn",
  },
};

export default plugin;
