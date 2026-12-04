import js from "@eslint/js";
import globals from "globals";
import importX from "eslint-plugin-import-x";
import promise from "eslint-plugin-promise";
import security from "eslint-plugin-security";

export default [
  {
    ignores: ["node_modules/", "dist/", "build/", "coverage/", "*.config.js"],
  },

  js.configs.recommended,

  {
    files: ["src/**/*.js"],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.node,
      },
    },

    plugins: {
      "import-x": importX,
      promise,
      security,
    },

    rules: {
      // JavaScript correctness
      "no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],

      "no-console": "off",
      eqeqeq: ["error", "always"],
      curly: ["error", "all"],
      "no-var": "error",
      "prefer-const": "error",

      // Import validation
      "import-x/no-unresolved": "error",
      "import-x/no-duplicates": "error",

      // Promise handling
      "promise/always-return": "warn",
      "promise/catch-or-return": "error",
      "promise/no-nesting": "warn",

      // Security patterns
      "security/detect-eval-with-expression": "error",
      "security/detect-non-literal-regexp": "warn",
    },
  },
  {
    files: ["scripts/**/*.js"],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.node,
      },
    },
  },
];
