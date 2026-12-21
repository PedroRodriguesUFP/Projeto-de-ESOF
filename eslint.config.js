// ESLint (S5): regras recomendadas + algumas de qualidade. Complementa scripts/static-analysis.js,
// que verifica as regras próprias do projeto (camadas do ADR-0002 e segredos do RNF05).
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'coverage/', 'Fichas/', 'Questões/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node } },
    rules: {
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      complexity: ['warn', 12],
      'max-depth': ['warn', 4],
    },
  },
  // interface (browser) e Service Worker
  { files: ['public/**/*.js'], languageOptions: { globals: { ...globals.browser } } },
  { files: ['public/sw.js'], languageOptions: { globals: { ...globals.serviceworker } } },
];
