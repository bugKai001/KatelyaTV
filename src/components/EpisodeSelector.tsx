'use client';

/* eslint-disable @next/next/no-img-element */

import { ArrowUpDown, Search, Tv } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import { SearchResult } from '@/lib/types';
import { getVideoResolutionFromM3u8, processImageUrl } from '@/lib/utils';

interface VideoInfo {
  quality: string;
  loadSpeed: string;
  pingTime: number;
  hasError?: boolean;
}

interface EpisodeSelectorProps {
  totalEpisodes: number;
  episodesPerPage?: number;
  value?: number;
  onChange?: (episodeNumber: number) => void;
  onSourceChange?: (source: string, id: string, title: string) => void;
  currentSource?: string;
  currentId?: string;
  videoTitle?: string;
  videoYear?: string;
  availableSources?: SearchResult[];
  sourceSearchLoading?: boolean;
  sourceSearchError?: string | null;
  precomputedVideoInfo?: Map<string, VideoInfo>;
}

const EpisodeSelector: React.FC<EpisodeSelectorProps> = ({
  totalEpisodes,
  episodesPerPage = 10,
  value = 1,
  onChange,
  onSourceChange,
  currentSource,
  currentId,
  videoTitle,
  availableSources = [],
  sourceSearchLoading = false,
  sourceSearchError = null,
  precomputedVideoInfo,
}) => {
  const router = useRouter();
  const pageCount = Math.ceil(totalEpisodes / episodesPerPage);

  const [videoInfoMap, setVideoInfoMap] = useState<Map<string, VideoInfo>>(
    new Map()
  );
  const [attemptedSources, setAttemptedSources] = useState<Set<string>>(
    new Set()
  );

  const attemptedSourcesRef = useRef<Set<string>>(new Set());
  const videoInfoMapRef = useRef<Map<string, VideoInfo>>(new Map());

  useEffect(() => {
    attemptedSourcesRef.current = attemptedSources;
  }, [attemptedSources]);

  useEffect(() => {
    videoInfoMapRef.current = videoInfoMap;
  }, [videoInfoMap]);

  const [activeTab, setActiveTab] = useState<'episodes' | 'sources'>(
    totalEpisodes > 1 ? 'episodes' : 'sources'
  );

  const initialPage = Math.floor((value - 1) / episodesPerPage);
  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [descending, setDescending] = useState<boolean>(false);

  const getVideoInfo = useCallback(async (source: SearchResult) => {
    const sourceKey = `${source.source}-${source.id}`;

    if (attemptedSourcesRef.current.has(sourceKey)) {
      return;
    }

    if (!source.episodes || source.episodes.length === 0) {
      return;
    }
    const episodeUrl =
      source.episodes.length > 1 ? source.episodes[1] : source.episodes[0];

    setAttemptedSources((prev) => new Set(prev).add(sourceKey));

    try {
      const info = await getVideoResolutionFromM3u8(episodeUrl);
      setVideoInfoMap((prev) => new Map(prev).set(sourceKey, info));
    } catch {
      setVideoInfoMap((prev) =>
        new Map(prev).set(sourceKey, {
          quality: '错误',
          loadSpeed: '未知',
          pingTime: 0,
          hasError: true,
        })
      );
    }
  }, []);

  useEffect(() => {
    if (precomputedVideoInfo && precomputedVideoInfo.size > 0) {
      setVideoInfoMap((prev) => {
        const newMap = new Map(prev);
        precomputedVideoInfo.forEach((val, key) => {
          newMap.set(key, val);
        });
        return newMap;
      });

      setAttemptedSources((prev) => {
        const newSet = new Set(prev);
        precomputedVideoInfo.forEach((_, key) => {
          newSet.add(key);
        });
        return newSet;
      });
    }
  }, [precomputedVideoInfo]);

  useEffect(() => {
    if (activeTab === 'sources') {
      availableSources.forEach((source) => {
        const sourceKey = `${source.source}-${source.id}`;
        if (!attemptedSourcesRef.current.has(sourceKey)) {
          getVideoInfo(source);
        }
      });
    }
  }, [activeTab, availableSources, getVideoInfo]);

  const categoryContainerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (categoryContainerRef.current && buttonRefs.current[currentPage]) {
      const container = categoryContainerRef.current;
      const button = buttonRefs.current[currentPage];

      if (button) {
        const containerRect = container.getBoundingClientRect();
        const buttonRect = button.getBoundingClientRect();
        const scrollLeft = container.scrollLeft;

        if (buttonRect.left < containerRect.left) {
          container.scrollTo({
            left: scrollLeft - (containerRect.left - buttonRect.left) - 20,
            behavior: 'smooth',
          });
        } else if (buttonRect.right > containerRect.right) {
          container.scrollTo({
            left: scrollLeft + (buttonRect.right - containerRect.right) + 20,
            behavior: 'smooth',
          });
        }
      }
    }
  }, [currentPage]);

  const categories = Array.from({ length: pageCount }, (_, i) => {
    const start = i * episodesPerPage + 1;
    const end = Math.min(start + episodesPerPage - 1, totalEpisodes);
    return start === end ? `${start}` : `${start}-${end}`;
  });

  const handleSourceTabClick = () => {
    setActiveTab('sources');
  };

  const handleCategoryClick = useCallback((index: number) => {
    setCurrentPage(index);
  }, []);

  const handleEpisodeClick = useCallback(
    (episodeNumber: number) => {
      onChange?.(episodeNumber);
    },
    [onChange]
  );

  const handleSourceClick = useCallback(
    (source: SearchResult) => {
      onSourceChange?.(source.source, source.id, source.title);
    },
    [onSourceChange]
  );

  const currentStart = currentPage * episodesPerPage + 1;
  const currentEnd = Math.min(
    currentStart + episodesPerPage - 1,
    totalEpisodes
  );

  return (
    <div className='h-full rounded-2xl bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 flex flex-col overflow-hidden shadow-sm'>
      {/* 顶部 Tab 切换 */}
      <div className='flex border-b border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#0f131c] p-1 gap-1 flex-shrink-0'>
        {totalEpisodes > 1 && (
          <button
            type='button'
            onClick={() => setActiveTab('episodes')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
              activeTab === 'episodes'
                ? 'bg-white dark:bg-[#1e2436] text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            选集 ({totalEpisodes})
          </button>
        )}
        <button
          type='button'
          onClick={handleSourceTabClick}
          className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
            activeTab === 'sources'
              ? 'bg-white dark:bg-[#1e2436] text-emerald-600 dark:text-emerald-400 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          换源 ({availableSources.length})
        </button>
      </div>

      {/* 选集面板 */}
      {activeTab === 'episodes' && (
        <div className='flex flex-col flex-1 min-h-0'>
          <div className='flex items-center gap-2 px-3 py-2 border-b border-slate-200/80 dark:border-white/10 flex-shrink-0'>
            <div
              className='flex-1 overflow-x-auto scrollbar-hide'
              ref={categoryContainerRef}
            >
              <div className='flex gap-1.5 min-w-max'>
                {categories.map((label, idx) => {
                  const isActive = idx === currentPage;
                  return (
                    <button
                      key={label}
                      type='button'
                      ref={(el) => {
                        buttonRefs.current[idx] = el;
                      }}
                      onClick={() => handleCategoryClick(idx)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type='button'
              title={descending ? '切换为正序' : '切换为倒序'}
              className='flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-emerald-400 dark:hover:bg-white/10 transition-colors'
              onClick={() => setDescending((prev) => !prev)}
            >
              <ArrowUpDown className='w-3.5 h-3.5' />
            </button>
          </div>

          <div className='flex-1 overflow-y-auto p-3'>
            <div className='grid grid-cols-5 gap-2'>
              {(() => {
                const len = currentEnd - currentStart + 1;
                const episodes = Array.from({ length: len }, (_, i) =>
                  descending ? currentEnd - i : currentStart + i
                );
                return episodes;
              })().map((episodeNumber) => {
                const isActive = episodeNumber === value;
                return (
                  <button
                    key={episodeNumber}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleEpisodeClick(episodeNumber);
                    }}
                    className={`w-full h-9 flex items-center justify-center text-xs sm:text-sm font-medium rounded-lg transition-all cursor-pointer tabular-nums ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#1a1f2e] dark:text-slate-300 dark:hover:bg-white/10 border border-slate-200/70 dark:border-white/5'
                    }`}
                    type='button'
                  >
                    {episodeNumber}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 换源面板 */}
      {activeTab === 'sources' && (
        <div className='flex flex-col flex-1 min-h-0 p-3'>
          {sourceSearchLoading && (
            <div className='flex items-center justify-center py-10 text-sm text-slate-500 dark:text-slate-400 gap-2'>
              <div className='animate-spin rounded-full h-5 w-5 border-2 border-emerald-500 border-t-transparent' />
              <span>搜索可用源中...</span>
            </div>
          )}

          {sourceSearchError && (
            <div className='flex items-center justify-center py-10 text-center'>
              <p className='text-sm text-rose-600 dark:text-rose-400'>
                {sourceSearchError}
              </p>
            </div>
          )}

          {!sourceSearchLoading &&
            !sourceSearchError &&
            availableSources.length === 0 && (
              <div className='flex flex-col items-center justify-center py-10 text-center text-slate-500 dark:text-slate-400'>
                <Tv className='w-8 h-8 mb-2 opacity-50' />
                <p className='text-sm'>暂无可用换源</p>
              </div>
            )}

          {!sourceSearchLoading &&
            !sourceSearchError &&
            availableSources.length > 0 && (
              <div className='flex-1 overflow-y-auto space-y-2 pr-0.5'>
                {[...availableSources]
                  .sort((a, b) => {
                    const aIsCurrent =
                      a.source?.toString() === currentSource?.toString() &&
                      a.id?.toString() === currentId?.toString();
                    const bIsCurrent =
                      b.source?.toString() === currentSource?.toString() &&
                      b.id?.toString() === currentId?.toString();
                    if (aIsCurrent && !bIsCurrent) return -1;
                    if (!aIsCurrent && bIsCurrent) return 1;
                    return 0;
                  })
                  .map((source) => {
                    const isCurrentSource =
                      source.source?.toString() === currentSource?.toString() &&
                      source.id?.toString() === currentId?.toString();
                    const sourceKey = `${source.source}-${source.id}`;
                    const videoInfo = videoInfoMap.get(sourceKey);

                    return (
                      <div
                        key={sourceKey}
                        onClick={() =>
                          !isCurrentSource && handleSourceClick(source)
                        }
                        className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors select-none ${
                          isCurrentSource
                            ? 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/40'
                            : 'bg-slate-50 dark:bg-[#0f131c] border-slate-200/70 dark:border-white/10 hover:border-emerald-500/40 cursor-pointer'
                        }`}
                      >
                        <div className='flex-shrink-0 w-11 h-16 bg-slate-200 dark:bg-[#1a1f2e] rounded-lg overflow-hidden'>
                          {source.episodes && source.episodes.length > 0 && (
                            <img
                              src={processImageUrl(source.poster)}
                              alt={source.title}
                              className='w-full h-full object-cover'
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                              }}
                            />
                          )}
                        </div>

                        <div className='flex-1 min-w-0 space-y-1.5'>
                          <div className='flex items-center justify-between gap-2'>
                            <h3
                              title={source.title}
                              className='font-medium text-xs sm:text-sm truncate text-slate-900 dark:text-white'
                            >
                              {source.title}
                            </h3>
                            {videoInfo && videoInfo.quality !== '未知' && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[11px] font-medium flex-shrink-0 ${
                                  videoInfo.hasError
                                    ? 'bg-rose-500/10 text-rose-500'
                                    : ['4K', '2K'].includes(videoInfo.quality)
                                    ? 'bg-amber-500/15 text-amber-500'
                                    : ['1080p', '720p'].includes(
                                        videoInfo.quality
                                      )
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : 'bg-slate-500/15 text-slate-400'
                                }`}
                              >
                                {videoInfo.hasError
                                  ? '检测失败'
                                  : videoInfo.quality}
                              </span>
                            )}
                          </div>

                          <div className='flex items-center justify-between gap-2 text-xs'>
                            <span className='px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300 truncate'>
                              {source.source_name}
                            </span>
                            {source.episodes.length > 1 && (
                              <span className='text-slate-500 dark:text-slate-400 flex-shrink-0'>
                                {source.episodes.length} 集
                              </span>
                            )}
                          </div>

                          {videoInfo && (
                            <div className='text-[11px] flex items-center gap-3'>
                              {!videoInfo.hasError ? (
                                <>
                                  <span className='text-emerald-600 dark:text-emerald-400 font-medium'>
                                    {videoInfo.loadSpeed}
                                  </span>
                                  <span className='text-amber-600 dark:text-amber-400 font-medium'>
                                    {videoInfo.pingTime}ms
                                  </span>
                                </>
                              ) : (
                                <span className='text-rose-500'>
                                  无测速数据
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                <div className='pt-2 border-t border-slate-200/80 dark:border-white/10'>
                  <button
                    type='button'
                    onClick={() => {
                      if (videoTitle) {
                        router.push(
                          `/search?q=${encodeURIComponent(videoTitle)}`
                        );
                      }
                    }}
                    className='w-full py-2 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5'
                  >
                    <Search className='w-3.5 h-3.5' />
                    <span>影片匹配有误？点击去搜索</span>
                  </button>
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default EpisodeSelector;
