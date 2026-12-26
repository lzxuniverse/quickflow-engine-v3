import tseslint from 'typescript-eslint';
import boundary from './scripts/boundary-rule.mjs';
export default tseslint.config(
  { ignores: ['**/dist/**', 'node_modules/**', 'out/**'] },
  ...tseslint.configs.recommended,
  { files: ['**/*.ts', '**/*.tsx', '**/*.mjs'], rules: { '@typescript-eslint/no-non-null-assertion': 'off' } },
  {
    files: ['packages/**/*.ts', 'packages/**/*.tsx', 'apps/studio/**/*.ts', 'apps/studio/**/*.tsx'],
    plugins: { qf: { rules: { boundaries: boundary } } },
    rules: {
      'qf/boundaries': 'error',
      'no-restricted-syntax': ['error',
        { selector: 'CallExpression[callee.object.name="Math"][callee.property.name="random"]', message: 'Use deterministic frame state.' },
        { selector: 'CallExpression[callee.object.name="Date"][callee.property.name="now"]', message: 'No wall-clock state.' },
        { selector: 'NewExpression[callee.name="Date"]', message: 'No wall-clock dates in render state.' },
        { selector: 'CallExpression[callee.object.name="performance"][callee.property.name="now"]', message: 'No elapsed-time animation.' },
        { selector: 'CallExpression[callee.name=/^(requestAnimationFrame|setTimeout|setInterval|fetch)$/]', message: 'No timers or network in render state.' },
        { selector: 'MemberExpression[object.name="window"][property.name=/^(innerWidth|innerHeight)$/]', message: 'Use explicit viewport inputs.' }
      ]
    }
  }
);
