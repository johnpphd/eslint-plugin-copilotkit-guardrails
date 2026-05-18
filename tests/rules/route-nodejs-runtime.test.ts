import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/route-nodejs-runtime.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

const FLAT_ROUTE = "/proj/app/api/copilotkit/route.ts";
const CATCHALL_ROUTE = "/proj/app/api/copilotkit/[[...route]]/route.ts";
const OTHER_FILE = "/proj/lib/something.ts";

tester.run("route-nodejs-runtime", rule, {
  valid: [
    {
      name: "flat route file with nodejs runtime",
      code: `export const runtime = "nodejs";\nexport async function POST() {}`,
      filename: FLAT_ROUTE,
    },
    {
      name: "catch-all route file with nodejs runtime",
      code: `export const runtime = "nodejs";\nexport const POST = handler;`,
      filename: CATCHALL_ROUTE,
    },
    {
      name: "not a copilotkit route — rule is a no-op",
      code: `export async function GET() {}`,
      filename: OTHER_FILE,
    },
    {
      name: ".tsx extension still matches",
      code: `export const runtime = "nodejs";\nexport async function POST() {}`,
      filename: "/proj/app/api/copilotkit/route.tsx",
    },
  ],
  invalid: [
    {
      name: "flat route file missing runtime — autofixed",
      code: `export async function POST() {}`,
      output: `export const runtime = "nodejs";\n\nexport async function POST() {}`,
      filename: FLAT_ROUTE,
      errors: [{ messageId: "missingRuntimeExport" }],
    },
    {
      name: "catch-all route file missing runtime — autofixed",
      code: `export const POST = handler;`,
      output: `export const runtime = "nodejs";\n\nexport const POST = handler;`,
      filename: CATCHALL_ROUTE,
      errors: [{ messageId: "missingRuntimeExport" }],
    },
    {
      name: "route file with edge runtime — autofixed to nodejs",
      code: `export const runtime = "edge";\nexport async function POST() {}`,
      output: `export const runtime = "nodejs";\nexport async function POST() {}`,
      filename: CATCHALL_ROUTE,
      errors: [{ messageId: "wrongRuntimeValue", data: { value: "edge" } }],
    },
  ],
});
