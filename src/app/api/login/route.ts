/* eslint-disable no-console */
import { NextRequest, NextResponse } from 'next/server';

import { createSessionCookieValue, setSessionCookie } from '@/lib/auth';
import { getConfig } from '@/lib/config';
import { db } from '@/lib/db';
import {
  validateLoginPassword,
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
    const envPassword = process.env.PASSWORD;
    if (!envPassword) {
      return noStore({ error: '服务端未配置访问密码' }, 503);
    }

    const body = await req.json();

    if (STORAGE_TYPE === 'localstorage') {
      const { password } = body;
      if (typeof password !== 'string' || !password) {
        return noStore({ error: '密码不能为空' }, 400);
      }
      if (password !== envPassword) {
        return noStore({ ok: false, error: '密码错误' }, 401);
      }

      const response = noStore({ ok: true });
      setSessionCookie(
        response,
        await createSessionCookieValue('local', 'user')
      );
      return response;
    }

    const usernameResult = validateUsername(body.username);
    if (!usernameResult.ok) {
      return noStore({ error: usernameResult.error }, 400);
    }
    const passwordResult = validateLoginPassword(body.password);
    if (!passwordResult.ok) {
      return noStore({ error: passwordResult.error }, 400);
    }

    const username = usernameResult.value;
    const password = passwordResult.value;

    const ownerUsername = process.env.USERNAME;
    if (ownerUsername && username === ownerUsername) {
      if (password !== envPassword) {
        return noStore({ error: '用户名或密码错误' }, 401);
      }
      const response = noStore({ ok: true });
      setSessionCookie(response, await createSessionCookieValue(username));
      return response;
    }

    const config = await getConfig();
    const user = config.UserConfig.Users.find(
      (entry) => entry.username === username
    );
    if (user?.banned) {
      return noStore({ error: '用户被封禁' }, 401);
    }

    try {
      const valid = await db.verifyUser(username, password);
      if (!valid) {
        return noStore({ error: '用户名或密码错误' }, 401);
      }

      const response = noStore({ ok: true });
      setSessionCookie(response, await createSessionCookieValue(username));
      return response;
    } catch (error) {
      console.error('数据库验证失败', error);
      return noStore({ error: '数据库错误' }, 500);
    }
  } catch (error) {
    console.error('登录接口异常', error);
    return noStore({ error: '服务器错误' }, 500);
  }
}
