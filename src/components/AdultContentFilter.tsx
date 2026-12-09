'use client';

import { Lock, Shield, ShieldOff } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AdultContentFilterProps {
  userName: string;
  onUpdate?: (enabled: boolean) => void;
}

const AdultContentFilter: React.FC<AdultContentFilterProps> = ({
  userName,
  onUpdate,
}) => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [canDisableFilter, setCanDisableFilter] = useState(true);
  const [managedByAdmin, setManagedByAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLocked = managedByAdmin || !canDisableFilter;

  useEffect(() => {
    const fetchUserSettings = async () => {
      if (!userName) return;

      try {
        const response = await fetch('/api/user/settings', {
          cache: 'no-store',
        });

        if (response.ok) {
          const data = await response.json();
          const settings = data.settings ?? {};
          setIsEnabled(settings.filter_adult_content !== false);
          setCanDisableFilter(settings.can_disable_filter !== false);
          setManagedByAdmin(settings.managed_by_admin === true);
        } else {
          setError('获取用户设置失败');
        }
      } catch (err) {
        setError('网络连接失败');
        // eslint-disable-next-line no-console
        console.error('Failed to fetch user settings:', err);
      }
    };

    fetchUserSettings();
  }, [userName]);

  const handleToggle = async () => {
    if (!userName || isLoading || isLocked) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          settings: {
            filter_adult_content: !isEnabled,
          },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const settings = data.settings ?? {};
        const nextEnabled = settings.filter_adult_content !== false;

        setIsEnabled(nextEnabled);
        setCanDisableFilter(settings.can_disable_filter !== false);
        setManagedByAdmin(settings.managed_by_admin === true);
        onUpdate?.(nextEnabled);
      } else {
        const errorData = await response.json();
        setError(errorData.error || '更新设置失败');
      }
    } catch (err) {
      setError('网络连接失败');
      // eslint-disable-next-line no-console
      console.error('Failed to update user settings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='bg-white dark:bg-[#131722] rounded-2xl border border-slate-200/80 dark:border-white/10 p-6 shadow-sm'>
      <div className='flex items-start justify-between gap-4'>
        <div className='flex items-start gap-3.5'>
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-xl flex-shrink-0 border ${
              isEnabled
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
            }`}
          >
            {isEnabled ? (
              <Shield className='w-5 h-5' />
            ) : (
              <ShieldOff className='w-5 h-5' />
            )}
          </div>
          <div>
            <div className='flex items-center gap-2 flex-wrap'>
              <h3 className='text-base font-semibold text-slate-900 dark:text-white'>
                成人内容过滤
              </h3>
              {isLocked && (
                <span className='inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'>
                  <Lock className='w-3 h-3' />
                  <span>管理员锁定</span>
                </span>
              )}
            </div>
            <p className='text-sm text-slate-500 dark:text-slate-400 mt-1'>
              {isLocked
                ? '该设置已由管理员锁定，成人内容过滤将始终保持开启'
                : isEnabled
                ? '已开启过滤，将自动隐藏所有标记为“成人”的资源站及其内容'
                : '已关闭过滤，成人内容会在搜索结果中单独分组显示'}
            </p>
          </div>
        </div>

        <div className='flex items-center gap-3 flex-shrink-0'>
          <button
            onClick={handleToggle}
            disabled={isLoading || !userName || isLocked}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50 disabled:cursor-not-allowed ${
              isEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
            aria-label='切换成人内容过滤'
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>

          {isLoading && (
            <div className='w-4 h-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent' />
          )}
        </div>
      </div>

      {error && (
        <div className='mt-4 p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl'>
          <p className='text-xs sm:text-sm text-rose-600 dark:text-rose-400'>
            {error}
          </p>
        </div>
      )}

      <div className='mt-5 p-4 bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 rounded-xl'>
        <div className='flex items-start gap-3'>
          <Shield className='w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5' />
          <div className='text-xs text-amber-800 dark:text-amber-200/90 space-y-1'>
            <p className='font-semibold'>安全提示</p>
            <p>
              关闭过滤后，搜索结果和 TVBox 接口将按用户策略单独分组展示成人内容；匿名访客与受限账号始终保持强制过滤。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdultContentFilter;
