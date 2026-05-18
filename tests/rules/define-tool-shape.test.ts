import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/define-tool-shape.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

tester.run("define-tool-shape", rule, {
  valid: [
    {
      name: "canonical defineTool with z.object parameters",
      code: `
        const t = defineTool({
          name: "foo",
          description: "...",
          parameters: z.object({ x: z.string() }),
          execute: async () => ({}),
        });
      `,
    },
    {
      name: "parameters as a variable reference (cannot statically validate)",
      code: `
        const schema = z.object({ x: z.string() });
        const t = defineTool({ name: "foo", parameters: schema, execute: async () => ({}) });
      `,
    },
    {
      name: "unrelated call",
      code: `someOther({ inputSchema: {} });`,
    },
  ],
  invalid: [
    {
      name: "inputSchema instead of parameters",
      code: `
        defineTool({
          name: "foo",
          description: "...",
          inputSchema: z.object({ x: z.string() }),
          execute: async () => ({}),
        });
      `,
      errors: [{ messageId: "useParameters" }],
    },
    {
      name: "parameters is a JSON-schema array",
      code: `
        defineTool({
          name: "foo",
          parameters: [{ name: "x", type: "string" }],
          execute: async () => ({}),
        });
      `,
      errors: [{ messageId: "useZodObject" }],
    },
    {
      name: "parameters is a raw object literal",
      code: `
        defineTool({
          name: "foo",
          parameters: { x: "string" },
          execute: async () => ({}),
        });
      `,
      errors: [{ messageId: "useZodObject" }],
    },
  ],
});
