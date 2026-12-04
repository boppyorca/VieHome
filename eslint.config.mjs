import { defineConfig } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';

export default defineConfig([
  expoConfig,
  {
    ignores: [
      'node_modules/**',
      '.expo/**',
      'dist/**',
      'dist-web/**',
      'ios/**',
      'android/**',
      'coverage/**',
      'plugins/**',
      '.scratch/**',
    ],
  },
  {
    files: ['src/types/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: ['@/*', 'react', 'react-native', 'expo*'],
        },
      ],
    },
  },
  {
    files: ['src/utils/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: ['@/context/*', '@/components/*', '@/app/*'],
        },
      ],
    },
  },
  {
    files: ['src/context/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: ['@/components/*', '@/app/*'],
        },
      ],
    },
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: ['@/app/*'],
        },
      ],
    },
  },
  // Ratcheted Smell Rules (tighten directory-by-directory during Step 7 /retro):
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['src/types/**/*.ts', 'src/constants/**/*.ts', 'src/utils/**/*.ts'],
    ignores: ['src/utils/__tests__/**'],
    rules: {
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'never' },
      ],
    },
  },
]);
