import { NextRequest, NextResponse } from 'next/server';

import { getRequestApiSites } from '@/lib/auth-server';
import { addCorsHeaders, handleOptionsRequest } from '@/lib/cors';

export const runtime = 'edge';

// 处理OPTIONS预检请求（OrionTV客户端需要）
export async function OPTIONS() {
  return handleOptionsRequest();
}

// OrionTV 兼容接口
export async function GET(request: NextRequest) {
  try {
    const { sites } = await getRequestApiSites(request);

    const response = NextResponse.json(sites, {
      headers: {
        'Cache-Control': 'private, no-store, max-age=0',
        'CDN-Cache-Control': 'private, no-store',
        'Vercel-CDN-Cache-Control': 'private, no-store',
      },
    });
    return addCorsHeaders(response);
  } catch (error) {
    const response = NextResponse.json({ error: '获取资源失败' }, { status: 500 });
    return addCorsHeaders(response);
  }
}
