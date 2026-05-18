import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../util/createRule.js";

/**
 * `BuiltInAgent` lives at `@copilotkit/runtime/v2`. It is NOT a separate
 * `@copilotkit/agent` package (that name does not exist on npm), and it
 * is not at the root subpath of `@copilotkit/runtime` either.
 *
 * Both wrong imports type-check or fail confusingly. This rule pins the
 * correct subpath.
 */
const BAD_SOURCES = new Set(["@copilotkit/agent", "@copilotkit/runtime"]);

export default createRule<[], "wrongSubpath">({
  name: "built-in-agent-import",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require importing BuiltInAgent from @copilotkit/runtime/v2. The @copilotkit/agent package does not exist; the root subpath of @copilotkit/runtime does not export BuiltInAgent.",
    },
    fixable: "code",
    schema: [],
    messages: {
      wrongSubpath:
        'Import `BuiltInAgent` from "@copilotkit/runtime/v2", not "{{source}}". @copilotkit/agent is not a published package; the root subpath of @copilotkit/runtime does not export BuiltInAgent.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        if (!BAD_SOURCES.has(node.source.value as string)) return;

        const target = node.specifiers.find(
          (s): s is TSESTree.ImportSpecifier =>
            s.type === AST_NODE_TYPES.ImportSpecifier &&
            s.imported.type === AST_NODE_TYPES.Identifier &&
            s.imported.name === "BuiltInAgent"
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
          messageId: "wrongSubpath",
          data: { source: node.source.value },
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

                  // Keep other specifiers in original source if it was a real
                  // subpath, otherwise drop them (they're broken anyway).
                  const keepOthers =
                    node.source.value === "@copilotkit/runtime";
                  const othersText = others
                    .map((s) => sourceCode.getText(s))
                    .join(", ");

                  if (keepOthers) {
                    return fixer.replaceText(
                      node,
                      `import { ${targetText} } from ${quote}@copilotkit/runtime/v2${quote};\n` +
                        `import { ${othersText} } from ${quote}@copilotkit/runtime${quote};`
                    );
                  }
                  return fixer.replaceText(
                    node,
                    `import { ${targetText} } from ${quote}@copilotkit/runtime/v2${quote};`
                  );
                },
        });
      },
    };
  },
});
