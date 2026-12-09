/* eslint-disable react-hooks/exhaustive-deps */

'use client';

import {
  ChevronRight,
  Compass,
  FolderHeart,
  Layers,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import {
  type Favorite,
  clearAllFavorites,
  getAllFavorites,
  getAllPlayRecords,
  subscribeToDataUpdates,
} from '@/lib/db.client';
import { getDoubanCategories } from '@/lib/douban.client';
import { DoubanItem } from '@/lib/types';

import CapsuleSwitch from '@/components/CapsuleSwitch';
import ContinueWatching from '@/components/ContinueWatching';
import HorizontalCategoryTree from '@/components/HorizontalCategoryTree';
import PageLayout from '@/components/PageLayout';
import PaginatedRow from '@/components/PaginatedRow';
import { useSite } from '@/components/SiteProvider';
import VideoCard from '@/components/VideoCard';

function HomeClient() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'home' | 'favorites' | 'sources'>(
    'home'
  );
  const [heroSearch, setHeroSearch] = useState('');
  const [hotMovies, setHotMovies] = useState<DoubanItem[]>([]);
  const [hotTvShows, setHotTvShows] = useState<DoubanItem[]>([]);
  const [hotVarietyShows, setHotVarietyShows] = useState<DoubanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { siteName, announcement } = useSite();

  // 分页状态管理
  const [moviePage, setMoviePage] = useState(0);
  const [tvShowPage, setTvShowPage] = useState(0);
  const [varietyShowPage, setVarietyShowPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState({
    movies: false,
    tvShows: false,
    varietyShows: false,
  });
  const [hasMoreData, setHasMoreData] = useState({
    movies: true,
    tvShows: true,
    varietyShows: true,
  });

  const [showAnnouncement, setShowAnnouncement] = useState(false);

  // 检查公告弹窗状态
  useEffect(() => {
    if (typeof window !== 'undefined' && announcement) {
      const hasSeenAnnouncement = localStorage.getItem('hasSeenAnnouncement');
      if (hasSeenAnnouncement !== announcement) {
        setShowAnnouncement(true);
      } else {
        setShowAnnouncement(Boolean(!hasSeenAnnouncement && announcement));
      }
    }
  }, [announcement]);

  // 收藏夹数据
  type FavoriteItem = {
    id: string;
    source: string;
    title: string;
    poster: string;
    episodes: number;
    source_name: string;
    currentEpisode?: number;
    search_title?: string;
  };

  const [favoriteItems, setFavoriteItems] = useState<FavoriteItem[]>([]);

  // 指定源相关状态
  const [availableSources, setAvailableSources] = useState<
    { key: string; name: string }[]
  >([]);
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [_sourceCategories, setSourceCategories] = useState<
    { id: string; name: string }[]
  >([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [sourceCategoryTree, setSourceCategoryTree] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [sourceVideos, setSourceVideos] = useState<any[]>([]);
  const [sourceLoading, setSourceLoading] = useState(false);
  const [sourcePage, setSourcePage] = useState(1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [sourcePagination, setSourcePagination] = useState<any>(null);

  // 指定源搜索相关状态
  const [sourceSearchQuery, setSourceSearchQuery] = useState<string>('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [sourceSearchResults, setSourceSearchResults] = useState<any[]>([]);
  const [sourceSearchLoading, setSourceSearchLoading] = useState(false);
  const [isSearchMode, setIsSearchMode] = useState(false);

  useEffect(() => {
    const fetchDoubanData = async () => {
      try {
        setLoading(true);

        const [moviesData, tvShowsData, varietyShowsData] = await Promise.all([
          getDoubanCategories({
            kind: 'movie',
            category: '热门',
            type: '全部',
          }),
          getDoubanCategories({ kind: 'tv', category: 'tv', type: 'tv' }),
          getDoubanCategories({ kind: 'tv', category: 'show', type: 'show' }),
        ]);

        if (moviesData.code === 200) {
          setHotMovies(moviesData.list);
        }

        if (tvShowsData.code === 200) {
          setHotTvShows(tvShowsData.list);
        }

        if (varietyShowsData.code === 200) {
          setHotVarietyShows(varietyShowsData.list);
        }
      } catch {
        // 静默处理错误
      } finally {
        setLoading(false);
      }
    };

    fetchDoubanData();
  }, []);

  const loadMoreMovies = async () => {
    if (loadingMore.movies || !hasMoreData.movies) return;

    setLoadingMore((prev) => ({ ...prev, movies: true }));
    try {
      const nextPage = moviePage + 1;
      const moviesData = await getDoubanCategories({
        kind: 'movie',
        category: '热门',
        type: '全部',
        pageStart: nextPage * 20,
        pageLimit: 20,
      });

      if (moviesData.code === 200 && moviesData.list.length > 0) {
        setHotMovies((prev) => [...prev, ...moviesData.list]);
        setMoviePage(nextPage);
        if (moviesData.list.length < 20) {
          setHasMoreData((prev) => ({ ...prev, movies: false }));
        }
      } else {
        setHasMoreData((prev) => ({ ...prev, movies: false }));
      }
    } catch {
      // 静默处理错误
    } finally {
      setLoadingMore((prev) => ({ ...prev, movies: false }));
    }
  };

  const loadMoreTvShows = async () => {
    if (loadingMore.tvShows || !hasMoreData.tvShows) return;

    setLoadingMore((prev) => ({ ...prev, tvShows: true }));
    try {
      const nextPage = tvShowPage + 1;
      const tvShowsData = await getDoubanCategories({
        kind: 'tv',
        category: 'tv',
        type: 'tv',
        pageStart: nextPage * 20,
        pageLimit: 20,
      });

      if (tvShowsData.code === 200 && tvShowsData.list.length > 0) {
        setHotTvShows((prev) => [...prev, ...tvShowsData.list]);
        setTvShowPage(nextPage);
        if (tvShowsData.list.length < 20) {
          setHasMoreData((prev) => ({ ...prev, tvShows: false }));
        }
      } else {
        setHasMoreData((prev) => ({ ...prev, tvShows: false }));
      }
    } catch {
      // 静默处理错误
    } finally {
      setLoadingMore((prev) => ({ ...prev, tvShows: false }));
    }
  };

  const loadMoreVarietyShows = async () => {
    if (loadingMore.varietyShows || !hasMoreData.varietyShows) return;

    setLoadingMore((prev) => ({ ...prev, varietyShows: true }));
    try {
      const nextPage = varietyShowPage + 1;
      const varietyShowsData = await getDoubanCategories({
        kind: 'tv',
        category: 'show',
        type: 'show',
        pageStart: nextPage * 20,
        pageLimit: 20,
      });

      if (varietyShowsData.code === 200 && varietyShowsData.list.length > 0) {
        setHotVarietyShows((prev) => [...prev, ...varietyShowsData.list]);
        setVarietyShowPage(nextPage);
        if (varietyShowsData.list.length < 20) {
          setHasMoreData((prev) => ({ ...prev, varietyShows: false }));
        }
      } else {
        setHasMoreData((prev) => ({ ...prev, varietyShows: false }));
      }
    } catch {
      // 静默处理错误
    } finally {
      setLoadingMore((prev) => ({ ...prev, varietyShows: false }));
    }
  };

  const updateFavoriteItems = async (allFavorites: Record<string, Favorite>) => {
    const allPlayRecords = await getAllPlayRecords();

    const sorted = Object.entries(allFavorites)
      .sort(([, a], [, b]) => b.save_time - a.save_time)
      .map(([key, fav]) => {
        const plusIndex = key.indexOf('+');
        const source = key.slice(0, plusIndex);
        const id = key.slice(plusIndex + 1);

        const playRecord = allPlayRecords[key];
        const currentEpisode = playRecord?.index;

        return {
          id,
          source,
          title: fav.title,
          year: fav.year,
          poster: fav.cover,
          episodes: fav.total_episodes,
          source_name: fav.source_name,
          currentEpisode,
          search_title: fav?.search_title,
        } as FavoriteItem;
      });
    setFavoriteItems(sorted);
  };

  useEffect(() => {
    if (activeTab !== 'favorites') return;

    const loadFavorites = async () => {
      const allFavorites = await getAllFavorites();
      await updateFavoriteItems(allFavorites);
    };

    loadFavorites();

    const unsubscribe = subscribeToDataUpdates(
      'favoritesUpdated',
      (newFavorites: Record<string, Favorite>) => {
        updateFavoriteItems(newFavorites);
      }
    );

    return unsubscribe;
  }, [activeTab]);

  const handleCloseAnnouncement = (text: string) => {
    setShowAnnouncement(false);
    localStorage.setItem('hasSeenAnnouncement', text);
  };

  const loadAvailableSources = async () => {
    try {
      const response = await fetch('/api/search/resources?t=' + Date.now(), {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          Expires: '0',
        },
      });
      const sources = await response.json();
      if (Array.isArray(sources)) {
        setAvailableSources(
          sources.map((source) => ({
            key: source.key,
            name: source.name,
          }))
        );
      }
    } catch {
      // ignore
    }
  };

  const loadSourceCategories = async (sourceKey: string) => {
    try {
      const response = await fetch(`/api/sources/${sourceKey}/categories`);
      const data = await response.json();

      if (data.categories && Array.isArray(data.categories)) {
        setSourceCategories(data.categories);
      }
      if (data.categoryTree && Array.isArray(data.categoryTree)) {
        setSourceCategoryTree(data.categoryTree);
      }
    } catch {
      setSourceCategories([]);
      setSourceCategoryTree([]);
    }
  };

  const loadSourceVideos = async (
    sourceKey: string,
    categoryId: string,
    page: number,
    append = false
  ) => {
    try {
      setSourceLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
      });
      if (categoryId && categoryId !== 'all') {
        params.append('category', categoryId);
      }

      const response = await fetch(`/api/sources/${sourceKey}/videos?${params}`);
      const data = await response.json();

      if (data.videos && Array.isArray(data.videos)) {
        if (append) {
          setSourceVideos((prev) => [...prev, ...data.videos]);
        } else {
          setSourceVideos(data.videos);
        }
        setSourcePagination(data.pagination);
        setSourcePage(page);
      }
    } catch {
      setSourceVideos([]);
    } finally {
      setSourceLoading(false);
    }
  };

  const searchInSource = async (
    sourceKey: string,
    query: string,
    categoryId?: string
  ) => {
    if (!query.trim()) {
      setIsSearchMode(false);
      setSourceSearchResults([]);
      return;
    }

    try {
      setSourceSearchLoading(true);
      setIsSearchMode(true);

      const params = new URLSearchParams({
        q: query.trim(),
        source: sourceKey,
      });

      if (categoryId && categoryId !== 'all') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const findCategoryName = (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          categories: any[],
          id: string
        ): string | null => {
          for (const category of categories) {
            if (category.id === id) {
              return category.name;
            }
            if (category.children) {
              const found = findCategoryName(category.children, id);
              if (found) return found;
            }
          }
          return null;
        };

        const categoryName = findCategoryName(sourceCategoryTree, categoryId);
        if (categoryName) {
          params.append('category', categoryName);
        }
      }

      const response = await fetch(`/api/search?${params.toString()}`);
      const data = await response.json();

      if (data.regular_results && Array.isArray(data.regular_results)) {
        setSourceSearchResults(data.regular_results);
      } else {
        setSourceSearchResults([]);
      }
    } catch {
      setSourceSearchResults([]);
    } finally {
      setSourceSearchLoading(false);
    }
  };

  const clearSourceSearch = () => {
    setSourceSearchQuery('');
    setSourceSearchResults([]);
    setIsSearchMode(false);
    if (selectedSource) {
      setSourceVideos([]);
      setSourcePage(1);
      loadSourceVideos(selectedSource, selectedCategory, 1);
    }
  };

  useEffect(() => {
    if (activeTab === 'sources') {
      loadAvailableSources();
    }

    const handleSourcesUpdate = () => {
      if (activeTab === 'sources') {
        loadAvailableSources();
      }
    };

    window.addEventListener('videoSourcesUpdated', handleSourcesUpdate);

    return () => {
      window.removeEventListener('videoSourcesUpdated', handleSourcesUpdate);
    };
  }, [activeTab]);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    if (!trimmed) {
      router.push('/search');
      return;
    }
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const renderSkeletonGrid = (count = 10) => (
    <PaginatedRow itemsPerPage={count}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className='w-full'>
          <div className='relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-slate-200 animate-pulse dark:bg-[#1a1f2e]' />
          <div className='mt-2.5 h-4 w-3/4 bg-slate-200 rounded animate-pulse dark:bg-[#1a1f2e]' />
        </div>
      ))}
    </PaginatedRow>
  );

  return (
    <PageLayout>
      <div className='space-y-8'>
        {/* 顶部工作台横幅 + Tab 切换 */}
        <section className='relative overflow-hidden rounded-2xl bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 p-5 sm:p-7 shadow-sm'>
          <div className='flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5'>
            <div className='space-y-2 max-w-2xl'>
              <div className='inline-flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'>
                <Sparkles className='w-3.5 h-3.5' />
                <span>{siteName} 影视聚合</span>
              </div>
              <h1 className='text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white'>
                发现你想看的每一部作品
              </h1>
              <p className='text-sm text-slate-500 dark:text-slate-400'>
                聚合全网影视资源站、豆瓣精选榜单与本地播放进度同步，支持快捷换源与片头片尾跳过。
              </p>
            </div>

            <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-3 lg:min-w-[380px]'>
              <form
                onSubmit={handleHeroSearchSubmit}
                className='relative flex-1'
              >
                <Search className='w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none' />
                <input
                  type='text'
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder='输入片名、剧集或关键词...'
                  className='w-full h-11 pl-10 pr-20 rounded-xl bg-slate-100/80 dark:bg-[#0b0d12] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/60 transition-all'
                />
                <button
                  type='submit'
                  className='absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors'
                >
                  搜索
                </button>
              </form>
            </div>
          </div>

          <div className='mt-6 pt-5 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-4'>
            <CapsuleSwitch
              options={[
                { label: '发现推荐', value: 'home' },
                { label: '我的收藏', value: 'favorites' },
                { label: '指定源浏览', value: 'sources' },
              ]}
              active={activeTab}
              onChange={(value) =>
                setActiveTab(value as 'home' | 'favorites' | 'sources')
              }
            />

            <div className='hidden sm:flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400'>
              <Link
                href='/douban?type=movie'
                className='hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1'
              >
                <Compass className='w-3.5 h-3.5' />
                <span>豆瓣片库</span>
              </Link>
              <Link
                href='/settings'
                className='hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors'
              >
                过滤设置
              </Link>
            </div>
          </div>
        </section>

        {/* 主内容区域 */}
        {activeTab === 'sources' ? (
          <div className='space-y-6'>
            <section className='bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4'>
              <div className='flex items-center gap-2.5'>
                <Layers className='w-5 h-5 text-emerald-500' />
                <h2 className='text-lg font-bold text-slate-900 dark:text-white'>
                  视频源与源内检索
                </h2>
              </div>

              <div className='flex flex-col sm:flex-row gap-3'>
                <select
                  value={selectedSource}
                  onChange={(e) => {
                    const newSource = e.target.value;
                    setSelectedSource(newSource);
                    setSelectedCategory('all');
                    setSourceVideos([]);
                    setSourcePage(1);
                    clearSourceSearch();
                    if (newSource) {
                      loadSourceCategories(newSource);
                      loadSourceVideos(newSource, 'all', 1);
                    } else {
                      setSourceCategories([]);
                      setSourceCategoryTree([]);
                    }
                  }}
                  className='sm:w-64 px-3.5 py-2.5 text-sm border border-slate-200 dark:border-white/10 rounded-xl bg-slate-50 dark:bg-[#0b0d12] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40'
                >
                  <option value=''>请选择视频源</option>
                  {availableSources.map((source) => (
                    <option key={source.key} value={source.key}>
                      {source.name}
                    </option>
                  ))}
                </select>

                {selectedSource && (
                  <div className='flex-1 relative'>
                    <input
                      type='text'
                      placeholder={`在 ${
                        availableSources.find((s) => s.key === selectedSource)
                          ?.name || '当前源'
                      } 中搜索...`}
                      value={sourceSearchQuery}
                      onChange={(e) => {
                        const newValue = e.target.value;
                        setSourceSearchQuery(newValue);
                        if (newValue === '') {
                          clearSourceSearch();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && sourceSearchQuery.trim()) {
                          searchInSource(
                            selectedSource,
                            sourceSearchQuery,
                            selectedCategory
                          );
                        }
                        if (e.key === 'Escape') {
                          clearSourceSearch();
                        }
                      }}
                      className='w-full px-3.5 py-2.5 pr-24 text-sm border border-slate-200 dark:border-white/10 rounded-xl bg-slate-50 dark:bg-[#0b0d12] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40'
                    />
                    <div className='absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1'>
                      {sourceSearchQuery && (
                        <button
                          type='button'
                          onClick={clearSourceSearch}
                          className='p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg'
                          title='清除搜索'
                        >
                          <X className='w-4 h-4' />
                        </button>
                      )}
                      <button
                        type='button'
                        onClick={() => {
                          if (sourceSearchQuery.trim()) {
                            searchInSource(
                              selectedSource,
                              sourceSearchQuery,
                              selectedCategory
                            );
                          }
                        }}
                        disabled={!sourceSearchQuery.trim() || sourceSearchLoading}
                        className='px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-400 text-white text-xs font-medium rounded-lg transition-colors'
                      >
                        {sourceSearchLoading ? '搜索中' : '搜索'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {selectedSource && (
                <div className='pt-2 border-t border-slate-200/70 dark:border-white/10'>
                  <HorizontalCategoryTree
                    categories={sourceCategoryTree}
                    selectedCategory={selectedCategory}
                    onCategorySelect={(categoryId) => {
                      setSelectedCategory(categoryId);
                      if (isSearchMode && sourceSearchQuery.trim()) {
                        searchInSource(
                          selectedSource,
                          sourceSearchQuery,
                          categoryId
                        );
                      } else {
                        setSourceVideos([]);
                        setSourcePage(1);
                        loadSourceVideos(selectedSource, categoryId, 1);
                      }
                    }}
                  />
                </div>
              )}
            </section>

            {selectedSource ? (
              <section className='space-y-4'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex items-center gap-2.5'>
                    <span className='w-1 h-5 rounded-full bg-emerald-500' />
                    <h3 className='text-lg font-bold text-slate-900 dark:text-white'>
                      {isSearchMode ? (
                        <>
                          搜索结果
                          <span className='ml-2 text-xs font-normal text-slate-500 dark:text-slate-400'>
                            “{sourceSearchQuery}” ({sourceSearchResults.length} 条)
                          </span>
                        </>
                      ) : (
                        <>
                          视频列表
                          {sourcePagination && (
                            <span className='ml-2 text-xs font-normal text-slate-500 dark:text-slate-400'>
                              共 {sourcePagination.total_count} 部
                            </span>
                          )}
                        </>
                      )}
                    </h3>
                  </div>

                  <div className='flex items-center gap-2'>
                    {isSearchMode && (
                      <button
                        onClick={clearSourceSearch}
                        className='px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-white/15 transition-colors'
                      >
                        返回分类浏览
                      </button>
                    )}
                    {!isSearchMode &&
                      sourcePagination &&
                      sourcePagination.total_pages > 1 && (
                        <div className='flex items-center gap-2 text-xs'>
                          <button
                            onClick={() => {
                              if (sourcePage > 1) {
                                loadSourceVideos(
                                  selectedSource,
                                  selectedCategory,
                                  sourcePage - 1
                                );
                              }
                            }}
                            disabled={sourcePage === 1}
                            className='px-3 py-1.5 rounded-lg bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:border-emerald-500/40 transition-colors'
                          >
                            上一页
                          </button>
                          <span className='text-slate-500 dark:text-slate-400 tabular-nums'>
                            {sourcePage} / {sourcePagination.total_pages}
                          </span>
                          <button
                            onClick={() => {
                              if (sourcePage < sourcePagination.total_pages) {
                                loadSourceVideos(
                                  selectedSource,
                                  selectedCategory,
                                  sourcePage + 1
                                );
                              }
                            }}
                            disabled={sourcePage === sourcePagination.total_pages}
                            className='px-3 py-1.5 rounded-lg bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:border-emerald-500/40 transition-colors'
                          >
                            下一页
                          </button>
                        </div>
                      )}
                  </div>
                </div>

                {isSearchMode ? (
                  sourceSearchLoading ? (
                    renderSkeletonGrid(20)
                  ) : sourceSearchResults.length > 0 ? (
                    <PaginatedRow itemsPerPage={20}>
                      {sourceSearchResults.map((video) => (
                        <div key={video.id} className='w-full'>
                          <VideoCard
                            {...video}
                            from='search'
                            type={
                              video.episodes && video.episodes.length > 1
                                ? 'tv'
                                : 'movie'
                            }
                          />
                        </div>
                      ))}
                    </PaginatedRow>
                  ) : (
                    <div className='rounded-2xl bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 py-14 text-center text-sm text-slate-500 dark:text-slate-400'>
                      未找到“{sourceSearchQuery}”的相关内容
                    </div>
                  )
                ) : sourceLoading ? (
                  renderSkeletonGrid(20)
                ) : sourceVideos.length > 0 ? (
                  <PaginatedRow
                    itemsPerPage={20}
                    currentPage={sourcePage}
                    onPageChange={(page) =>
                      loadSourceVideos(selectedSource, selectedCategory, page)
                    }
                    totalPages={sourcePagination?.total_pages}
                  >
                    {sourceVideos.map((video) => (
                      <div key={video.id} className='w-full'>
                        <VideoCard
                          {...video}
                          from='search'
                          type={
                            video.episodes && video.episodes.length > 1
                              ? 'tv'
                              : 'movie'
                          }
                        />
                      </div>
                    ))}
                  </PaginatedRow>
                ) : (
                  <div className='rounded-2xl bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 py-14 text-center text-sm text-slate-500 dark:text-slate-400'>
                    当前分类暂无视频内容
                  </div>
                )}
              </section>
            ) : (
              <div className='rounded-2xl bg-white dark:bg-[#131722] border border-dashed border-slate-300 dark:border-white/15 py-16 text-center'>
                <Layers className='w-10 h-10 text-slate-400 mx-auto mb-3' />
                <p className='text-sm font-medium text-slate-700 dark:text-slate-300'>
                  请先在上方选择一个视频源
                </p>
                <p className='text-xs text-slate-500 dark:text-slate-400 mt-1'>
                  支持按源内分类浏览或直接检索资源
                </p>
              </div>
            )}
          </div>
        ) : activeTab === 'favorites' ? (
          <section className='space-y-5'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2.5'>
                <span className='w-1 h-5 rounded-full bg-emerald-500' />
                <h2 className='text-lg sm:text-xl font-bold text-slate-900 dark:text-white'>
                  我的收藏
                </h2>
                {favoriteItems.length > 0 && (
                  <span className='text-xs text-slate-500 dark:text-slate-400 bg-slate-200/70 dark:bg-white/5 px-2 py-0.5 rounded-md'>
                    {favoriteItems.length}
                  </span>
                )}
              </div>
              {favoriteItems.length > 0 && (
                <button
                  className='inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors'
                  onClick={async () => {
                    await clearAllFavorites();
                    setFavoriteItems([]);
                  }}
                >
                  <Trash2 className='w-3.5 h-3.5' />
                  <span>清空收藏</span>
                </button>
              )}
            </div>

            {favoriteItems.length > 0 ? (
              <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5'>
                {favoriteItems.map((item) => (
                  <div key={item.id + item.source} className='w-full'>
                    <VideoCard
                      query={item.search_title}
                      {...item}
                      from='favorite'
                      type={item.episodes > 1 ? 'tv' : ''}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className='rounded-2xl bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 py-16 text-center'>
                <FolderHeart className='w-10 h-10 text-slate-400 mx-auto mb-3' />
                <p className='text-sm font-medium text-slate-700 dark:text-slate-300'>
                  收藏夹还是空的
                </p>
                <p className='text-xs text-slate-500 dark:text-slate-400 mt-1'>
                  在视频卡片或播放页点击心形图标即可收藏
                </p>
              </div>
            )}
          </section>
        ) : (
          <div className='space-y-10'>
            <ContinueWatching />

            {/* 热门电影 */}
            <section>
              <div className='mb-4 flex items-center justify-between'>
                <div className='flex items-center gap-2.5'>
                  <span className='w-1 h-5 rounded-full bg-emerald-500' />
                  <h2 className='text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight'>
                    热门电影
                  </h2>
                </div>
                <Link
                  href='/douban?type=movie'
                  className='inline-flex items-center text-xs sm:text-sm font-medium text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors'
                >
                  <span>查看更多</span>
                  <ChevronRight className='w-4 h-4 ml-0.5' />
                </Link>
              </div>
              {loading ? (
                renderSkeletonGrid(10)
              ) : (
                <PaginatedRow
                  itemsPerPage={10}
                  onLoadMore={loadMoreMovies}
                  hasMoreData={hasMoreData.movies}
                  isLoading={loadingMore.movies}
                >
                  {hotMovies.map((movie, index) => (
                    <div key={`${movie.id}-${index}`} className='w-full'>
                      <VideoCard
                        from='douban'
                        title={movie.title}
                        poster={movie.poster}
                        douban_id={movie.id}
                        rate={movie.rate}
                        year={movie.year}
                        type='movie'
                      />
                    </div>
                  ))}
                </PaginatedRow>
              )}
            </section>

            {/* 热门剧集 */}
            <section>
              <div className='mb-4 flex items-center justify-between'>
                <div className='flex items-center gap-2.5'>
                  <span className='w-1 h-5 rounded-full bg-emerald-500' />
                  <h2 className='text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight'>
                    热门剧集
                  </h2>
                </div>
                <Link
                  href='/douban?type=tv'
                  className='inline-flex items-center text-xs sm:text-sm font-medium text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors'
                >
                  <span>查看更多</span>
                  <ChevronRight className='w-4 h-4 ml-0.5' />
                </Link>
              </div>
              {loading ? (
                renderSkeletonGrid(10)
              ) : (
                <PaginatedRow
                  itemsPerPage={10}
                  onLoadMore={loadMoreTvShows}
                  hasMoreData={hasMoreData.tvShows}
                  isLoading={loadingMore.tvShows}
                >
                  {hotTvShows.map((show, index) => (
                    <div key={`${show.id}-${index}`} className='w-full'>
                      <VideoCard
                        from='douban'
                        title={show.title}
                        poster={show.poster}
                        douban_id={show.id}
                        rate={show.rate}
                        year={show.year}
                      />
                    </div>
                  ))}
                </PaginatedRow>
              )}
            </section>

            {/* 热门综艺 */}
            <section>
              <div className='mb-4 flex items-center justify-between'>
                <div className='flex items-center gap-2.5'>
                  <span className='w-1 h-5 rounded-full bg-emerald-500' />
                  <h2 className='text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight'>
                    热门综艺
                  </h2>
                </div>
                <Link
                  href='/douban?type=show'
                  className='inline-flex items-center text-xs sm:text-sm font-medium text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors'
                >
                  <span>查看更多</span>
                  <ChevronRight className='w-4 h-4 ml-0.5' />
                </Link>
              </div>
              {loading ? (
                renderSkeletonGrid(10)
              ) : (
                <PaginatedRow
                  itemsPerPage={10}
                  onLoadMore={loadMoreVarietyShows}
                  hasMoreData={hasMoreData.varietyShows}
                  isLoading={loadingMore.varietyShows}
                >
                  {hotVarietyShows.map((show, index) => (
                    <div key={`${show.id}-${index}`} className='w-full'>
                      <VideoCard
                        from='douban'
                        title={show.title}
                        poster={show.poster}
                        douban_id={show.id}
                        rate={show.rate}
                        year={show.year}
                      />
                    </div>
                  ))}
                </PaginatedRow>
              )}
            </section>
          </div>
        )}

        <footer className='pt-6 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400'>
          <span>{siteName}</span>
          <span>所有影视信息均来自第三方聚合接口</span>
        </footer>
      </div>

      {/* 公告弹窗 */}
      {announcement && showAnnouncement && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4'>
          <div className='w-full max-w-md rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 p-6 shadow-2xl'>
            <div className='flex justify-between items-center mb-4'>
              <h3 className='text-lg font-bold text-slate-900 dark:text-white'>
                站点公告
              </h3>
              <button
                onClick={() => handleCloseAnnouncement(announcement)}
                className='w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10 transition-colors'
                aria-label='关闭'
              >
                <X className='w-4 h-4' />
              </button>
            </div>
            <div className='mb-6 rounded-xl bg-slate-50 dark:bg-[#0b0d12] border border-slate-200/80 dark:border-white/10 p-4'>
              <p className='text-sm text-slate-600 dark:text-slate-300 leading-relaxed'>
                {announcement}
              </p>
            </div>
            <button
              onClick={() => handleCloseAnnouncement(announcement)}
              className='w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm text-white font-medium transition-colors'
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </PageLayout>
  );
}

export default function Home() {
  return (
    <Suspense>
      <HomeClient />
    </Suspense>
  );
}
