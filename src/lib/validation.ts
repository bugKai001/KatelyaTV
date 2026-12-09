export const USERNAME_MAX_LENGTH = 64;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 1024;

export type ValidationResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

export function normalizeUsername(value: unknown): string | null {
  if (typeof value !== 'string') return null;

  const normalized = value.trim();
  if (!normalized) return null;
  if (normalized.length > USERNAME_MAX_LENGTH) return null;
  for (let index = 0; index < normalized.length; index += 1) {
    const code = normalized.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return null;
  }

  return normalized;
}

export function validateUsername(value: unknown): ValidationResult {
  if (typeof value !== 'string' || !value.trim()) {
    return { ok: false, error: '用户名不能为空' };
  }

  const normalized = normalizeUsername(value);
  if (!normalized) {
    return {
      ok: false,
      error: `用户名不能包含控制字符，且长度不能超过 ${USERNAME_MAX_LENGTH} 个字符`,
    };
  }

  return { ok: true, value: normalized };
}

export function validateLoginPassword(value: unknown): ValidationResult {
  if (typeof value !== 'string' || value.length === 0) {
    return { ok: false, error: '密码不能为空' };
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      error: `密码长度不能超过 ${PASSWORD_MAX_LENGTH} 个字符`,
    };
  }

  return { ok: true, value };
}

export function validateNewPassword(value: unknown): ValidationResult {
  const password = validateLoginPassword(value);
  if (!password.ok) return password;

  if (password.value.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      error: `密码长度至少为 ${PASSWORD_MIN_LENGTH} 个字符`,
    };
  }
  if (!password.value.trim()) {
    return { ok: false, error: '密码不能只包含空白字符' };
  }

  return password;
}
