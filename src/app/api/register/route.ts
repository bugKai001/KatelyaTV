/* eslint-disable no-console */
import { NextRequest, NextResponse } from 'next/server';

import { createSessionCookieValue, setSessionCookie } from '@/lib/auth';
import { getConfig } from '@/lib/config';
import { db } from '@/lib/db';
import {
  validateNewPassword,
  validateUsername,
} from '@/lib/validation';

export const runtime = 'edge';

const STORAGE_TYPE =
  (process.env.NEXT_PUBLIC_STORAGE_TYPE as
    | 'localstorage'
    | 'redis'
    | 'kvrocks'
    | 'd1'
    | 'upstash'
    | undefined) || 'localstorage';

function noStore<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.PASSWORD) {
      return noStore({ error: '服务端未配置访问密码' }, 503);
    }
    if (STORAGE_TYPE === 'localstorage') {
      return noStore({ error: '当前模式不支持注册' }, 400);
    }

    const config = await getConfig();
    if (!config.UserConfig.AllowRegister) {
      return noStore({ error: '当前未开放注册' }, 400);
    }

    const body = await req.json();
    const usernameResult = validateUsername(body.username);
    if (!usernameResult.ok) {
      return noStore({ error: usernameResult.error }, 400);
    }
    const passwordResult = validateNewPassword(body.password);
    if (!passwordResult.ok) {
      return noStore({ error: passwordResult.error }, 400);
    }

    const username = usernameResult.value;
    const password = passwordResult.value;

    if (process.env.USERNAME && username === process.env.USERNAME) {
      return noStore({ error: '用户已存在' }, 400);
    }

    if (await db.checkUserExist(username)) {
      return noStore({ error: '用户已存在' }, 400);
    }

    try {
      await db.registerUser(username, password);
      config.UserConfig.Users.push({ username, role: 'user' });
      await db.saveAdminConfig(config);

      const response = noStore({ ok: true });
      setSessionCookie(response, await createSessionCookieValue(username));
      return response;
    } catch (error) {
      console.error('数据库注册失败', error);
      return noStore({ error: '数据库错误' }, 500);
    }
  } catch (error) {
    console.error('注册接口异常', error);
    return noStore({ error: '服务器错误' }, 500);
  }
}
