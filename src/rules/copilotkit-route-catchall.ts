import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../util/createRule.js";
import { getShape } from "../util/settings.js";

/**
 * CopilotKit v2's runtime calls nested endpoints under the base URL:
 *
 *   GET  /api/copilotkit/info
 *   POST /api/copilotkit/agent/<name>/run
 *   POST /api/copilotkit/agent/<name>/state
 *
 * A flat `app/api/copilotkit/route.ts` in Next.js App Router only handles
 * `/api/copilotkit` exactly — every nested call 404s silently. The frontend
 * sidebar appears idle, the chat input does nothing, and no error surfaces
 * in the UI.
 *
 * The route MUST be `app/api/copilotkit/[[...route]]/route.ts` (Next.js
 * optional catch-all syntax) in shape A.
 *
 * This rule fires on a flat `app/api/copilotkit/route.ts` file IF that file
 * imports v2 runtime symbols (signaling shape A intent). Files that import
 * only legacy v1 root symbols are not flagged — they may legitimately use
 * the flat path with `copilotRuntimeNextJSAppRouterEndpoint`.
 *
 * Shape-A-only rule.
 */
const FLAT_ROUTE_PATH = /(^|\/)app\/api\/copilotkit\/route\.(ts|tsx|js|jsx)$/;

const V2_IMPORT_PATHS = new Set(["@copilotkit/runtime/v2"]);

const V2_SYMBOLS = new Set([
  "BuiltInAgent",
  "defineTool",
  "createCopilotRuntimeHandler",
]);

export default createRule<[], "useCatchAllRoute">({
  name: "copilotkit-route-catchall",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require the CopilotKit v2 route handler to live at app/api/copilotkit/[[...route]]/route.ts (Next optional catch-all). A flat route.ts 404s silently on the nested endpoints the v2 runtime calls (/info, /agent/<name>/run, etc.).",
    },
    schema: [],
    messages: {
      useCatchAllRoute:
        "CopilotKit v2 calls nested endpoints under the base URL. Move this file to `app/api/copilotkit/[[...route]]/route.ts` (Next optional catch-all). A flat route.ts 404s silently on /info, /agent/<name>/run, and other v2 paths — the sidebar will appear idle.",
    },
  },
  defaultOptions: [],
  create(context) {
    if (getShape(context) !== "a") return {};

    const filename = context.filename.replace(/\\/g, "/");
    if (!FLAT_ROUTE_PATH.test(filename)) return {};

    let v2Detected = false;
    let firstV2Import: TSESTree.ImportDeclaration | null = null;

    return {
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        const source = node.source.value;
        if (typeof source !== "string") return;

        if (V2_IMPORT_PATHS.has(source)) {
          v2Detected = true;
          if (!firstV2Import) firstV2Import = node;
          return;
        }

        // Also count root @copilotkit/runtime imports of v2-only names as v2
        // intent (the user is trying to use v2 symbols but from the wrong
        // subpath — the dual-export trap; built-in-agent-import will catch
        // that separately, but for this rule's purposes, intent is v2).
        if (source === "@copilotkit/runtime") {
          const hasV2Symbol = node.specifiers.some(
            (s) =>
              s.type === AST_NODE_TYPES.ImportSpecifier &&
              s.imported.type === AST_NODE_TYPES.Identifier &&
              V2_SYMBOLS.has(s.imported.name)
          );
          if (hasV2Symbol) {
            v2Detected = true;
            if (!firstV2Import) firstV2Import = node;
          }
        }
      },
      "Program:exit"(program: TSESTree.Program) {
        if (!v2Detected) return;
        context.report({
          node: firstV2Import ?? program,
          messageId: "useCatchAllRoute",
        });
      },
    };
  },
});
