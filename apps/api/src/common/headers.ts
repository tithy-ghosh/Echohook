
export type HeaderMap = Record<string, string | string[] | undefined>;

export function getHeader(headers: HeaderMap, name: string): string | undefined {
  const value = headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}