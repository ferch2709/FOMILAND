module.exports = {
  root: true,
  ignorePatterns: ['node_modules/', 'node_modules.nosync/', 'dist/'],
  env: {
    es2024: true,
    node: true,
  },
  extends: ['airbnb-base', 'prettier'],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  rules: {
    'no-console': 'warn',
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    'import/prefer-default-export': 'off',
  },
  overrides: [
    {
      files: ['client/**/*.{js,jsx}'],
      env: {
        browser: true,
        node: false,
      },
      extends: ['airbnb', 'airbnb/hooks', 'prettier'],
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
      settings: {
        react: { version: 'detect' },
        'import/resolver': {
          node: { paths: ['client'] },
        },
      },
      rules: {
        'no-console': 'warn',
        'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
        'import/prefer-default-export': 'off',
        'import/no-extraneous-dependencies': ['error', { devDependencies: true }],
        'react/prop-types': 'off',
        'react/react-in-jsx-scope': 'off',
        'react/jsx-filename-extension': ['warn', { extensions: ['.jsx'] }],
        'react/jsx-props-no-spreading': 'off',
        // Pragmatic relaxations for the project's patterns:
        // - nested ternaries are the idiomatic way to render loading/error/empty states
        // - inline handlers on JSX are fine for our component complexity
        // - array index keys are acceptable for static mock lists
        // - underscore dangle shows up with supabase column identifiers
        'no-nested-ternary': 'off',
        'no-restricted-syntax': 'off',
        'no-continue': 'off',
        'react/jsx-no-bind': 'off',
        'react/no-array-index-key': 'off',
        'no-underscore-dangle': 'off',
        'default-param-last': 'off',
        'consistent-return': 'off',
      },
    },
    {
      files: ['server/**/*.js'],
      rules: {
        // Server uses sequential for..of loops for imperative data processing
        // where .forEach / .reduce would hurt readability
        'no-restricted-syntax': 'off',
        'no-continue': 'off',
        'no-underscore-dangle': 'off',
      },
    },
  ],
};
