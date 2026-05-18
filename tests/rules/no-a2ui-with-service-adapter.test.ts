import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/no-a2ui-with-service-adapter.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

tester.run("no-a2ui-with-service-adapter", rule, {
  valid: [
    {
      name: "agents map + a2ui (correct shape A wiring)",
      code: `new CopilotRuntime({ agents: { default: agent }, a2ui: { injectA2UITool: true } });`,
      settings: { copilotkit: { shape: "a" } },
    },
    {
      name: "service adapter without a2ui (legacy v1 path, still OK)",
      code: `new CopilotRuntime({ serviceAdapter: new AnthropicAdapter() });`,
      settings: { copilotkit: { shape: "a" } },
    },
    {
      name: "shape B: rule bails even with the bad combo",
      code: `new CopilotRuntime({ serviceAdapter: new AnthropicAdapter(), a2ui: { injectA2UITool: true } });`,
      settings: { copilotkit: { shape: "b" } },
    },
    {
      name: "unknown adapter shape: be conservative, don't flag",
      code: `new CopilotRuntime({ serviceAdapter: customAdapter, a2ui: {} });`,
      settings: { copilotkit: { shape: "a" } },
    },
    {
      name: "default shape (a) inferred when settings absent",
      code: `new CopilotRuntime({ agents: { default: agent }, a2ui: { injectA2UITool: true } });`,
    },
  ],
  invalid: [
    {
      name: "AnthropicAdapter + a2ui (the load-bearing failure mode)",
      code: `new CopilotRuntime({ serviceAdapter: new AnthropicAdapter(), a2ui: { injectA2UITool: true } });`,
      settings: { copilotkit: { shape: "a" } },
      errors: [{ messageId: "a2uiNotInjectedThroughAdapter" }],
    },
    {
      name: "OpenAIAdapter + a2ui",
      code: `new CopilotRuntime({ serviceAdapter: new OpenAIAdapter(), a2ui: { injectA2UITool: true } });`,
      errors: [{ messageId: "a2uiNotInjectedThroughAdapter" }],
    },
  ],
});
