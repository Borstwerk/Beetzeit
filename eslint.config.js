import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/** Verbietet einer Schicht, aus anderen Schichten zu importieren. */
const forbidImports = (files, patterns, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }] },
});

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-nested-ternary': 'error',
    },
  },
  {
    files: ['src/**/*.ts'],
    // Was länger ist, macht meistens mehr als eine Sache.
    rules: { 'max-lines-per-function': ['error', { max: 60 }] },
  },
  { files: ['**/*.js'], ...tseslint.configs.disableTypeChecked },
  {
    files: ['tools/**/*.js'],
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        URL: 'readonly',
        TextDecoderStream: 'readonly',
        console: 'readonly',
        fetch: 'readonly',
      },
    },
  },
  forbidImports(
    ['src/domain/**/*.ts'],
    ['three', 'three/*', '**/scene/**', '**/ui/**', '**/app/**'],
    'Die Fachlogik kennt weder 3D noch Oberfläche.',
  ),
  forbidImports(['src/scene/**/*.ts'], ['**/ui/**', '**/app/**'], 'Die 3D-Szene kennt die Oberfläche nicht.'),
  forbidImports(
    ['src/ui/**/*.ts'],
    ['three', 'three/*', '**/scene/**'],
    'Die Oberfläche kennt die 3D-Szene nicht.',
  ),
);
