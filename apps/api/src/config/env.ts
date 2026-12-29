/**
 * Read a required environment variable.
 * Throws a clear error at startup if it is missing,
 * so we never run with a half-configured app.
 */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}