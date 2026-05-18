import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/no-caps-stacking-in-prompt.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

tester.run("no-caps-stacking-in-prompt", rule, {
  valid: [
    {
      name: "prompt with reasoning, no caps-stacking",
      code: `
        const agent = new BuiltInAgent({
          prompt: "You are an adversarial protocol risk analyst. Corroborate claims against on-chain data before weighting.",
        });
      `,
    },
    {
      name: "single caps token is fine (emphasis, not stacking)",
      code: `
        const agent = new BuiltInAgent({
          prompt: "You MUST verify contracts before submitting verdicts.",
        });
      `,
    },
    {
      name: "SYSTEM_PROMPT with reasoning",
      code: `const SYSTEM_PROMPT = "You are an analyst. Be skeptical because protocols often misrepresent reality.";`,
    },
  ],
  invalid: [
    {
      name: "prompt with two caps tokens",
      code: `
        const agent = new BuiltInAgent({
          prompt: "ALWAYS verify the contract. NEVER trust market cap claims.",
        });
      `,
      errors: [{ messageId: "capsStacking" }],
    },
    {
      name: "SYSTEM_PROMPT const with caps-stacking",
      code: `const SYSTEM_PROMPT = "MUST do X. MUST do Y. NEVER skip step Z.";`,
      errors: [{ messageId: "capsStacking" }],
    },
    {
      name: "template literal with caps-stacking",
      code: `
        const agent = new BuiltInAgent({
          prompt: \`ALWAYS check the proxy slot. NEVER assume direct implementation.\`,
        });
      `,
      errors: [{ messageId: "capsStacking" }],
    },
  ],
});
