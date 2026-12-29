# Testing Setup with Jest

This project is configured with Jest for testing TypeScript code.

## Available Scripts

```bash
# Run all tests
npm test

# Run tests in watch mode (reruns when files change)
npm run test:watch

# Run tests with coverage report
npm run test:coverage

# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration
```

## Project Structure

```
tests/
├── setup.ts              # Global test setup
├── unit/                  # Unit tests
│   ├── services/
│   └── utils/
└── integration/           # Integration tests
    └── api.test.ts
```

## Writing Tests

### Unit Tests
Create test files with `.test.ts` or `.spec.ts` extensions:

```typescript
import { describe, it, expect } from '@jest/globals';
import { YourService } from '../../../src/services/your.service';

describe('YourService', () => {
  let service: YourService;

  beforeEach(() => {
    service = new YourService();
  });

  it('should do something', () => {
    const result = service.doSomething();
    expect(result).toBe(expectedValue);
  });
});
```

### Integration Tests
For testing API endpoints, database operations, etc.:

```typescript
import { describe, it, expect } from '@jest/globals';
// Import your app or test utilities

describe('API Integration', () => {
  it('should return data from endpoint', async () => {
    // Test your endpoints
  });
});
```

## Test Configuration

The Jest configuration is in `jest.config.js`:
- Uses `ts-jest` preset for TypeScript support
- Runs tests in Node.js environment
- Collects coverage from `src/` directory
- Ignores coverage for `index.ts` and type definition files
- Sets up path mapping with `@/` alias pointing to `src/`

## Coverage Reports

Coverage reports are generated in the `coverage/` directory:
- `coverage/lcov-report/index.html` - HTML coverage report
- `coverage/lcov.info` - LCOV format for CI tools

## Best Practices

1. **Test Structure**: Use `describe` blocks to group related tests
2. **Setup/Teardown**: Use `beforeEach`/`afterEach` for test setup
3. **Mocking**: Mock external dependencies using Jest mocks
4. **Async Testing**: Use `async/await` for testing async functions
5. **Coverage**: Aim for high coverage but focus on critical paths

## Example Test Patterns

### Mocking Dependencies
```typescript
import { jest } from '@jest/globals';

// Mock a module
jest.mock('../../../src/services/external.service', () => ({
  ExternalService: jest.fn().mockImplementation(() => ({
    getData: jest.fn().mockResolvedValue({ data: 'mocked' })
  }))
}));
```

### Testing Express Middleware
```typescript
import { Request, Response, NextFunction } from 'express';

const mockNext = jest.fn();
const mockReq = {} as Request;
const mockRes = {
  status: jest.fn().mockReturnThis(),
  json: jest.fn()
} as unknown as Response;
```

### Testing Async Functions
```typescript
it('should handle async operations', async () => {
  const result = await asyncFunction();
  expect(result).toEqual(expectedValue);
});
```

## Common Jest Matchers

- `expect(value).toBe(expected)` - Exact equality
- `expect(value).toEqual(expected)` - Deep equality  
- `expect(value).toBeNull()` - Checks for null
- `expect(value).toBeDefined()` - Checks if defined
- `expect(value).toBeTruthy()` - Checks if truthy
- `expect(array).toContain(item)` - Array contains item
- `expect(fn).toHaveBeenCalled()` - Function was called
- `expect(fn).toHaveBeenCalledWith(args)` - Function called with args

## CI/CD Integration

The test setup is ready for CI/CD pipelines. Example GitHub Actions:

```yaml
- name: Run tests
  run: npm test

- name: Run tests with coverage
  run: npm run test:coverage
```

For more Jest documentation, visit: https://jestjs.io/docs/getting-started