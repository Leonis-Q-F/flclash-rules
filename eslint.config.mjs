const COMMON_RULES = {
  "no-undef": "error",
  "no-var": "error",
  "prefer-const": "error",
  eqeqeq: ["error", "always"],
  curly: ["error", "all"],
  "max-depth": ["error", 3],
  complexity: ["error", 12],
  "no-shadow": "error",
};

export default [
  {
    ignores: ["node_modules/**"],
  },
  {
    files: ["Leonis.Q.F.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
    },
    rules: {
      ...COMMON_RULES,
      "no-unused-vars": ["error", { varsIgnorePattern: "^main$" }],
    },
  },
  {
    files: ["tests/**/*.mjs", "eslint.config.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        AbortSignal: "readonly",
        TextDecoder: "readonly",
        console: "readonly",
        fetch: "readonly",
        process: "readonly",
      },
    },
    rules: {
      ...COMMON_RULES,
      "no-unused-vars": "error",
      "no-duplicate-imports": "error",
    },
  },
];
