# ESLint & Prettier Configuration

This project uses **ESLint** for code linting and **Prettier** for code formatting, with **Husky** git hooks to enforce code quality standards.

## 🔧 Configuration Files

- **`eslint.config.mjs`** - ESLint configuration (flat config format for ESLint v9+)
- **`.prettierrc.json`** - Prettier formatting rules
- **`.prettierignore`** - Files to exclude from Prettier
- **`.lintstagedrc.json`** - Lint-staged configuration for pre-commit hook
- **`.husky/pre-commit`** - Git hook that runs formatting and linting on staged files
- **`.husky/pre-push`** - Git hook that runs TypeScript type-checking

## 📋 Available Scripts

```bash
# Format all TypeScript files
npm run format

# Check if files are formatted correctly (without changing them)
npm run format:check

# Run ESLint to check for code quality issues
npm run lint

# Run ESLint and automatically fix issues
npm run lint:fix

# Run TypeScript compiler to check for type errors (no output files)
npm run type-check
```

## 🎯 Git Hooks Behavior

### Pre-commit Hook
**Triggers on:** `git commit`

**Actions:**
1. Runs **Prettier** to format all staged `.ts` files
2. Runs **ESLint** with auto-fix on all staged `.ts` files
3. Re-stages the formatted files

**Result:** Your code will be automatically formatted and linted before every commit!

### Pre-push Hook
**Triggers on:** `git push`

**Actions:**
1. Runs **TypeScript compiler** (`tsc --noEmit`) to check for compile errors

**Result:** You cannot push code that has TypeScript compilation errors!

## 💡 Prettier Configuration

The project uses the following Prettier settings:

- **Semi-colons:** Enabled
- **Quotes:** Single quotes
- **Print Width:** 100 characters
- **Tab Width:** 2 spaces
- **Trailing Commas:** ES5 compatible
- **Arrow Parens:** Always
- **End of Line:** LF (Unix-style)

## 🔍 ESLint Rules

Key rules configured:

- ✅ **TypeScript recommended rules** enabled
- ✅ **Prettier integration** - Prettier errors shown as ESLint errors
- ⚠️ **`@typescript-eslint/no-explicit-any`** - Warns when using `any` type
- ❌ **`@typescript-eslint/no-unused-vars`** - Errors on unused variables (except those prefixed with `_`)
- ℹ️ **`@typescript-eslint/explicit-function-return-type`** - Disabled (optional type annotations)

## 🚀 Quick Start

1. **Manual formatting:**
   ```bash
   npm run format
   ```

2. **Manual linting:**
   ```bash
   npm run lint:fix
   ```

3. **Check for type errors:**
   ```bash
   npm run type-check
   ```

4. **Just commit - hooks run automatically:**
   ```bash
   git add .
   git commit -m "your message"  # Pre-commit hook runs automatically
   git push                        # Pre-push hook runs automatically
   ```

## ⚙️ IDE Integration

### VS Code
Install these extensions for the best experience:
- **ESLint** (`dbaeumer.vscode-eslint`)
- **Prettier** (`esbenp.prettier-vscode`)

Add to your `.vscode/settings.json`:
```json
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  }
}
```

## 🛠️ Troubleshooting

### Hooks not running?
Make sure hooks are executable:
```bash
chmod +x .husky/pre-commit .husky/pre-push
```

### Want to skip hooks temporarily?
```bash
# Skip pre-commit hook
git commit --no-verify -m "your message"

# Skip pre-push hook
git push --no-verify
```

### ESLint errors preventing commit?
Fix the errors or run:
```bash
npm run lint:fix
```

### Type errors preventing push?
Fix the TypeScript errors found by:
```bash
npm run type-check
```

## 📚 Learn More

- [ESLint Documentation](https://eslint.org/)
- [Prettier Documentation](https://prettier.io/)
- [Husky Documentation](https://typicode.github.io/husky/)
- [lint-staged Documentation](https://github.com/okonet/lint-staged)
