import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/copilotkit-route-catchall.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

const FLAT_ROUTE = "/proj/app/api/copilotkit/route.ts";
const CATCHALL_ROUTE = "/proj/app/api/copilotkit/[[...route]]/route.ts";
const OTHER_FILE = "/proj/lib/something.ts";

tester.run("copilotkit-route-catchall", rule, {
  valid: [
    {
      name: "catch-all route file with v2 imports is fine",
      code: `
        import { CopilotRuntime, BuiltInAgent, createCopilotRuntimeHandler } from "@copilotkit/runtime/v2";
        export const POST = handler;
        export const GET = handler;
      `,
      filename: CATCHALL_ROUTE,
    },
    {
      name: "flat route file with only v1 root imports — legacy path, not flagged",
      code: `
        import { CopilotRuntime, copilotRuntimeNextJSAppRouterEndpoint } from "@copilotkit/runtime";
        export const POST = handler;
      `,
      filename: FLAT_ROUTE,
    },
    {
      name: "not a copilotkit route — rule is no-op",
      code: `
        import { BuiltInAgent } from "@copilotkit/runtime/v2";
        export const POST = handler;
      `,
      filename: OTHER_FILE,
    },
    {
      name: "shape B: rule bails even when conditions would match",
      code: `
        import { BuiltInAgent } from "@copilotkit/runtime/v2";
        export const POST = handler;
      `,
      filename: FLAT_ROUTE,
      settings: { copilotkit: { shape: "b" } },
    },
  ],
  invalid: [
    {
      name: "flat route file importing v2 BuiltInAgent",
      code: `
        import { CopilotRuntime, BuiltInAgent, createCopilotRuntimeHandler } from "@copilotkit/runtime/v2";
        export const POST = handler;
      `,
      filename: FLAT_ROUTE,
      errors: [{ messageId: "useCatchAllRoute" }],
    },
    {
      name: "flat route file importing v2 symbols from root (dual-export trap)",
      code: `
        import { CopilotRuntime, BuiltInAgent } from "@copilotkit/runtime";
        export const POST = handler;
      `,
      filename: FLAT_ROUTE,
      errors: [{ messageId: "useCatchAllRoute" }],
    },
    {
      name: "default shape A inferred when settings absent",
      code: `
        import { createCopilotRuntimeHandler } from "@copilotkit/runtime/v2";
        export const POST = handler;
      `,
      filename: FLAT_ROUTE,
      errors: [{ messageId: "useCatchAllRoute" }],
    },
  ],
});
