import { NextRequest, NextResponse } from 'next/server';

import { getRequestApiSites } from '@/lib/auth-server';
import { addCorsHeaders, handleOptionsRequest } from '@/lib/cors';
import { searchFromApi } from '@/lib/downstream';

export const runtime = 'edge';

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'private, no-store',
  'Vercel-CDN-Cache-Control': 'private, no-store',
} as const;

function jsonResponse(body: unknown, status = 200): Response {
  return addCorsHeaders(
    NextResponse.json(body, { status, headers: NO_STORE_HEADERS })
  );
}

// 处理OPTIONS预检请求（OrionTV客户端需要）
export async function OPTIONS() {
  return handleOptionsRequest();
}

// OrionTV 兼容接口
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get('q');
  const resourceId = searchParams.get('resourceId');

  if (!query || !resourceId) {
    return jsonResponse(
      { result: null, error: '缺少必要参数: q 或 resourceId' },
      400
    );
  }

  try {
    const { sites } = await getRequestApiSites(request);
    // 根据 resourceId 查找对应的 API 站点
    const targetSite = sites.find((site) => site.key === resourceId);
    if (!targetSite) {
      return jsonResponse(
        {
          error: `未找到指定的视频源: ${resourceId}`,
          result: null,
        },
        404
      );
    }

    const results = await searchFromApi(targetSite, query);
    const result = results.filter((r) => r.title === query);
    if (result.length === 0) {
      return jsonResponse(
        {
          error: '未找到结果',
          result: null,
        },
        404
      );
    } else {
      return jsonResponse({ results: result });
    }
  } catch (error) {
    console.error('单源搜索失败:', error);
    return jsonResponse(
      {
        error: '搜索失败',
        result: null,
      },
      500
    );
  }
}
