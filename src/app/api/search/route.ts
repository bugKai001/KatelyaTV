import { NextRequest, NextResponse } from 'next/server';

import { getRequestApiSites } from '@/lib/auth-server';
import { addCorsHeaders, handleOptionsRequest } from '@/lib/cors';
import { searchFromApi } from '@/lib/downstream';

export const runtime = 'edge';

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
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

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get('q');
  const sourceFilter = searchParams.get('source');
  const sourcesFilter = searchParams.get('sources');
  const categoryFilter = searchParams.get('category');

  if (!query) {
    return jsonResponse({ regular_results: [], adult_results: [] });
  }

  try {
    // 身份只来自签名 HttpOnly 会话；匿名用户和读取设置失败时默认过滤成人源。
    const { sites } = await getRequestApiSites(request);
    let availableSites = sites;

    if (sourcesFilter && sourcesFilter.trim() !== '') {
      const requestedSources = sourcesFilter
        .split(',')
        .map((source) => source.trim())
        .filter(Boolean);
      availableSites = availableSites.filter((site) =>
        requestedSources.includes(site.key)
      );

      if (availableSites.length === 0) {
        return jsonResponse({
          regular_results: [],
          adult_results: [],
          error: '指定的视频源都不存在或不可用',
        });
      }
    } else if (sourceFilter && sourceFilter.trim() !== '') {
      availableSites = availableSites.filter(
        (site) => site.key === sourceFilter.trim()
      );

      if (availableSites.length === 0) {
        return jsonResponse({
          regular_results: [],
          adult_results: [],
          error: '指定的视频源不存在或不可用',
        });
      }
    }

    if (availableSites.length === 0) {
      return jsonResponse({ regular_results: [], adult_results: [] });
    }

    const searchPromises = availableSites.map(async (site) => {
      console.log(`搜索视频源: ${site.key} - ${site.name}`);
      return {
        isAdult: site.is_adult === true,
        results: await searchFromApi(site, query),
      };
    });
    const groupedSearchResults = await Promise.all(searchPromises);
    let regularResults = groupedSearchResults
      .filter((group) => !group.isAdult)
      .flatMap((group) => group.results);
    let adultResults = groupedSearchResults
      .filter((group) => group.isAdult)
      .flatMap((group) => group.results);

    if (categoryFilter && categoryFilter.trim() !== '') {
      const categoryName = categoryFilter.trim();
      const simpleName = categoryName.replace(/片$/u, '');

      const matchesCategory = (result: (typeof regularResults)[number]) => {
        const resultCategory = result.class || result.type_name || '';

        return (
          resultCategory === categoryName ||
          resultCategory.includes(categoryName) ||
          resultCategory
            .split(',')
            .map((category) => category.trim())
            .includes(categoryName) ||
          (simpleName !== categoryName &&
            (resultCategory.includes(simpleName) ||
              resultCategory
                .split(',')
                .map((category) => category.trim())
                .includes(simpleName)))
        );
      };
      regularResults = regularResults.filter(matchesCategory);
      adultResults = adultResults.filter(matchesCategory);
    }

    return jsonResponse({
      regular_results: regularResults,
      adult_results: adultResults,
    });
  } catch (error) {
    console.error('搜索失败:', error);
    return jsonResponse(
      {
        regular_results: [],
        adult_results: [],
        error: '搜索失败',
      },
      500
    );
  }
}
