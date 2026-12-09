import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Carpetas de `src/` de las que `domain/` no puede depender (D10).
const uiFolders = ['app', 'components', 'services', 'storage', 'export', 'import', 'styles', 'server'];

export default defineConfig(
  globalIgnores(['dist', 'node_modules']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['src/**/*.ts'],
    languageOptions: { globals: globals.browser },
  },
  {
    // Funciones de Vercel: se ejecutan en Node.
    files: ['*.js', '*.ts', 'src/server/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    // `domain/` es lógica pura: sin interfaz, sin almacenamiento y sin navegador.
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [...uiFolders, 'main'].flatMap((folder) => [
                `**/${folder}`,
                `**/${folder}/**`,
              ]),
              message: 'domain/ no puede importar de otras carpetas de src/.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'document', message: 'domain/ no puede usar el DOM.' },
        { name: 'window', message: 'domain/ no puede usar el navegador.' },
      ],
    },
  },
);
