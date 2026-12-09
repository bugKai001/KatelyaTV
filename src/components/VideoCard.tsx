import { CheckCircle, Heart, Link as LinkIcon, Play } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  type Favorite,
  deleteFavorite,
  deletePlayRecord,
  generateStorageKey,
  isFavorited,
  saveFavorite,
  subscribeToDataUpdates,
} from '@/lib/db.client';
import { SearchResult } from '@/lib/types';
import { processImageUrl } from '@/lib/utils';

import { ImagePlaceholder } from '@/components/ImagePlaceholder';

interface VideoCardProps {
  id?: string;
  source?: string;
  title?: string;
  query?: string;
  poster?: string;
  episodes?: number;
  source_name?: string;
  progress?: number;
  year?: string;
  from: 'playrecord' | 'favorite' | 'search' | 'douban';
  currentEpisode?: number;
  douban_id?: string;
  onDelete?: () => void;
  rate?: string;
  items?: SearchResult[];
  type?: string;
}

export default function VideoCard({
  id,
  title = '',
  query = '',
  poster = '',
  episodes,
  source,
  source_name,
  progress = 0,
  year,
  from,
  currentEpisode,
  douban_id,
  onDelete,
  rate,
  items,
  type = '',
}: VideoCardProps) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isAggregate = from === 'search' && !!items?.length;

  const aggregateData = useMemo(() => {
    if (!isAggregate || !items) return null;
    const countMap = new Map<string | number, number>();
    const episodeCountMap = new Map<number, number>();
    items.forEach((item) => {
      if (item.douban_id && item.douban_id !== 0) {
        countMap.set(item.douban_id, (countMap.get(item.douban_id) || 0) + 1);
      }
      const len = item.episodes?.length || 0;
      if (len > 0) {
        episodeCountMap.set(len, (episodeCountMap.get(len) || 0) + 1);
      }
    });

    const getMostFrequent = <T extends string | number>(
      map: Map<T, number>
    ) => {
      let maxCount = 0;
      let result: T | undefined;
      map.forEach((cnt, key) => {
        if (cnt > maxCount) {
          maxCount = cnt;
          result = key;
        }
      });
      return result;
    };

    return {
      first: items[0],
      mostFrequentDoubanId: getMostFrequent(countMap),
      mostFrequentEpisodes: getMostFrequent(episodeCountMap) || 0,
    };
  }, [isAggregate, items]);

  const actualTitle = aggregateData?.first.title ?? title;
  const actualPoster = aggregateData?.first.poster ?? poster;
  const actualSource = aggregateData?.first.source ?? source;
  const actualSourceName = aggregateData?.first.source_name ?? source_name;
  const actualId = aggregateData?.first.id ?? id;
  const actualDoubanId = String(
    aggregateData?.mostFrequentDoubanId ?? douban_id ?? ''
  );
  const actualEpisodes = aggregateData?.mostFrequentEpisodes ?? episodes;
  const actualYear = aggregateData?.first.year ?? year;
  const actualQuery = query || '';
  const actualSearchType = isAggregate
    ? aggregateData?.first.episodes?.length === 1
      ? 'movie'
      : 'tv'
    : type;

  useEffect(() => {
    if (from === 'douban' || !actualSource || !actualId) return;

    const fetchFavoriteStatus = async () => {
      try {
        const fav = await isFavorited(actualSource, actualId);
        setFavorited(fav);
      } catch {
        // ignore
      }
    };

    fetchFavoriteStatus();

    const storageKey = generateStorageKey(actualSource, actualId);
    const unsubscribe = subscribeToDataUpdates(
      'favoritesUpdated',
      (newFavorites: Record<string, Favorite>) => {
        const isNowFavorited = !!newFavorites[storageKey];
        setFavorited(isNowFavorited);
      }
    );

    return unsubscribe;
  }, [from, actualSource, actualId]);

  const handleToggleFavorite = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (from === 'douban' || !actualSource || !actualId) return;
      if (favorited) {
        await deleteFavorite(actualSource, actualId);
        setFavorited(false);
      } else {
        await saveFavorite(actualSource, actualId, {
          title: actualTitle,
          source_name: actualSourceName || '',
          year: actualYear || '',
          cover: actualPoster,
          total_episodes: actualEpisodes ?? 1,
          save_time: Date.now(),
        });
        setFavorited(true);
      }
    },
    [
      from,
      actualSource,
      actualId,
      actualTitle,
      actualSourceName,
      actualYear,
      actualPoster,
      actualEpisodes,
      favorited,
    ]
  );

  const handleDeleteRecord = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (from !== 'playrecord' || !actualSource || !actualId) return;
      await deletePlayRecord(actualSource, actualId);
      onDelete?.();
    },
    [from, actualSource, actualId, onDelete]
  );

  const handleClick = useCallback(() => {
    if (from === 'douban') {
      router.push(
        `/play?title=${encodeURIComponent(actualTitle.trim())}${
          actualYear ? `&year=${actualYear}` : ''
        }${actualSearchType ? `&stype=${actualSearchType}` : ''}`
      );
    } else if (actualSource && actualId) {
      router.push(
        `/play?source=${actualSource}&id=${actualId}&title=${encodeURIComponent(
          actualTitle
        )}${actualYear ? `&year=${actualYear}` : ''}${
          isAggregate ? '&prefer=true' : ''
        }${
          actualQuery ? `&stitle=${encodeURIComponent(actualQuery.trim())}` : ''
        }${actualSearchType ? `&stype=${actualSearchType}` : ''}`
      );
    }
  }, [
    from,
    actualSource,
    actualId,
    router,
    actualTitle,
    actualYear,
    isAggregate,
    actualQuery,
    actualSearchType,
  ]);

  const config = useMemo(() => {
    const configs = {
      playrecord: {
        showSourceName: true,
        showProgress: true,
        showPlayButton: true,
        showHeart: true,
        showCheckCircle: true,
        showDoubanLink: false,
        showRating: false,
      },
      favorite: {
        showSourceName: true,
        showProgress: false,
        showPlayButton: true,
        showHeart: true,
        showCheckCircle: false,
        showDoubanLink: false,
        showRating: false,
      },
      search: {
        showSourceName: true,
        showProgress: false,
        showPlayButton: true,
        showHeart: !isAggregate,
        showCheckCircle: false,
        showDoubanLink: !!actualDoubanId && actualDoubanId !== '0',
        showRating: false,
      },
      douban: {
        showSourceName: false,
        showProgress: false,
        showPlayButton: true,
        showHeart: false,
        showCheckCircle: false,
        showDoubanLink: !!actualDoubanId && actualDoubanId !== '0',
        showRating: !!rate,
      },
    };
    return configs[from] || configs.search;
  }, [from, isAggregate, actualDoubanId, rate]);

  const badgeSourceLabel = isAggregate
    ? `${items?.length} 源`
    : actualSourceName || actualSource || '未知来源';

  return (
    <div
      className='group relative w-full cursor-pointer select-none'
      onClick={handleClick}
    >
      {/* 海报容器 */}
      <div className='relative aspect-[2/3] overflow-hidden rounded-xl bg-slate-200 dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 shadow-sm group-hover:shadow-xl group-hover:border-emerald-500/40 transition-all duration-300'>
        {!isLoading && <ImagePlaceholder aspectRatio='aspect-[2/3]' />}
        <Image
          src={processImageUrl(actualPoster)}
          alt={actualTitle}
          fill
          className='object-cover transition-transform duration-500 ease-out group-hover:scale-105'
          referrerPolicy='no-referrer'
          onLoadingComplete={() => setIsLoading(true)}
        />

        {/* 渐隐暗角遮罩 */}
        <div className='absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30 opacity-0 transition-opacity duration-300 group-hover:opacity-100' />

        {/* 居中播放图标 */}
        {config.showPlayButton && (
          <div className='absolute inset-0 flex items-center justify-center opacity-0 scale-90 transition-all duration-200 group-hover:opacity-100 group-hover:scale-100'>
            <div className='w-11 h-11 rounded-full bg-emerald-500/95 text-white shadow-lg flex items-center justify-center backdrop-blur-sm'>
              <Play className='w-5 h-5 fill-current ml-0.5' />
            </div>
          </div>
        )}

        {/* 右下角快捷操作 */}
        {(config.showHeart || config.showCheckCircle) && (
          <div className='absolute bottom-2.5 right-2.5 flex gap-1.5 opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0'>
            {config.showCheckCircle && (
              <button
                type='button'
                onClick={handleDeleteRecord}
                title='标记已看完 / 移除记录'
                className='w-7 h-7 rounded-full bg-black/70 hover:bg-emerald-600 text-white flex items-center justify-center backdrop-blur-sm border border-white/15 transition-colors'
              >
                <CheckCircle size={14} />
              </button>
            )}
            {config.showHeart && (
              <button
                type='button'
                onClick={handleToggleFavorite}
                title={favorited ? '取消收藏' : '加入收藏'}
                className='w-7 h-7 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm border border-white/15 transition-colors'
              >
                <Heart
                  size={14}
                  className={
                    favorited
                      ? 'fill-rose-500 stroke-rose-500'
                      : 'fill-transparent stroke-white'
                  }
                />
              </button>
            )}
          </div>
        )}

        {/* 左上角来源徽章 */}
        {from === 'search' && (
          <div className='absolute top-2 left-2 max-w-[70%]'>
            <span className='inline-block truncate bg-black/70 backdrop-blur-md text-slate-100 text-[11px] font-medium px-2 py-0.5 rounded-md border border-white/15'>
              {badgeSourceLabel}
            </span>
          </div>
        )}

        {/* 右上角评分或集数 */}
        {config.showRating && rate && (
          <div className='absolute top-2 right-2 bg-black/75 backdrop-blur-md text-amber-400 text-[11px] font-bold px-2 py-0.5 rounded-md border border-white/15'>
            {rate}
          </div>
        )}

        {actualEpisodes && actualEpisodes > 1 && (
          <div className='absolute top-2 right-2 bg-emerald-600/90 backdrop-blur-md text-white text-[11px] font-semibold px-2 py-0.5 rounded-md border border-white/15'>
            {currentEpisode
              ? `${currentEpisode}/${actualEpisodes}`
              : `${actualEpisodes}集`}
          </div>
        )}

        {/* 豆瓣外链 */}
        {config.showDoubanLink && (
          <a
            href={`https://movie.douban.com/subject/${actualDoubanId}`}
            target='_blank'
            rel='noopener noreferrer'
            onClick={(e) => e.stopPropagation()}
            title='前往豆瓣详情'
            className={`absolute opacity-0 transition-all duration-200 group-hover:opacity-100 ${
              from === 'search' ? 'top-9 left-2' : 'top-2 left-2'
            }`}
          >
            <span className='w-7 h-7 rounded-full bg-black/70 hover:bg-emerald-600 text-white flex items-center justify-center backdrop-blur-sm border border-white/15 transition-colors'>
              <LinkIcon size={13} />
            </span>
          </a>
        )}

        {/* 底部播放进度条 */}
        {config.showProgress && progress > 0 && (
          <div className='absolute bottom-0 left-0 right-0 h-1 bg-black/50'>
            <div
              className='h-full bg-emerald-500 transition-all duration-300'
              style={{ width: `${Math.min(100, Math.max(2, progress))}%` }}
            />
          </div>
        )}
      </div>

      {/* 标题与元信息 */}
      <div className='mt-2.5 px-0.5'>
        <h3
          title={actualTitle}
          className='text-sm font-medium truncate text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors'
        >
          {actualTitle}
        </h3>
        {(actualYear || (from !== 'douban' && actualSourceName)) && (
          <div className='mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate'>
            {actualYear && <span>{actualYear}</span>}
            {from !== 'douban' && actualSourceName && (
              <span className='truncate'>{actualSourceName}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
