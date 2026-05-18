import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/copilotkit-runtime-v2-import.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

tester.run("copilotkit-runtime-v2-import", rule, {
  valid: [
    {
      name: "CopilotRuntime imported from /v2",
      code: `import { CopilotRuntime } from "@copilotkit/runtime/v2";`,
    },
    {
      name: "other root exports are fine",
      code: `import { ExperimentalEmptyAdapter, copilotRuntimeNextJSAppRouterEndpoint } from "@copilotkit/runtime";`,
    },
    {
      name: "different package entirely",
      code: `import { CopilotRuntime } from "some-other-pkg";`,
    },
  ],
  invalid: [
    {
      name: "CopilotRuntime from root subpath is flagged + autofixed",
      code: `import { CopilotRuntime } from "@copilotkit/runtime";`,
      output: `import { CopilotRuntime } from "@copilotkit/runtime/v2";`,
      errors: [{ messageId: "useV2Subpath" }],
    },
    {
      name: "split mixed-specifier import",
      code: `import { CopilotRuntime, ExperimentalEmptyAdapter } from "@copilotkit/runtime";`,
      output: `import { CopilotRuntime } from "@copilotkit/runtime/v2";\nimport { ExperimentalEmptyAdapter } from "@copilotkit/runtime";`,
      errors: [{ messageId: "useV2Subpath" }],
    },
    {
      name: "single-quote preservation",
      code: `import { CopilotRuntime } from '@copilotkit/runtime';`,
      output: `import { CopilotRuntime } from '@copilotkit/runtime/v2';`,
      errors: [{ messageId: "useV2Subpath" }],
    },
  ],
});
