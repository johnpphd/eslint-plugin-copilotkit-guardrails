import type { TSESLint } from "@typescript-eslint/utils";

export type CopilotKitShape = "a" | "b" | "c" | "d";

export type CopilotKitSettings = {
  shape?: CopilotKitShape;
};

type SettingsHost = { copilotkit?: CopilotKitSettings };

/**
 * Read the configured CopilotKit shape from ESLint shared settings.
 * Defaults to "a" (CopilotKit-native BuiltInAgent runtime).
 *
 * Usage in a rule:
 *
 * ```ts
 * import { getShape } from "../util/settings.js";
 *
 * create(context) {
 *   if (getShape(context) !== "a") return {}; // bail for non-shape-A configs
 *   return { ... };
 * }
 * ```
 */
export function getShape(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>
): CopilotKitShape {
  const settings = context.settings as SettingsHost | undefined;
  return settings?.copilotkit?.shape ?? "a";
}
