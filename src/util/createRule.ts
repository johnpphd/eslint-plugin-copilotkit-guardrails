import { ESLintUtils } from "@typescript-eslint/utils";

/**
 * Rule factory. Generates documentation URLs pointing at this plugin's
 * docs directory on GitHub.
 */
export const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://github.com/johnpphd/eslint-plugin-copilotkit-guardrails/blob/main/docs/rules/${name}.md`
);
