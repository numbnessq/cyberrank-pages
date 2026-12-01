import js from "@eslint/js";
import ts from "typescript-eslint";
export default [
  { ignores: ["dist/**", "test-results/**", ".playwright-cli/**"] },
  js.configs.recommended,
  ...ts.configs.recommended,
];
