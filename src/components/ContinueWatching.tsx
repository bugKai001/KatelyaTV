/* eslint-disable no-console */
'use client';

import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import type { PlayRecord } from '@/lib/db.client';
import {
  clearAllPlayRecords,
  getAllPlayRecords,
  subscribeToDataUpdates,
} from '@/lib/db.client';

import ScrollableRow from '@/components/ScrollableRow';
import VideoCard from '@/components/VideoCard';

interface ContinueWatchingProps {
  className?: string;
}

export default function ContinueWatching({ className }: ContinueWatchingProps) {
  const [playRecords, setPlayRecords] = useState<
    (PlayRecord & { key: string })[]
  >([]);
  const [loading, setLoading] = useState(true);

  const updatePlayRecords = (allRecords: Record<string, PlayRecord>) => {
    const recordsArray = Object.entries(allRecords).map(([key, record]) => ({
      ...record,
      key,
    }));

    const sortedRecords = recordsArray.sort(
      (a, b) => b.save_time - a.save_time
    );

    setPlayRecords(sortedRecords);
  };

  useEffect(() => {
    const fetchPlayRecords = async () => {
      try {
        setLoading(true);
        const allRecords = await getAllPlayRecords();
        updatePlayRecords(allRecords);
      } catch (error) {
        console.error('获取播放记录失败:', error);
        setPlayRecords([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPlayRecords();

    const unsubscribe = subscribeToDataUpdates(
      'playRecordsUpdated',
      (newRecords: Record<string, PlayRecord>) => {
        updatePlayRecords(newRecords);
      }
    );

    return unsubscribe;
  }, []);

  if (!loading && playRecords.length === 0) {
    return null;
  }

  const getProgress = (record: PlayRecord) => {
    if (record.total_time === 0) return 0;
    return (record.play_time / record.total_time) * 100;
  };

  const parseKey = (key: string) => {
    const [source, id] = key.split('+');
    return { source, id };
  };

  return (
    <section className={`mb-10 ${className || ''}`}>
      <div className='mb-4 flex items-center justify-between'>
        <div className='flex items-center gap-2.5'>
          <span className='w-1 h-5 rounded-full bg-emerald-500' />
          <h2 className='text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight'>
            继续观看
          </h2>
          {!loading && playRecords.length > 0 && (
            <span className='text-xs text-slate-500 dark:text-slate-400 bg-slate-200/70 dark:bg-white/5 px-2 py-0.5 rounded-md'>
              {playRecords.length}
            </span>
          )}
        </div>
        {!loading && playRecords.length > 0 && (
          <button
            className='inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors'
            onClick={async () => {
              await clearAllPlayRecords();
              setPlayRecords([]);
            }}
          >
            <Trash2 className='w-3.5 h-3.5' />
            <span>清空记录</span>
          </button>
        )}
      </div>
      <ScrollableRow>
        {loading
          ? Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className='min-w-[128px] w-32 sm:min-w-[168px] sm:w-44 flex-shrink-0'
              >
                <div className='relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-slate-200 animate-pulse dark:bg-[#1a1f2e]' />
                <div className='mt-2.5 h-4 bg-slate-200 rounded animate-pulse dark:bg-[#1a1f2e]' />
                <div className='mt-1.5 h-3 w-2/3 bg-slate-200 rounded animate-pulse dark:bg-[#1a1f2e]' />
              </div>
            ))
          : playRecords.map((record) => {
              const { source, id } = parseKey(record.key);
              return (
                <div
                  key={record.key}
                  className='min-w-[128px] w-32 sm:min-w-[168px] sm:w-44 flex-shrink-0'
                >
                  <VideoCard
                    id={id}
                    title={record.title}
                    poster={record.cover}
                    year={record.year}
                    source={source}
                    source_name={record.source_name}
                    progress={getProgress(record)}
                    episodes={record.total_episodes}
                    currentEpisode={record.index}
                    query={record.search_title}
                    from='playrecord'
                    onDelete={() =>
                      setPlayRecords((prev) =>
                        prev.filter((r) => r.key !== record.key)
                      )
                    }
                    type={record.total_episodes > 1 ? 'tv' : ''}
                  />
                </div>
              );
            })}
      </ScrollableRow>
    </section>
  );
}
