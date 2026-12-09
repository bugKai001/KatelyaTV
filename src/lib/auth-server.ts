import { NextRequest } from 'next/server';

import {
  getVerifiedSession,
  UserRole,
  VerifiedSession,
} from '@/lib/auth';
import { ApiSite, getConfig, getFilteredApiSites } from '@/lib/config';
import { getStorage } from '@/lib/db';

export async function getUserRole(
  username: string
): Promise<UserRole | null> {
  if (process.env.USERNAME && username === process.env.USERNAME) {
    return 'owner';
  }

  if (
    username === 'local' &&
    (process.env.NEXT_PUBLIC_STORAGE_TYPE || 'localstorage') === 'localstorage'
  ) {
    return 'user';
  }

  try {
    const storage = getStorage();
    if (!(await storage.checkUserExist(username))) return null;

    const config = await getConfig();
    const user = config.UserConfig.Users.find(
      (entry) => entry.username === username
    );
    if (!user || user.banned) return null;
    return user.role === 'admin' ? 'admin' : 'user';
  } catch {
    return null;
  }
}

export async function requireUser(
  request: NextRequest
): Promise<VerifiedSession | null> {
  const session = await getVerifiedSession(request);
  if (!session) return null;
  return (await getUserRole(session.username)) ? session : null;
}

/**
 * 获取当前请求可访问的资源站。匿名请求默认隐藏成人源，登录用户按自身设置过滤。
 */
export async function getRequestApiSites(request: NextRequest): Promise<{
  session: VerifiedSession | null;
  sites: ApiSite[];
}> {
  const session = await requireUser(request);
  const sites = await getFilteredApiSites(session?.username);
  return { session, sites };
}

export async function requireAdmin(
  request: NextRequest
): Promise<{ session: VerifiedSession; role: 'owner' | 'admin' } | null> {
  const session = await requireUser(request);
  if (!session) return null;
  const role = await getUserRole(session.username);
  if (role !== 'owner' && role !== 'admin') return null;
  return { session, role };
}

export async function requireOwner(
  request: NextRequest
): Promise<{ session: VerifiedSession; role: 'owner' } | null> {
  const session = await requireUser(request);
  if (!session || (await getUserRole(session.username)) !== 'owner') return null;
  return { session, role: 'owner' };
}
