export const PAGE_CONFIG_KEYS: string[];
export function pickConfig(whole: unknown, keys?: string[]): Record<string, any>;
export function leafPaths(obj: object, prefix?: string): string[];
