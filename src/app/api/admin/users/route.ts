/* eslint-disable no-console, @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';

import { requireOwner } from '@/lib/auth-server';
import { getStorage } from '@/lib/db';
import { User, UserSettings } from '@/lib/types';
import { validateUsername } from '@/lib/validation';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    if (!(await requireOwner(request))) {
      return NextResponse.json({ error: '需要认证' }, { status: 401 });
    }

    // 获取所有用户及其设置
    const storage = getStorage();
    const users: User[] = await storage.getAllUsers();
    const usersWithSettings = await Promise.all(
      users.map(async (user) => {
        const settings = await storage.getUserSettings(user.username);
        return {
          username: user.username,
          role: user.role || 'user',
          created_at: user.created_at,
          filter_adult_content: settings?.filter_adult_content ?? true,
          can_disable_filter: settings?.can_disable_filter ?? true,
          managed_by_admin: settings?.managed_by_admin ?? false,
          last_filter_change: settings?.last_filter_change,
        };
      })
    );

    return NextResponse.json({
      users: usersWithSettings,
      total: usersWithSettings.length,
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    return NextResponse.json({ error: '获取用户列表失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await requireOwner(request))) {
      return NextResponse.json({ error: '权限不足' }, { status: 403 });
    }

    const storage = getStorage();
    const { action, username, settings } = await request.json();
    const usernameResult = validateUsername(username);
    if (!usernameResult.ok) {
      return NextResponse.json(
        { error: usernameResult.error },
        { status: 400 }
      );
    }
    const targetUsername = usernameResult.value;

    if (!(await storage.checkUserExist(targetUsername))) {
      return NextResponse.json({ error: '用户不存在' }, { status: 404 });
    }

    switch (action) {
      case 'update_settings': {
        if (
          !settings ||
          typeof settings !== 'object' ||
          Array.isArray(settings)
        ) {
          return NextResponse.json({ error: '设置格式错误' }, { status: 400 });
        }

        const settingsInput = settings as Record<string, unknown>;
        const sanitized: Partial<UserSettings> = {};

        if ('filter_adult_content' in settingsInput) {
          if (typeof settingsInput.filter_adult_content !== 'boolean') {
            return NextResponse.json(
              { error: '过滤设置格式错误' },
              { status: 400 }
            );
          }
          sanitized.filter_adult_content = settingsInput.filter_adult_content;
        }
        if ('can_disable_filter' in settingsInput) {
          if (typeof settingsInput.can_disable_filter !== 'boolean') {
            return NextResponse.json(
              { error: '过滤权限格式错误' },
              { status: 400 }
            );
          }
          sanitized.can_disable_filter = settingsInput.can_disable_filter;
        }
        if ('managed_by_admin' in settingsInput) {
          if (typeof settingsInput.managed_by_admin !== 'boolean') {
            return NextResponse.json(
              { error: '管理状态格式错误' },
              { status: 400 }
            );
          }
          sanitized.managed_by_admin = settingsInput.managed_by_admin;
        }
        if ('theme' in settingsInput) {
          if (
            settingsInput.theme !== 'light' &&
            settingsInput.theme !== 'dark' &&
            settingsInput.theme !== 'auto'
          ) {
            return NextResponse.json(
              { error: '主题设置格式错误' },
              { status: 400 }
            );
          }
          sanitized.theme = settingsInput.theme;
        }
        if ('language' in settingsInput) {
          if (
            typeof settingsInput.language !== 'string' ||
            settingsInput.language.length > 32
          ) {
            return NextResponse.json(
              { error: '语言设置格式错误' },
              { status: 400 }
            );
          }
          sanitized.language = settingsInput.language;
        }
        if ('auto_play' in settingsInput) {
          if (typeof settingsInput.auto_play !== 'boolean') {
            return NextResponse.json(
              { error: '自动播放设置格式错误' },
              { status: 400 }
            );
          }
          sanitized.auto_play = settingsInput.auto_play;
        }
        if ('video_quality' in settingsInput) {
          if (
            typeof settingsInput.video_quality !== 'string' ||
            settingsInput.video_quality.length > 32
          ) {
            return NextResponse.json(
              { error: '画质设置格式错误' },
              { status: 400 }
            );
          }
          sanitized.video_quality = settingsInput.video_quality;
        }

        const currentSettings = await storage.getUserSettings(targetUsername);
        const newSettings: UserSettings = {
          filter_adult_content: true,
          theme: 'auto',
          language: 'zh-CN',
          auto_play: false,
          video_quality: 'auto',
          ...currentSettings,
          ...sanitized,
          last_filter_change: new Date().toISOString(),
        };

        await storage.setUserSettings(targetUsername, newSettings);

        return NextResponse.json({
          success: true,
          message: `已更新用户 ${targetUsername} 的设置`,
        });
      }

      case 'force_filter': {
        // 强制开启某用户的成人内容过滤
        const currentSettings = (await storage.getUserSettings(
          targetUsername
        )) || {
          filter_adult_content: true,
          theme: 'auto' as const,
          language: 'zh-CN',
          auto_play: false,
          video_quality: 'auto',
        };

        await storage.setUserSettings(targetUsername, {
          ...currentSettings,
          filter_adult_content: true,
          can_disable_filter: false,
          managed_by_admin: true,
          last_filter_change: new Date().toISOString(),
        });

        return NextResponse.json({
          success: true,
          message: `已强制开启用户 ${targetUsername} 的成人内容过滤`,
        });
      }

      case 'allow_disable': {
        // 允许用户自己管理过滤设置
        const existingSettings = (await storage.getUserSettings(
          targetUsername
        )) || {
          filter_adult_content: true,
          theme: 'auto' as const,
          language: 'zh-CN',
          auto_play: false,
          video_quality: 'auto',
        };

        await storage.setUserSettings(targetUsername, {
          ...existingSettings,
          filter_adult_content: existingSettings.filter_adult_content ?? true,
          theme: existingSettings.theme || 'auto',
          language: existingSettings.language || 'zh-CN',
          auto_play: existingSettings.auto_play ?? false,
          video_quality: existingSettings.video_quality || 'auto',
          can_disable_filter: true,
          managed_by_admin: false,
          last_filter_change: new Date().toISOString(),
        });

        return NextResponse.json({
          success: true,
          message: `已允许用户 ${targetUsername} 自己管理过滤设置`,
        });
      }

      default:
        return NextResponse.json({ error: '未知操作' }, { status: 400 });
    }
  } catch (error) {
    console.error('用户管理操作失败:', error);
    return NextResponse.json({ error: '操作失败' }, { status: 500 });
  }
}
