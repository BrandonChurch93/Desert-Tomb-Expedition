export interface ConfigIssue { key: string; message: string }
export interface ConfigReport { ok: boolean; errors: ConfigIssue[]; warnings: ConfigIssue[]; notes: string[]; managerLines: string[]; paidSoundCalls: boolean; silentWorld: boolean }
export interface ConfigExtra { soundCueIds?: string[]; disk?: { sha256(path: string): string | null }; soundPacks?: boolean; lookFile?: boolean }
export const TOP_LEVEL_KEYS: string[];
export const NESTED_KEYS: string[];
export function holdsWordsWithDate(v: unknown): boolean;
export function validateConfig(config: unknown, extra?: ConfigExtra): ConfigReport;
export function failureMessage(report: ConfigReport): string;
