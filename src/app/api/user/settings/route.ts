import { NextRequest, NextResponse } from 'next/server';

import { requireUser } from '@/lib/auth-server';
import { getStorage } from '@/lib/db';
import { UserSettings } from '@/lib/types';

export const runtime = 'edge';

const DEFAULT_SETTINGS: UserSettings = {
  filter_adult_content: true,
  theme: 'auto',
  language: 'zh-CN',
  auto_play: true,
  video_quality: 'auto',
  can_disable_filter: true,
  managed_by_admin: false,
};

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
};

function unauthorized(): NextResponse {
  return NextResponse.json(
    { error: '未授权访问' },
    { status: 401, headers: NO_STORE_HEADERS }
  );
}

function validateAndPickSettings(
  input: Partial<UserSettings>
): Partial<UserSettings> | null {
  const picked: Partial<UserSettings> = {};

  if ('filter_adult_content' in input) {
    if (typeof input.filter_adult_content !== 'boolean') return null;
    picked.filter_adult_content = input.filter_adult_content;
  }
  if ('theme' in input) {
    if (!['light', 'dark', 'auto'].includes(String(input.theme))) return null;
    picked.theme = input.theme;
  }
  if ('language' in input) {
    if (
      typeof input.language !== 'string' ||
      input.language.length < 1 ||
      input.language.length > 32
    ) {
      return null;
    }
    picked.language = input.language;
  }
  if ('auto_play' in input) {
    if (typeof input.auto_play !== 'boolean') return null;
    picked.auto_play = input.auto_play;
  }
  if ('video_quality' in input) {
    if (
      typeof input.video_quality !== 'string' ||
      input.video_quality.length < 1 ||
      input.video_quality.length > 32
    ) {
      return null;
    }
    picked.video_quality = input.video_quality;
  }

  return picked;
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireUser(request);
    if (!session) return unauthorized();

    const settings =
      (await getStorage().getUserSettings(session.username)) || DEFAULT_SETTINGS;

    return NextResponse.json(
      { settings },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error getting user settings:', error);
    return NextResponse.json(
      { error: '获取用户设置失败' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

async function updateSettings(
  request: NextRequest,
  replace: boolean
): Promise<NextResponse> {
  try {
    const session = await requireUser(request);
    if (!session) return unauthorized();

    const body = (await request.json()) as {
      settings?: Partial<UserSettings>;
    };
    if (!body.settings || typeof body.settings !== 'object') {
      return NextResponse.json(
        { error: '设置数据不能为空' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const picked = validateAndPickSettings(body.settings);
    if (!picked) {
      return NextResponse.json(
        { error: '设置数据格式错误' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const storage = getStorage();
    const current =
      (await storage.getUserSettings(session.username)) || DEFAULT_SETTINGS;
    const base = replace ? DEFAULT_SETTINGS : current;
    const filterLocked =
      current.managed_by_admin === true ||
      current.can_disable_filter === false;
    const nextSettings: UserSettings = {
      ...base,
      ...picked,
    };
    nextSettings.filter_adult_content = filterLocked
      ? true
      : (picked.filter_adult_content ?? base.filter_adult_content);
    nextSettings.can_disable_filter = current.can_disable_filter ?? true;
    nextSettings.managed_by_admin = current.managed_by_admin ?? false;
    nextSettings.last_filter_change =
      picked.filter_adult_content === undefined
        ? String(current.last_filter_change || '')
        : new Date().toISOString();

    await storage.setUserSettings(session.username, nextSettings);

    return NextResponse.json(
      { success: true, message: '设置更新成功', settings: nextSettings },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error updating user settings:', error);
    return NextResponse.json(
      { error: '更新用户设置失败' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PATCH(request: NextRequest) {
  return updateSettings(request, false);
}

export async function PUT(request: NextRequest) {
  return updateSettings(request, true);
}
