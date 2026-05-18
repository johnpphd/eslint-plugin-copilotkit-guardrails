import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/built-in-agent-import.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

tester.run("built-in-agent-import", rule, {
  valid: [
    {
      name: "BuiltInAgent from /v2",
      code: `import { BuiltInAgent } from "@copilotkit/runtime/v2";`,
    },
    {
      name: "only other names from @copilotkit/agent (still bad package but no BuiltInAgent)",
      code: `import { Something } from "@copilotkit/agent";`,
    },
  ],
  invalid: [
    {
      name: "BuiltInAgent from non-existent @copilotkit/agent",
      code: `import { BuiltInAgent } from "@copilotkit/agent";`,
      output: `import { BuiltInAgent } from "@copilotkit/runtime/v2";`,
      errors: [{ messageId: "wrongSubpath" }],
    },
    {
      name: "BuiltInAgent from root @copilotkit/runtime",
      code: `import { BuiltInAgent } from "@copilotkit/runtime";`,
      output: `import { BuiltInAgent } from "@copilotkit/runtime/v2";`,
      errors: [{ messageId: "wrongSubpath" }],
    },
    {
      name: "BuiltInAgent mixed with other root specifiers",
      code: `import { BuiltInAgent, ExperimentalEmptyAdapter } from "@copilotkit/runtime";`,
      output: `import { BuiltInAgent } from "@copilotkit/runtime/v2";\nimport { ExperimentalEmptyAdapter } from "@copilotkit/runtime";`,
      errors: [{ messageId: "wrongSubpath" }],
    },
  ],
});
