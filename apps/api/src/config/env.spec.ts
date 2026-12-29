import { requireEnv } from './env';

describe('requireEnv', () => {
  afterEach(() => {
    delete process.env.TEST_VAR;
  });

  it('returns the value when the variable is set', () => {
    process.env.TEST_VAR = 'hello';
    expect(requireEnv('TEST_VAR')).toBe('hello');
  });

  it('throws a clear error when the variable is missing', () => {
    expect(() => requireEnv('TEST_VAR')).toThrow(
      'Missing environment variable: TEST_VAR',
    );
  });
});