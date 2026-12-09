import type { UserRole } from './auth';

export interface SessionUser {
  username: string;
  role: UserRole;
}

let cachedSession: Promise<SessionUser | null> | null = null;
let cachedUsername: string | null = null;

export function getSession(): Promise<SessionUser | null> {
  if (!cachedSession) {
    cachedSession = fetch('/api/me', {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) {
          cachedUsername = null;
          return null;
        }
        const data = (await response.json()) as Partial<SessionUser>;
        if (
          typeof data.username !== 'string' ||
          (data.role !== 'owner' &&
            data.role !== 'admin' &&
            data.role !== 'user')
        ) {
          cachedUsername = null;
          return null;
        }
        cachedUsername = data.username;
        return { username: data.username, role: data.role };
      })
      .catch(() => {
        cachedUsername = null;
        cachedSession = null;
        return null;
      });
  }

  return cachedSession;
}

export function getCachedSessionUsername(): string | null {
  return cachedUsername;
}

/**
 * 等待 /api/me 完成并返回当前用户名。
 * 数据库缓存操作必须先调用此函数，避免首个数据请求早于 UserMenu 初始化。
 */
export async function getSessionUsername(): Promise<string | null> {
  const session = await getSession();
  return session?.username ?? null;
}

export function clearSessionCache(): void {
  cachedSession = null;
  cachedUsername = null;
}
