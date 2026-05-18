import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../util/createRule.js";

/**
 * Next.js App Router routes that host CopilotRuntime + BuiltInAgent need
 * `export const runtime = "nodejs"`. The default Vercel edge runtime
 * lacks Node APIs that BuiltInAgent depends on and breaks at request time.
 *
 * Targets any file matching `app/api/copilotkit/route.{ts,tsx,js,jsx}`.
 * If you host the runtime at a different path, configure the `paths`
 * option (post-v0.1).
 */
const ROUTE_PATH = /(^|\/)app\/api\/copilotkit\/route\.(ts|tsx|js|jsx)$/;

function findRuntimeExport(
  program: TSESTree.Program
): { stmt: TSESTree.ExportNamedDeclaration; init: TSESTree.Expression } | null {
  for (const stmt of program.body) {
    if (stmt.type !== AST_NODE_TYPES.ExportNamedDeclaration) continue;
    const decl = stmt.declaration;
    if (decl?.type !== AST_NODE_TYPES.VariableDeclaration) continue;
    for (const d of decl.declarations) {
      if (
        d.id.type === AST_NODE_TYPES.Identifier &&
        d.id.name === "runtime" &&
        d.init
      ) {
        return { stmt, init: d.init };
      }
    }
  }
  return null;
}

export default createRule<[], "missingRuntimeExport" | "wrongRuntimeValue">({
  name: "route-nodejs-runtime",
  meta: {
    type: "problem",
    docs: {
      description:
        'Require `export const runtime = "nodejs"` in app/api/copilotkit/route.* — BuiltInAgent depends on Node APIs absent from the default Vercel edge runtime.',
    },
    fixable: "code",
    schema: [],
    messages: {
      missingRuntimeExport:
        'CopilotKit route module must declare `export const runtime = "nodejs"`. The default Vercel edge runtime breaks BuiltInAgent.',
      wrongRuntimeValue:
        'CopilotKit route module must declare `runtime = "nodejs"`, not `{{value}}`.',
    },
  },
  defaultOptions: [],
  create(context) {
    const filename = context.filename.replace(/\\/g, "/");
    if (!ROUTE_PATH.test(filename)) return {};

    return {
      "Program:exit"(program: TSESTree.Program) {
        const found = findRuntimeExport(program);

        if (!found) {
          context.report({
            node: program,
            messageId: "missingRuntimeExport",
            fix: (fixer) => {
              const first = program.body[0];
              const text = `export const runtime = "nodejs";\n\n`;
              return first
                ? fixer.insertTextBefore(first, text)
                : fixer.insertTextAfterRange([0, 0], text);
            },
          });
          return;
        }

        const { init } = found;
        if (
          init.type === AST_NODE_TYPES.Literal &&
          typeof init.value === "string" &&
          init.value !== "nodejs"
        ) {
          context.report({
            node: init,
            messageId: "wrongRuntimeValue",
            data: { value: init.value },
            fix: (fixer) => fixer.replaceText(init, '"nodejs"'),
          });
        }
      },
    };
  },
});
