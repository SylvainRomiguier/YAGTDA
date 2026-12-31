import tseslint from 'typescript-eslint';
import vue from 'eslint-plugin-vue';
import vueParser from 'vue-eslint-parser';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'] },
  ...tseslint.configs.recommended,
  // Vue rules only apply to the web app and SFCs — not api .ts files
  ...vue.configs['flat/recommended'].map((c) => ({
    ...c,
    files: ['**/*.vue', 'apps/web/**/*.ts'],
  })),
  {
    files: ['**/*.vue', 'apps/web/**/*.ts'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.vue'] },
    },
    rules: {
      'vue/multi-word-component-names': 'off',
    },
  },
);
