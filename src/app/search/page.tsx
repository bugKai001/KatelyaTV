/* eslint-disable react-hooks/exhaustive-deps, @typescript-eslint/no-explicit-any */
'use client';

import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  History,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import {
  addSearchHistory,
  clearSearchHistory,
  deleteSearchHistory,
  getSearchHistory,
} from '@/lib/db.client';
import { SearchResult } from '@/lib/types';

import PageLayout from '@/components/PageLayout';
import VideoCard from '@/components/VideoCard';

function SearchPageClient() {
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  const [selectedSource, setSelectedSource] = useState<string>('');
  const [availableSources, setAvailableSources] = useState<
    Array<{ key: string; name: string }>
  >([]);

  const [showSourceDropdown, setShowSourceDropdown] = useState(false);

  const [groupedResults, setGroupedResults] = useState<{
    regular: SearchResult[];
    adult: SearchResult[];
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'regular' | 'adult'>('regular');

  const getDefaultAggregate = () => {
    if (typeof window !== 'undefined') {
      const userSetting = localStorage.getItem('defaultAggregateSearch');
      if (userSetting !== null) {
        return JSON.parse(userSetting);
      }
    }
    return true;
  };

  const [viewMode, setViewMode] = useState<'agg' | 'all'>(() => {
    return getDefaultAggregate() ? 'agg' : 'all';
  });

  const aggregateResults = (results: SearchResult[]) => {
    const map = new Map<string, SearchResult[]>();
    results.forEach((item) => {
      const key = `${item.title.replaceAll(' ', '')}-${
        item.year || 'unknown'
      }-${item.episodes.length === 1 ? 'movie' : 'tv'}`;
      const arr = map.get(key) || [];
      arr.push(item);
      map.set(key, arr);
    });
    return Array.from(map.entries()).sort((a, b) => {
      const aExactMatch = a[1][0].title
        .replaceAll(' ', '')
        .includes(searchQuery.trim().replaceAll(' ', ''));
      const bExactMatch = b[1][0].title
        .replaceAll(' ', '')
        .includes(searchQuery.trim().replaceAll(' ', ''));

      if (aExactMatch && !bExactMatch) return -1;
      if (!aExactMatch && bExactMatch) return 1;

      if (a[1][0].year === b[1][0].year) {
        return a[0].localeCompare(b[0]);
      }
      const aYear = a[1][0].year;
      const bYear = b[1][0].year;

      if (aYear === 'unknown' && bYear === 'unknown') {
        return 0;
      }
      if (aYear === 'unknown') {
        return 1;
      }
      if (bYear === 'unknown') {
        return -1;
      }
      return aYear > bYear ? -1 : 1;
    });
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

  const handleSourceToggle = (sourceKey: string) => {
    setSelectedSource(sourceKey);
    setShowSourceDropdown(false);
    if (searchQuery.trim()) {
      const trimmed = searchQuery.trim();
      fetchSearchResults(trimmed, sourceKey);
    }
  };

  const getSelectedSourcesText = () => {
    return selectedSource
      ? availableSources.find((s) => s.key === selectedSource)?.name || '全部源'
      : '全部源';
  };

  useEffect(() => {
    !searchParams.get('q') && document.getElementById('searchInput')?.focus();
    getSearchHistory().then(setSearchHistory);
    loadAvailableSources();

    const handleSourcesUpdate = () => {
      loadAvailableSources();
    };
    window.addEventListener('videoSourcesUpdated', handleSourcesUpdate);

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.source-dropdown')) {
        setShowSourceDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    const handleScroll = () => {
      const scrollTop =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      setShowBackToTop(scrollTop > 360);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    const unsubscribeHistory = () => {
      window.removeEventListener('searchHistoryUpdated', refreshHistory);
    };
    const refreshHistory = () => {
      getSearchHistory().then(setSearchHistory);
    };
    window.addEventListener('searchHistoryUpdated', refreshHistory);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('videoSourcesUpdated', handleSourcesUpdate);
      window.removeEventListener('scroll', handleScroll);
      unsubscribeHistory();
    };
  }, []);

  useEffect(() => {
    const query = searchParams.get('q');
    const source = searchParams.get('source') || '';

    setSelectedSource(source);

    if (query) {
      setSearchQuery(query);
      fetchSearchResults(query, source);
      addSearchHistory(query);
    } else {
      setShowResults(false);
    }
  }, [searchParams]);

  const fetchSearchResults = async (query: string, overrideSource?: string) => {
    try {
      setIsLoading(true);
      const timestamp = Date.now();
      let searchUrl = `/api/search?q=${encodeURIComponent(
        query.trim()
      )}&t=${timestamp}`;

      const sourceToUse =
        overrideSource !== undefined ? overrideSource : selectedSource;
      if (sourceToUse && sourceToUse !== '') {
        searchUrl += `&source=${encodeURIComponent(sourceToUse)}`;
      }

      const response = await fetch(searchUrl, {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      });
      const data = await response.json();

      if (data.regular_results || data.adult_results) {
        const allResults = [
          ...(data.regular_results || []),
          ...(data.adult_results || []),
        ];
        setGroupedResults({
          regular: data.regular_results || [],
          adult: data.adult_results || [],
        });
        setSearchResults(allResults);
      } else if (data.grouped) {
        const allResults = [...(data.regular || []), ...(data.adult || [])];
        setGroupedResults({
          regular: data.regular || [],
          adult: data.adult || [],
        });
        setSearchResults(allResults);
      } else {
        const allResults = data.results || [];
        setGroupedResults(null);
        setSearchResults(allResults);
      }

      setActiveTab('regular');
      setShowResults(true);
    } catch {
      setGroupedResults(null);
      setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim().replace(/\s+/g, ' ');
    if (!trimmed) return;

    setSearchQuery(trimmed);
    setIsLoading(true);
    setShowResults(true);

    const params = new URLSearchParams({ q: trimmed });
    if (selectedSource) {
      params.set('source', selectedSource);
    }
    router.push(`/search?${params.toString()}`);
    fetchSearchResults(trimmed);
    addSearchHistory(trimmed);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredResults = (() => {
    let list = searchResults;
    if (groupedResults && groupedResults.adult.length > 0) {
      list =
        activeTab === 'adult' ? groupedResults.adult : groupedResults.regular;
    }
    if (selectedSource && selectedSource !== '') {
      list = list.filter((item) => item.source === selectedSource);
    }
    return list;
  })();

  const aggregatedList =
    viewMode === 'agg' ? aggregateResults(filteredResults) : [];

  return (
    <PageLayout activePath='/search'>
      <div className='space-y-8 mb-10'>
        {/* 搜索框区域 */}
        <section className='bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-6 shadow-sm'>
          <form onSubmit={handleSearch} className='max-w-3xl mx-auto space-y-3'>
            <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-3'>
              {/* 视频源选择器 */}
              {availableSources.length > 0 && (
                <div className='relative source-dropdown flex-shrink-0'>
                  <button
                    type='button'
                    onClick={() => setShowSourceDropdown(!showSourceDropdown)}
                    className='w-full sm:w-auto min-w-[140px] h-11 flex items-center justify-between gap-2 px-3.5 text-sm rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0b0d12] text-slate-800 dark:text-slate-200 hover:border-emerald-500/40 transition-colors'
                  >
                    <span className='truncate font-medium'>
                      {getSelectedSourcesText()}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 flex-shrink-0 ${
                        showSourceDropdown ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showSourceDropdown && (
                    <div className='absolute top-full left-0 mt-2 w-64 max-h-80 overflow-hidden bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl z-30'>
                      <div className='max-h-72 overflow-y-auto p-1.5 space-y-0.5'>
                        <button
                          type='button'
                          onClick={() => {
                            setSelectedSource('');
                            setShowSourceDropdown(false);
                            if (searchQuery.trim()) {
                              fetchSearchResults(searchQuery.trim(), '');
                            }
                          }}
                          className={`w-full text-left px-3 py-2 text-sm rounded-lg flex items-center justify-between transition-colors ${
                            selectedSource === ''
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <span className='flex items-center gap-2'>
                            <Check
                              className={`w-3.5 h-3.5 ${
                                selectedSource === ''
                                  ? 'opacity-100'
                                  : 'opacity-0'
                              }`}
                            />
                            <span>全部视频源</span>
                          </span>
                          <span className='text-xs text-slate-400 tabular-nums'>
                            {availableSources.length}
                          </span>
                        </button>

                        {availableSources.map((source) => {
                          const isSelected = selectedSource === source.key;
                          return (
                            <button
                              key={source.key}
                              type='button'
                              onClick={() => handleSourceToggle(source.key)}
                              className={`w-full text-left px-3 py-2 text-sm rounded-lg flex items-center gap-2 transition-colors ${
                                isSelected
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                              }`}
                            >
                              <Check
                                className={`w-3.5 h-3.5 flex-shrink-0 ${
                                  isSelected ? 'opacity-100' : 'opacity-0'
                                }`}
                              />
                              <span className='truncate'>{source.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 搜索输入 */}
              <div className='relative flex-1'>
                <Search className='absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none' />
                <input
                  id='searchInput'
                  type='text'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='搜索电影、电视剧、综艺或动漫...'
                  className='w-full h-11 pl-10 pr-24 rounded-xl bg-slate-50 dark:bg-[#0b0d12] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/60 border border-slate-200 dark:border-white/10 transition-all'
                />
                {searchQuery && (
                  <button
                    type='button'
                    onClick={() => setSearchQuery('')}
                    aria-label='清空搜索词'
                    className='absolute right-16 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  >
                    <X className='w-3.5 h-3.5' />
                  </button>
                )}
                <button
                  type='submit'
                  className='absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors'
                >
                  搜索
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* 结果 / 历史 */}
        {isLoading ? (
          <section className='space-y-4'>
            <div className='flex items-center justify-between'>
              <div className='h-6 w-32 rounded bg-slate-200 dark:bg-[#1a1f2e] animate-pulse' />
              <div className='h-6 w-20 rounded bg-slate-200 dark:bg-[#1a1f2e] animate-pulse' />
            </div>
            <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5'>
              {Array.from({ length: 10 }).map((_, index) => (
                <div key={index} className='w-full'>
                  <div className='aspect-[2/3] w-full rounded-xl bg-slate-200 dark:bg-[#1a1f2e] animate-pulse' />
                  <div className='mt-2.5 h-4 w-3/4 rounded bg-slate-200 dark:bg-[#1a1f2e] animate-pulse' />
                </div>
              ))}
            </div>
          </section>
        ) : showResults ? (
          <section className='space-y-5'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-2.5'>
                <span className='w-1 h-5 rounded-full bg-emerald-500' />
                <h2 className='text-lg sm:text-xl font-bold text-slate-900 dark:text-white'>
                  搜索结果
                </h2>
                <span className='text-xs text-slate-500 dark:text-slate-400 bg-slate-200/70 dark:bg-white/5 px-2 py-0.5 rounded-md tabular-nums'>
                  {viewMode === 'agg'
                    ? `${aggregatedList.length} 组`
                    : `${filteredResults.length} 条`}
                </span>
              </div>

              <label className='inline-flex items-center gap-2.5 cursor-pointer select-none px-3 py-1.5 rounded-xl bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10'>
                <span className='text-xs font-medium text-slate-700 dark:text-slate-300'>
                  按片名聚合
                </span>
                <div className='relative'>
                  <input
                    type='checkbox'
                    className='sr-only peer'
                    checked={viewMode === 'agg'}
                    onChange={() =>
                      setViewMode(viewMode === 'agg' ? 'all' : 'agg')
                    }
                  />
                  <div className='w-9 h-5 bg-slate-300 rounded-full peer-checked:bg-emerald-500 transition-colors dark:bg-slate-700' />
                  <div className='absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-4' />
                </div>
              </label>
            </div>

            {groupedResults && groupedResults.adult.length > 0 && (
              <div className='space-y-3'>
                <div className='inline-flex p-1 bg-slate-200/80 dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-xl'>
                  <button
                    onClick={() => setActiveTab('regular')}
                    className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      activeTab === 'regular'
                        ? 'bg-white dark:bg-[#1e2436] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    常规结果 ({groupedResults.regular.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('adult')}
                    className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      activeTab === 'adult'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    成人内容 ({groupedResults.adult.length})
                  </button>
                </div>

                {activeTab === 'adult' && (
                  <div className='flex items-center gap-2.5 p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl text-xs sm:text-sm text-rose-700 dark:text-rose-300'>
                    <AlertTriangle className='w-4 h-4 flex-shrink-0' />
                    <span>
                      以下内容来自成人资源站，仅对已关闭成人过滤的登录账户展示，请确认已年满 18 周岁。
                    </span>
                  </div>
                )}
              </div>
            )}

            {filteredResults.length === 0 ? (
              <div className='rounded-2xl bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 py-16 text-center'>
                <Search className='w-10 h-10 text-slate-400 mx-auto mb-3' />
                <p className='text-sm font-medium text-slate-700 dark:text-slate-300'>
                  {selectedSource
                    ? `在 "${
                        availableSources.find((s) => s.key === selectedSource)
                          ?.name || selectedSource
                      }" 中未找到相关结果`
                    : '未找到相关结果'}
                </p>
                <p className='text-xs text-slate-500 dark:text-slate-400 mt-1'>
                  可以尝试缩短关键词或切换为“全部源”检索
                </p>
              </div>
            ) : (
              <div
                key={`search-results-${viewMode}-${activeTab}`}
                className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5'
              >
                {viewMode === 'agg'
                  ? aggregatedList.map(([mapKey, group]) => (
                      <div key={`agg-${mapKey}`} className='w-full'>
                        <VideoCard
                          from='search'
                          items={group}
                          query={
                            searchQuery.trim() !== group[0].title
                              ? searchQuery.trim()
                              : ''
                          }
                        />
                      </div>
                    ))
                  : filteredResults.map((item) => (
                      <div
                        key={`all-${item.source}-${item.id}`}
                        className='w-full'
                      >
                        <VideoCard
                          id={item.id}
                          title={item.title}
                          poster={item.poster}
                          episodes={item.episodes.length}
                          source={item.source}
                          source_name={item.source_name}
                          douban_id={item.douban_id?.toString()}
                          query={
                            searchQuery.trim() !== item.title
                              ? searchQuery.trim()
                              : ''
                          }
                          year={item.year}
                          from='search'
                          type={item.episodes.length > 1 ? 'tv' : 'movie'}
                        />
                      </div>
                    ))}
              </div>
            )}
          </section>
        ) : searchHistory.length > 0 ? (
          <section className='bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4'>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <History className='w-4 h-4 text-emerald-500' />
                <h2 className='text-base font-bold text-slate-900 dark:text-white'>
                  搜索历史
                </h2>
              </div>
              <button
                onClick={() => {
                  clearSearchHistory();
                  setSearchHistory([]);
                }}
                className='inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors'
              >
                <Trash2 className='w-3.5 h-3.5' />
                <span>清空</span>
              </button>
            </div>
            <div className='flex flex-wrap gap-2'>
              {searchHistory.map((item) => (
                <div
                  key={item}
                  className='group inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#1a1f2e] border border-slate-200/70 dark:border-white/10 hover:border-emerald-500/40 transition-colors'
                >
                  <button
                    onClick={() => {
                      setSearchQuery(item);
                      const params = new URLSearchParams({ q: item.trim() });
                      if (selectedSource) {
                        params.set('source', selectedSource);
                      }
                      router.push(`/search?${params.toString()}`);
                    }}
                    className='px-3 py-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors'
                  >
                    {item}
                  </button>
                  <button
                    aria-label='删除搜索历史'
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      deleteSearchHistory(item);
                      setSearchHistory((prev) =>
                        prev.filter((entry) => entry !== item)
                      );
                    }}
                    className='pr-2 pl-0.5 py-1.5 text-slate-400 hover:text-rose-500 transition-colors'
                  >
                    <X className='w-3.5 h-3.5' />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <div className='rounded-2xl bg-white dark:bg-[#131722] border border-dashed border-slate-300 dark:border-white/15 py-16 text-center'>
            <Search className='w-10 h-10 text-slate-400 mx-auto mb-3' />
            <p className='text-sm font-medium text-slate-700 dark:text-slate-300'>
              输入关键词开始聚合搜索
            </p>
            <p className='text-xs text-slate-500 dark:text-slate-400 mt-1'>
              支持限定单个视频源，或同时聚合所有已启用资源站
            </p>
          </div>
        )}
      </div>

      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 md:bottom-6 right-6 z-[500] w-11 h-11 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full shadow-lg border border-white/15 transition-all duration-200 flex items-center justify-center ${
          showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label='返回顶部'
      >
        <ChevronUp className='w-5 h-5' />
      </button>
    </PageLayout>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchPageClient />
    </Suspense>
  );
}
