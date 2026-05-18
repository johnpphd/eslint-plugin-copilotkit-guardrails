import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../util/createRule.js";

/**
 * `@copilotkit/runtime` ships TWO classes named `CopilotRuntime`:
 *
 *  - Root subpath: legacy v1 class. Constructor params object does NOT
 *    include `a2ui`.
 *  - `/v2` subpath: current class. Accepts `a2ui: { injectA2UITool: true }`
 *    and is the path that wires `BuiltInAgent` + A2UI middleware.
 *
 * Importing `CopilotRuntime` from the root subpath type-checks silently
 * for any code that doesn't touch a v2-only field, then fails at the
 * moment you add `a2ui:`. The recurring (real-incident) fix is to delete
 * the `a2ui` field rather than diagnose the import. This rule prevents
 * that class of incident.
 *
 * Other root-subpath exports (`ExperimentalEmptyAdapter`,
 * `copilotRuntimeNextJSAppRouterEndpoint`, legacy service adapters)
 * are correct and not flagged.
 */
export default createRule<[], "useV2Subpath">({
  name: "copilotkit-runtime-v2-import",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require importing CopilotRuntime from @copilotkit/runtime/v2 rather than the root subpath. The root export is the legacy v1 class without a2ui support.",
    },
    fixable: "code",
    schema: [],
    messages: {
      useV2Subpath:
        'Import `CopilotRuntime` from "@copilotkit/runtime/v2", not "@copilotkit/runtime". The root export is the legacy v1 class without `a2ui` support.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      'ImportDeclaration[source.value="@copilotkit/runtime"]'(
        node: TSESTree.ImportDeclaration
      ) {
        const target = node.specifiers.find(
          (s): s is TSESTree.ImportSpecifier =>
            s.type === AST_NODE_TYPES.ImportSpecifier &&
            s.imported.type === AST_NODE_TYPES.Identifier &&
            s.imported.name === "CopilotRuntime"
        );
        if (!target) return;

        const sourceCode = context.sourceCode;
        const others = node.specifiers.filter((s) => s !== target);
        const hasDefaultOrNamespace = others.some(
          (s) =>
            s.type === AST_NODE_TYPES.ImportDefaultSpecifier ||
            s.type === AST_NODE_TYPES.ImportNamespaceSpecifier
        );
        const innerComments = sourceCode.getCommentsInside(node);

        context.report({
          node: target,
          messageId: "useV2Subpath",
          // Bail on autofix for tricky cases (default/namespace specifiers,
          // inline comments). Report-only is still load-bearing.
          fix:
            hasDefaultOrNamespace || innerComments.length > 0
              ? null
              : (fixer) => {
                  const quote = node.source.raw.startsWith("'") ? "'" : '"';
                  const targetText = sourceCode.getText(target);

                  if (others.length === 0) {
                    return fixer.replaceText(
                      node.source,
                      `${quote}@copilotkit/runtime/v2${quote}`
                    );
                  }

                  const othersText = others
                    .map((s) => sourceCode.getText(s))
                    .join(", ");
                  const newImports =
                    `import { ${targetText} } from ${quote}@copilotkit/runtime/v2${quote};\n` +
                    `import { ${othersText} } from ${quote}@copilotkit/runtime${quote};`;
                  return fixer.replaceText(node, newImports);
                },
        });
      },
    };
  },
});
