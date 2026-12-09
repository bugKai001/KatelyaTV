import { NextRequest, NextResponse } from 'next/server';

import { requireUser } from '@/lib/auth-server';
import { getStorage } from '@/lib/db';
import { EpisodeSkipConfig } from '@/lib/types';

// 配置 Edge Runtime - Cloudflare Pages 要求
export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, key, config } = body;

    // 验证请求参数
    if (!action) {
      return NextResponse.json({ error: '缺少操作类型' }, { status: 400 });
    }

    const session = await requireUser(request);
    if (!session) {
      return NextResponse.json({ error: '用户未登录' }, { status: 401 });
    }

    const username = session.username;

    // 创建存储实例
    const storage = getStorage();

    switch (action) {
      case 'get': {
        if (!key) {
          return NextResponse.json({ error: '缺少配置键' }, { status: 400 });
        }

        const skipConfig = await storage.getSkipConfig(username, key);
        return NextResponse.json({ config: skipConfig });
      }

      case 'set': {
        if (!key || !config) {
          return NextResponse.json({ error: '缺少配置键或配置数据' }, { status: 400 });
        }

        // 验证配置数据结构
        if (!config.source || !config.id || !config.title || !Array.isArray(config.segments)) {
          return NextResponse.json({ error: '配置数据格式错误' }, { status: 400 });
        }

        // 验证片段数据
        for (const segment of config.segments) {
          if (
            typeof segment.start !== 'number' ||
            typeof segment.end !== 'number' ||
            segment.start >= segment.end ||
            !['opening', 'ending'].includes(segment.type)
          ) {
            return NextResponse.json({ error: '片段数据格式错误' }, { status: 400 });
          }
        }

        await storage.setSkipConfig(username, key, config as EpisodeSkipConfig);
        return NextResponse.json({ success: true });
      }

      case 'getAll': {
        const allConfigs = await storage.getAllSkipConfigs(username);
        return NextResponse.json({ configs: allConfigs });
      }

      case 'delete': {
        if (!key) {
          return NextResponse.json({ error: '缺少配置键' }, { status: 400 });
        }

        await storage.deleteSkipConfig(username, key);
        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: '不支持的操作类型' }, { status: 400 });
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('跳过配置 API 错误:', error);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}
