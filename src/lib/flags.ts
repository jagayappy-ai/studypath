export const hasFlag = (code?: string): code is string => !!code && /^[A-Z]{2}$/.test(code);
