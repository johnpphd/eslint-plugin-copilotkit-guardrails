import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import rule from "../../src/rules/route-nodejs-runtime.js";

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  },
});

const ROUTE_FILE = "/proj/app/api/copilotkit/route.ts";
const OTHER_FILE = "/proj/lib/something.ts";

tester.run("route-nodejs-runtime", rule, {
  valid: [
    {
      name: "route file with nodejs runtime declared",
      code: `export const runtime = "nodejs";\nexport async function POST() {}`,
      filename: ROUTE_FILE,
    },
    {
      name: "not a copilotkit route — rule is a no-op",
      code: `export async function GET() {}`,
      filename: OTHER_FILE,
    },
    {
      name: "different file extension still matches if .tsx",
      code: `export const runtime = "nodejs";\nexport async function POST() {}`,
      filename: "/proj/app/api/copilotkit/route.tsx",
    },
  ],
  invalid: [
    {
      name: "route file missing runtime export — autofixed",
      code: `export async function POST() {}`,
      output: `export const runtime = "nodejs";\n\nexport async function POST() {}`,
      filename: ROUTE_FILE,
      errors: [{ messageId: "missingRuntimeExport" }],
    },
    {
      name: "route file with edge runtime — autofixed to nodejs",
      code: `export const runtime = "edge";\nexport async function POST() {}`,
      output: `export const runtime = "nodejs";\nexport async function POST() {}`,
      filename: ROUTE_FILE,
      errors: [{ messageId: "wrongRuntimeValue", data: { value: "edge" } }],
    },
  ],
});
