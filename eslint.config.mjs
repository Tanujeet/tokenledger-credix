import next from '@next/eslint-plugin-next';
import parser from '@typescript-eslint/parser';

export default [
  { ignores: ['.next/**', 'next-env.d.ts'] },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser },
    plugins: { '@next/next': next },
    rules: next.configs.recommended.rules,
  },
];
