/* eslint-disable @typescript-eslint/no-explicit-any, no-console */
'use client';

import { FastForward, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  deleteSkipConfig,
  EpisodeSkipConfig,
  getSkipConfig,
  saveSkipConfig,
  SkipSegment,
} from '@/lib/db.client';

interface SkipControllerProps {
  source: string;
  id: string;
  title: string;
  artPlayerRef: React.MutableRefObject<any>;
  currentTime?: number;
  duration?: number;
  isSettingMode?: boolean;
  onSettingModeChange?: (isOpen: boolean) => void;
  onNextEpisode?: () => void;
}

export default function SkipController({
  source,
  id,
  title,
  artPlayerRef,
  currentTime = 0,
  duration = 0,
  isSettingMode = false,
  onSettingModeChange,
  onNextEpisode,
}: SkipControllerProps) {
  const [skipConfig, setSkipConfig] = useState<EpisodeSkipConfig | null>(null);
  const [showSkipButton, setShowSkipButton] = useState(false);
  const [currentSkipSegment, setCurrentSkipSegment] =
    useState<SkipSegment | null>(null);
  const [newSegment, setNewSegment] = useState<Partial<SkipSegment>>({});

  const [batchSettings, setBatchSettings] = useState({
    openingStart: '0:00',
    openingEnd: '1:30',
    endingMode: 'remaining',
    endingStart: '2:00',
    endingEnd: '',
    autoSkip: true,
    autoNextEpisode: true,
  });
  const [showCountdown, setShowCountdown] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(0);

  const lastSkipTimeRef = useRef<number>(0);
  const skipTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const autoSkipTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const timeToSeconds = useCallback((timeStr: string): number => {
    if (!timeStr || timeStr.trim() === '') return 0;

    if (timeStr.includes(':')) {
      const parts = timeStr.split(':');
      const minutes = parseInt(parts[0]) || 0;
      const seconds = parseFloat(parts[1]) || 0;
      return minutes * 60 + seconds;
    }
    return parseFloat(timeStr) || 0;
  }, []);

  const secondsToTime = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const decimal = seconds % 1;
    if (decimal > 0) {
      return `${mins}:${secs.toString().padStart(2, '0')}.${Math.floor(
        decimal * 10
      )}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const loadSkipConfig = useCallback(async () => {
    try {
      const config = await getSkipConfig(source, id);
      setSkipConfig(config);
    } catch (err) {
      console.error('加载跳过配置失败:', err);
    }
  }, [source, id]);

  const handleAutoSkip = useCallback(
    (segment: SkipSegment) => {
      if (!artPlayerRef.current) return;

      const targetTime = segment.end + 1;
      artPlayerRef.current.currentTime = targetTime;
      lastSkipTimeRef.current = Date.now();

      if (artPlayerRef.current.notice) {
        const segmentName = segment.type === 'opening' ? '片头' : '片尾';
        artPlayerRef.current.notice.show = `自动跳过${segmentName}`;
      }

      setCurrentSkipSegment(null);
    },
    [artPlayerRef]
  );

  const startEndingCountdown = useCallback(
    (seconds: number) => {
      setShowCountdown(true);
      setCountdownSeconds(seconds);

      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }

      countdownIntervalRef.current = setInterval(() => {
        setCountdownSeconds((prev) => {
          if (prev <= 1) {
            if (onNextEpisode) {
              onNextEpisode();
            }
            setShowCountdown(false);
            if (countdownIntervalRef.current) {
              clearInterval(countdownIntervalRef.current);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [onNextEpisode]
  );

  const checkEndingCountdown = useCallback(
    (time: number) => {
      if (!skipConfig?.segments?.length || !duration || !onNextEpisode) return;

      const endingSegments = skipConfig.segments.filter(
        (s) => s.type === 'ending' && s.autoNextEpisode !== false
      );
      if (!endingSegments.length) return;

      for (const segment of endingSegments) {
        const timeToEnd = duration - time;
        const timeToSegmentStart = duration - segment.start;

        if (timeToEnd <= timeToSegmentStart && timeToEnd > 0 && !showCountdown) {
          startEndingCountdown(Math.ceil(timeToEnd));
          break;
        }
      }
    },
    [skipConfig, duration, onNextEpisode, showCountdown, startEndingCountdown]
  );

  const checkSkipSegment = useCallback(
    (time: number) => {
      if (!skipConfig?.segments?.length) return;

      const currentSegment = skipConfig.segments.find(
        (segment) => time >= segment.start && time <= segment.end
      );

      if (currentSegment && currentSegment !== currentSkipSegment) {
        setCurrentSkipSegment(currentSegment);

        const hasAutoSkipSetting = skipConfig.segments.some(
          (s) => s.autoSkip !== false
        );

        if (hasAutoSkipSetting) {
          if (autoSkipTimeoutRef.current) {
            clearTimeout(autoSkipTimeoutRef.current);
          }
          autoSkipTimeoutRef.current = setTimeout(() => {
            handleAutoSkip(currentSegment);
          }, 1000);
        } else {
          setShowSkipButton(true);

          if (skipTimeoutRef.current) {
            clearTimeout(skipTimeoutRef.current);
          }
          skipTimeoutRef.current = setTimeout(() => {
            setShowSkipButton(false);
            setCurrentSkipSegment(null);
          }, 8000);
        }
      } else if (!currentSegment && currentSkipSegment) {
        setShowSkipButton(false);
        setCurrentSkipSegment(null);
        if (skipTimeoutRef.current) {
          clearTimeout(skipTimeoutRef.current);
        }
        if (autoSkipTimeoutRef.current) {
          clearTimeout(autoSkipTimeoutRef.current);
        }
      }

      checkEndingCountdown(time);
    },
    [
      skipConfig,
      currentSkipSegment,
      handleAutoSkip,
      checkEndingCountdown,
    ]
  );

  const handleSkip = useCallback(() => {
    if (!currentSkipSegment || !artPlayerRef.current) return;

    const targetTime = currentSkipSegment.end + 1;
    artPlayerRef.current.currentTime = targetTime;
    lastSkipTimeRef.current = Date.now();

    setShowSkipButton(false);
    setCurrentSkipSegment(null);

    if (artPlayerRef.current.notice) {
      const segmentName =
        currentSkipSegment.type === 'opening' ? '片头' : '片尾';
      artPlayerRef.current.notice.show = `已跳过${segmentName}`;
    }
  }, [currentSkipSegment, artPlayerRef]);

  const handleSaveSegment = useCallback(async () => {
    if (
      !newSegment.type ||
      newSegment.start === undefined ||
      newSegment.end === undefined
    ) {
      alert('请填写完整的跳过片段信息');
      return;
    }

    if (newSegment.start >= newSegment.end) {
      alert('开始时间必须小于结束时间');
      return;
    }

    try {
      const segment: SkipSegment = {
        start: newSegment.start,
        end: newSegment.end,
        type: newSegment.type,
        title:
          newSegment.title ||
          (newSegment.type === 'opening' ? '片头' : '片尾'),
        autoSkip: newSegment.autoSkip ?? true,
        autoNextEpisode: newSegment.autoNextEpisode ?? true,
      };

      const updatedConfig: EpisodeSkipConfig = {
        source,
        id,
        title,
        segments: [...(skipConfig?.segments || []), segment],
        updated_time: Date.now(),
      };

      await saveSkipConfig(source, id, updatedConfig);
      setSkipConfig(updatedConfig);
      setNewSegment({});
      onSettingModeChange?.(false);

      alert('跳过配置已保存');
    } catch (err) {
      console.error('保存跳过配置失败:', err);
      alert('保存失败，请重试');
    }
  }, [newSegment, skipConfig, source, id, title, onSettingModeChange]);

  const handleSaveBatchSettings = useCallback(async () => {
    const segments: SkipSegment[] = [];

    if (batchSettings.openingStart && batchSettings.openingEnd) {
      const startSeconds = timeToSeconds(batchSettings.openingStart);
      const endSeconds = timeToSeconds(batchSettings.openingEnd);

      if (startSeconds >= endSeconds) {
        alert('片头开始时间必须小于结束时间');
        return;
      }

      segments.push({
        start: startSeconds,
        end: endSeconds,
        type: 'opening',
        title: '片头',
        autoSkip: batchSettings.autoSkip,
      });
    }

    if (batchSettings.endingStart) {
      const startValue = timeToSeconds(batchSettings.endingStart);
      let actualStartSeconds = startValue;

      if (batchSettings.endingMode === 'remaining') {
        if (!duration || duration <= 0) {
          alert(
            '视频总时长未知，无法使用剩余时间模式，请切换到绝对时间模式或等待视频加载完成'
          );
          return;
        }
        actualStartSeconds = Math.max(0, duration - startValue);
        if (actualStartSeconds >= duration) {
          alert('剩余时间不能大于等于视频总长度');
          return;
        }
      }

      if (batchSettings.endingEnd && batchSettings.endingEnd.trim() !== '') {
        const endSeconds = timeToSeconds(batchSettings.endingEnd);
        if (actualStartSeconds >= endSeconds) {
          alert('片尾开始时间必须小于结束时间');
          return;
        }

        segments.push({
          start: actualStartSeconds,
          end: endSeconds,
          type: 'ending',
          title:
            batchSettings.endingMode === 'remaining'
              ? '片尾（剩余时间模式）'
              : '片尾',
          autoSkip: batchSettings.autoSkip,
          autoNextEpisode: batchSettings.autoNextEpisode,
        });
      } else {
        const actualEndSeconds =
          duration && duration > actualStartSeconds
            ? duration
            : actualStartSeconds + 120;
        if (actualStartSeconds >= actualEndSeconds) {
          alert('片尾开始时间必须小于结束时间');
          return;
        }

        segments.push({
          start: actualStartSeconds,
          end: actualEndSeconds,
          type: 'ending',
          title:
            batchSettings.endingMode === 'remaining'
              ? '片尾（剩余时间模式）'
              : '片尾',
          autoSkip: batchSettings.autoSkip,
          autoNextEpisode: batchSettings.autoNextEpisode,
        });
      }
    }

    if (segments.length === 0) {
      alert('请至少设置片头或片尾时间');
      return;
    }

    try {
      const updatedConfig: EpisodeSkipConfig = {
        source,
        id,
        title,
        segments,
        updated_time: Date.now(),
      };

      await saveSkipConfig(source, id, updatedConfig);
      setSkipConfig(updatedConfig);
      onSettingModeChange?.(false);

      setBatchSettings({
        openingStart: '0:00',
        openingEnd: '1:30',
        endingMode: 'remaining',
        endingStart: '2:00',
        endingEnd: '',
        autoSkip: true,
        autoNextEpisode: true,
      });

      alert('跳过配置已保存');
    } catch (err) {
      console.error('保存跳过配置失败:', err);
      alert('保存失败，请重试');
    }
  }, [
    batchSettings,
    duration,
    source,
    id,
    title,
    onSettingModeChange,
    timeToSeconds,
  ]);

  const handleDeleteSegment = useCallback(
    async (index: number) => {
      if (!skipConfig?.segments) return;

      try {
        const updatedSegments = skipConfig.segments.filter(
          (_, i) => i !== index
        );

        if (updatedSegments.length === 0) {
          await deleteSkipConfig(source, id);
          setSkipConfig(null);
        } else {
          const updatedConfig: EpisodeSkipConfig = {
            ...skipConfig,
            segments: updatedSegments,
            updated_time: Date.now(),
          };
          await saveSkipConfig(source, id, updatedConfig);
          setSkipConfig(updatedConfig);
        }

        alert('跳过片段已删除');
      } catch (err) {
        console.error('删除跳过片段失败:', err);
        alert('删除失败，请重试');
      }
    },
    [skipConfig, source, id]
  );

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    loadSkipConfig();
  }, [loadSkipConfig]);

  useEffect(() => {
    if (currentTime > 0) {
      checkSkipSegment(currentTime);
    }
  }, [currentTime, checkSkipSegment]);

  useEffect(() => {
    return () => {
      if (skipTimeoutRef.current) {
        clearTimeout(skipTimeoutRef.current);
      }
      if (autoSkipTimeoutRef.current) {
        clearTimeout(autoSkipTimeoutRef.current);
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className='skip-controller'>
      {showCountdown && (
        <div className='fixed top-20 left-1/2 -translate-x-1/2 z-[9999] bg-[#131722]/95 text-white px-5 py-2.5 rounded-xl backdrop-blur-md border border-emerald-500/40 shadow-2xl animate-fade-in'>
          <div className='flex items-center gap-3'>
            <div className='w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin' />
            <span className='text-sm font-medium'>
              {countdownSeconds} 秒后自动播放下一集
            </span>
            <button
              onClick={() => {
                setShowCountdown(false);
                if (countdownIntervalRef.current) {
                  clearInterval(countdownIntervalRef.current);
                }
              }}
              className='px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs transition-colors'
            >
              取消
            </button>
          </div>
        </div>
      )}

      {showSkipButton && currentSkipSegment && (
        <div className='fixed top-20 right-4 z-[9999] bg-[#131722]/95 text-white px-4 py-2.5 rounded-xl backdrop-blur-md border border-white/15 shadow-2xl animate-fade-in'>
          <div className='flex items-center gap-3'>
            <span className='text-sm'>
              {currentSkipSegment.type === 'opening'
                ? '检测到片头'
                : '检测到片尾'}
            </span>
            <button
              onClick={handleSkip}
              className='px-3 py-1 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-medium transition-colors'
            >
              跳过
            </button>
          </div>
        </div>
      )}

      {isSettingMode && (
        <div className='fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4'>
          <div className='bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl'>
            <div className='flex items-center justify-between mb-5'>
              <h3 className='text-lg font-bold text-slate-900 dark:text-white'>
                智能跳过设置
              </h3>
              <button
                onClick={() => onSettingModeChange?.(false)}
                className='w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors'
              >
                <X className='w-4 h-4' />
              </button>
            </div>

            <div className='bg-slate-50 dark:bg-[#0b0d12] border border-slate-200/80 dark:border-white/10 p-4 rounded-xl mb-6 space-y-2.5'>
              <label className='flex items-center gap-2.5 cursor-pointer'>
                <input
                  type='checkbox'
                  checked={batchSettings.autoSkip}
                  onChange={(e) =>
                    setBatchSettings({
                      ...batchSettings,
                      autoSkip: e.target.checked,
                    })
                  }
                  className='rounded border-slate-300 dark:border-white/20 text-emerald-600 focus:ring-emerald-500'
                />
                <span className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                  启用自动跳过
                </span>
              </label>

              <label className='flex items-center gap-2.5 cursor-pointer'>
                <input
                  type='checkbox'
                  checked={batchSettings.autoNextEpisode}
                  onChange={(e) =>
                    setBatchSettings({
                      ...batchSettings,
                      autoNextEpisode: e.target.checked,
                    })
                  }
                  className='rounded border-slate-300 dark:border-white/20 text-emerald-600 focus:ring-emerald-500'
                />
                <span className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                  片尾自动播放下一集
                </span>
              </label>

              <p className='text-xs text-slate-500 dark:text-slate-400'>
                开启后将自动跳过设定的片头片尾，无需手动点击
              </p>
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
              <div className='space-y-4'>
                <h4 className='text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-2'>
                  片头设置
                </h4>

                <div>
                  <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                    开始时间 (分:秒)
                  </label>
                  <input
                    type='text'
                    value={batchSettings.openingStart}
                    onChange={(e) =>
                      setBatchSettings({
                        ...batchSettings,
                        openingStart: e.target.value,
                      })
                    }
                    className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                    placeholder='0:00'
                  />
                  <p className='text-[11px] text-slate-500 mt-1'>
                    格式: 分:秒 (如 0:00)
                  </p>
                </div>

                <div>
                  <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                    结束时间 (分:秒)
                  </label>
                  <input
                    type='text'
                    value={batchSettings.openingEnd}
                    onChange={(e) =>
                      setBatchSettings({
                        ...batchSettings,
                        openingEnd: e.target.value,
                      })
                    }
                    className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                    placeholder='1:30'
                  />
                  <p className='text-[11px] text-slate-500 mt-1'>
                    格式: 分:秒 (如 1:30)
                  </p>
                </div>
              </div>

              <div className='space-y-4'>
                <h4 className='text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-2'>
                  片尾设置
                </h4>

                <div>
                  <label className='block text-xs font-medium mb-2 text-slate-700 dark:text-slate-300'>
                    计时模式
                  </label>
                  <div className='flex gap-4 text-sm text-slate-700 dark:text-slate-300'>
                    <label className='flex items-center gap-1.5'>
                      <input
                        type='radio'
                        name='endingMode'
                        value='remaining'
                        checked={batchSettings.endingMode === 'remaining'}
                        onChange={(e) =>
                          setBatchSettings({
                            ...batchSettings,
                            endingMode: e.target.value,
                          })
                        }
                        className='text-emerald-600 focus:ring-emerald-500'
                      />
                      <span>剩余时间（推荐）</span>
                    </label>
                    <label className='flex items-center gap-1.5'>
                      <input
                        type='radio'
                        name='endingMode'
                        value='absolute'
                        checked={batchSettings.endingMode === 'absolute'}
                        onChange={(e) =>
                          setBatchSettings({
                            ...batchSettings,
                            endingMode: e.target.value,
                          })
                        }
                        className='text-emerald-600 focus:ring-emerald-500'
                      />
                      <span>绝对时间</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                    {batchSettings.endingMode === 'remaining'
                      ? '剩余时间 (分:秒)'
                      : '开始时间 (分:秒)'}
                  </label>
                  <input
                    type='text'
                    value={batchSettings.endingStart}
                    onChange={(e) =>
                      setBatchSettings({
                        ...batchSettings,
                        endingStart: e.target.value,
                      })
                    }
                    className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                    placeholder={
                      batchSettings.endingMode === 'remaining' ? '2:00' : '20:00'
                    }
                  />
                </div>

                <div>
                  <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                    结束时间 (分:秒) - 可选
                  </label>
                  <input
                    type='text'
                    value={batchSettings.endingEnd}
                    onChange={(e) =>
                      setBatchSettings({
                        ...batchSettings,
                        endingEnd: e.target.value,
                      })
                    }
                    className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                    placeholder='留空直接跳下一集'
                  />
                </div>
              </div>
            </div>

            <div className='mt-6 p-4 bg-slate-50 dark:bg-[#0b0d12] border border-slate-200/80 dark:border-white/10 rounded-xl'>
              <div className='text-xs text-slate-600 dark:text-slate-400 space-y-1'>
                <p>
                  <strong className='text-slate-800 dark:text-slate-200'>
                    当前播放时间:
                  </strong>{' '}
                  {secondsToTime(currentTime)}
                </p>
                {duration > 0 && (
                  <p>
                    <strong className='text-slate-800 dark:text-slate-200'>
                      视频总长度:
                    </strong>{' '}
                    {secondsToTime(duration)}
                  </p>
                )}
                <p className='text-[11px] pt-1'>
                  支持格式：1:30 (1分30秒) 或 90 (90秒)
                </p>
              </div>
            </div>

            <div className='flex gap-3 mt-6'>
              <button
                onClick={handleSaveBatchSettings}
                className='flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm rounded-xl font-medium transition-colors'
              >
                保存智能配置
              </button>
              <button
                onClick={() => {
                  onSettingModeChange?.(false);
                  setBatchSettings({
                    openingStart: '0:00',
                    openingEnd: '1:30',
                    endingMode: 'remaining',
                    endingStart: '2:00',
                    endingEnd: '',
                    autoSkip: true,
                    autoNextEpisode: true,
                  });
                }}
                className='flex-1 px-4 py-2.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 text-sm rounded-xl font-medium transition-colors'
              >
                取消
              </button>
            </div>

            <div className='my-6 border-t border-slate-200 dark:border-white/10' />

            <details className='mb-4'>
              <summary className='cursor-pointer text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'>
                高级设置：添加单个片段
              </summary>
              <div className='mt-4 space-y-4 pl-4 border-l-2 border-slate-200 dark:border-white/10'>
                <div>
                  <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                    类型
                  </label>
                  <select
                    value={newSegment.type || ''}
                    onChange={(e) =>
                      setNewSegment({
                        ...newSegment,
                        type: e.target.value as 'opening' | 'ending',
                      })
                    }
                    className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                  >
                    <option value=''>选择类型</option>
                    <option value='opening'>片头</option>
                    <option value='ending'>片尾</option>
                  </select>
                </div>

                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                      开始时间 (秒)
                    </label>
                    <input
                      type='number'
                      value={newSegment.start || ''}
                      onChange={(e) =>
                        setNewSegment({
                          ...newSegment,
                          start: parseFloat(e.target.value),
                        })
                      }
                      className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                    />
                  </div>

                  <div>
                    <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                      结束时间 (秒)
                    </label>
                    <input
                      type='number'
                      value={newSegment.end || ''}
                      onChange={(e) =>
                        setNewSegment({
                          ...newSegment,
                          end: parseFloat(e.target.value),
                        })
                      }
                      className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                    />
                  </div>
                </div>

                <div>
                  <label className='block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300'>
                    片段标题（可选）
                  </label>
                  <input
                    type='text'
                    value={newSegment.title || ''}
                    onChange={(e) =>
                      setNewSegment({ ...newSegment, title: e.target.value })
                    }
                    className='w-full px-3 py-2 text-sm border border-slate-300 dark:border-white/10 rounded-lg bg-white dark:bg-[#0b0d12] text-slate-900 dark:text-white'
                  />
                </div>

                <button
                  type='button'
                  onClick={handleSaveSegment}
                  className='px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium rounded-lg transition-colors'
                >
                  添加该片段
                </button>
              </div>
            </details>

            {skipConfig?.segments && skipConfig.segments.length > 0 && (
              <div className='mt-6 pt-4 border-t border-slate-200 dark:border-white/10 space-y-2'>
                <h4 className='text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider'>
                  当前已配置片段
                </h4>
                <div className='space-y-2'>
                  {skipConfig.segments.map((seg, index) => (
                    <div
                      key={`${seg.type}-${index}`}
                      className='flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0b0d12] border border-slate-200/80 dark:border-white/10 text-xs'
                    >
                      <span className='text-slate-700 dark:text-slate-200'>
                        {seg.title || (seg.type === 'opening' ? '片头' : '片尾')}：
                        {formatTime(seg.start)} - {formatTime(seg.end)}
                        {seg.autoSkip !== false && (
                          <span className='ml-2 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'>
                            自动
                          </span>
                        )}
                      </span>
                      <button
                        type='button'
                        onClick={() => handleDeleteSegment(index)}
                        className='p-1 text-slate-400 hover:text-rose-500 transition-colors'
                        title='删除'
                      >
                        <Trash2 className='w-3.5 h-3.5' />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function SkipSettingsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className='inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#131722] hover:border-emerald-500/40 border border-slate-200/80 dark:border-white/10 rounded-lg text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors'
      title='设置跳过片头片尾'
    >
      <FastForward className='w-3.5 h-3.5 text-emerald-500' />
      <span>跳过设置</span>
    </button>
  );
}
