/* eslint-disable no-console,@typescript-eslint/no-explicit-any */

'use client';

import { Filter, KeyRound, LogOut, Settings, Shield, User, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { clearSessionCache, getSession } from '@/lib/session.client';
import { checkForUpdates, CURRENT_VERSION, UpdateStatus } from '@/lib/version';

export const UserMenu: React.FC = () => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [authInfo, setAuthInfo] = useState<Awaited<
    ReturnType<typeof getSession>
  >>(null);
  const [storageType, setStorageType] = useState<string>('localstorage');
  const [mounted, setMounted] = useState(false);

  // 设置相关状态
  const [defaultAggregateSearch, setDefaultAggregateSearch] = useState(true);
  const [doubanProxyUrl, setDoubanProxyUrl] = useState('');
  const [imageProxyUrl, setImageProxyUrl] = useState('');
  const [enableOptimization, setEnableOptimization] = useState(true);
  const [enableImageProxy, setEnableImageProxy] = useState(false);
  const [enableDoubanProxy, setEnableDoubanProxy] = useState(false);

  // 修改密码相关状态
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // 版本检查相关状态
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      void getSession().then(setAuthInfo);
      const type =
        (window as any).RUNTIME_CONFIG?.STORAGE_TYPE || 'localstorage';
      setStorageType(type);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedAggregateSearch = localStorage.getItem(
        'defaultAggregateSearch'
      );
      if (savedAggregateSearch !== null) {
        setDefaultAggregateSearch(JSON.parse(savedAggregateSearch));
      }

      const savedEnableDoubanProxy = localStorage.getItem('enableDoubanProxy');
      const defaultDoubanProxy =
        (window as any).RUNTIME_CONFIG?.DOUBAN_PROXY || '';
      if (savedEnableDoubanProxy !== null) {
        setEnableDoubanProxy(JSON.parse(savedEnableDoubanProxy));
      } else if (defaultDoubanProxy) {
        setEnableDoubanProxy(true);
      }

      const savedDoubanProxyUrl = localStorage.getItem('doubanProxyUrl');
      if (savedDoubanProxyUrl !== null) {
        setDoubanProxyUrl(savedDoubanProxyUrl);
      } else if (defaultDoubanProxy) {
        setDoubanProxyUrl(defaultDoubanProxy);
      }

      const savedEnableImageProxy = localStorage.getItem('enableImageProxy');
      const defaultImageProxy =
        (window as any).RUNTIME_CONFIG?.IMAGE_PROXY || '';
      if (savedEnableImageProxy !== null) {
        setEnableImageProxy(JSON.parse(savedEnableImageProxy));
      } else if (defaultImageProxy) {
        setEnableImageProxy(true);
      }

      const savedImageProxyUrl = localStorage.getItem('imageProxyUrl');
      if (savedImageProxyUrl !== null) {
        setImageProxyUrl(savedImageProxyUrl);
      } else if (defaultImageProxy) {
        setImageProxyUrl(defaultImageProxy);
      }

      const savedEnableOptimization =
        localStorage.getItem('enableOptimization');
      if (savedEnableOptimization !== null) {
        setEnableOptimization(JSON.parse(savedEnableOptimization));
      }
    }
  }, []);

  useEffect(() => {
    const checkUpdate = async () => {
      try {
        const status = await checkForUpdates();
        setUpdateStatus(status);
      } catch (error) {
        console.warn('版本检查失败:', error);
      } finally {
        setIsChecking(false);
      }
    };

    checkUpdate();
  }, []);

  const handleMenuClick = () => {
    setIsOpen(!isOpen);
  };

  const handleCloseMenu = () => {
    setIsOpen(false);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      console.error('注销请求失败:', error);
    }
    clearSessionCache();
    window.location.href = '/';
  };

  const handleAdminPanel = () => {
    setIsOpen(false);
    router.push('/admin');
  };

  const handleChangePassword = () => {
    setIsOpen(false);
    setIsChangePasswordOpen(true);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
  };

  const handleCloseChangePassword = () => {
    setIsChangePasswordOpen(false);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
  };

  const handleSubmitChangePassword = async () => {
    setPasswordError('');

    if (!newPassword) {
      setPasswordError('新密码不得为空');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的密码不一致');
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await fetch('/api/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setPasswordError(data.error || '修改密码失败');
        return;
      }

      setIsChangePasswordOpen(false);
      await handleLogout();
    } catch (error) {
      setPasswordError('网络错误，请稍后重试');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSettings = () => {
    setIsOpen(false);
    setIsSettingsOpen(true);
  };

  const handleContentFilter = () => {
    setIsOpen(false);
    router.push('/settings');
  };

  const handleCloseSettings = () => {
    setIsSettingsOpen(false);
  };

  const handleAggregateToggle = (value: boolean) => {
    setDefaultAggregateSearch(value);
    if (typeof window !== 'undefined') {
      localStorage.setItem('defaultAggregateSearch', JSON.stringify(value));
    }
  };

  const handleDoubanProxyUrlChange = (value: string) => {
    setDoubanProxyUrl(value);
    if (typeof window !== 'undefined') {
      localStorage.setItem('doubanProxyUrl', value);
    }
  };

  const handleImageProxyUrlChange = (value: string) => {
    setImageProxyUrl(value);
    if (typeof window !== 'undefined') {
      localStorage.setItem('imageProxyUrl', value);
    }
  };

  const handleOptimizationToggle = (value: boolean) => {
    setEnableOptimization(value);
    if (typeof window !== 'undefined') {
      localStorage.setItem('enableOptimization', JSON.stringify(value));
    }
  };

  const handleImageProxyToggle = (value: boolean) => {
    setEnableImageProxy(value);
    if (typeof window !== 'undefined') {
      localStorage.setItem('enableImageProxy', JSON.stringify(value));
    }
  };

  const handleDoubanProxyToggle = (value: boolean) => {
    setEnableDoubanProxy(value);
    if (typeof window !== 'undefined') {
      localStorage.setItem('enableDoubanProxy', JSON.stringify(value));
    }
  };

  const handleResetSettings = () => {
    const defaultImageProxy = (window as any).RUNTIME_CONFIG?.IMAGE_PROXY || '';
    const defaultDoubanProxy =
      (window as any).RUNTIME_CONFIG?.DOUBAN_PROXY || '';

    setDefaultAggregateSearch(true);
    setEnableOptimization(true);
    setDoubanProxyUrl(defaultDoubanProxy);
    setEnableDoubanProxy(!!defaultDoubanProxy);
    setEnableImageProxy(!!defaultImageProxy);
    setImageProxyUrl(defaultImageProxy);

    if (typeof window !== 'undefined') {
      localStorage.setItem('defaultAggregateSearch', JSON.stringify(true));
      localStorage.setItem('enableOptimization', JSON.stringify(true));
      localStorage.setItem('doubanProxyUrl', defaultDoubanProxy);
      localStorage.setItem(
        'enableDoubanProxy',
        JSON.stringify(!!defaultDoubanProxy)
      );
      localStorage.setItem(
        'enableImageProxy',
        JSON.stringify(!!defaultImageProxy)
      );
      localStorage.setItem('imageProxyUrl', defaultImageProxy);
    }
  };

  const showAdminPanel =
    authInfo?.role === 'owner' || authInfo?.role === 'admin';

  const showChangePassword =
    authInfo?.role !== 'owner' && storageType !== 'localstorage';

  const getRoleText = (role?: string) => {
    switch (role) {
      case 'owner':
        return '站长';
      case 'admin':
        return '管理员';
      case 'user':
        return '用户';
      default:
        return '';
    }
  };

  const menuPanel = (
    <>
      <div
        className='fixed inset-0 bg-transparent z-[1000]'
        onClick={handleCloseMenu}
      />

      <div className='fixed top-16 right-4 md:right-8 w-60 bg-white dark:bg-[#131722] rounded-xl shadow-2xl z-[1001] border border-slate-200 dark:border-white/10 overflow-hidden select-none'>
        <div className='px-3.5 py-3 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-[#1a1f2e]/70'>
          <div className='space-y-1'>
            <div className='flex items-center justify-between'>
              <span className='text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider'>
                当前账户
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${
                  (authInfo?.role || 'user') === 'owner'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : (authInfo?.role || 'user') === 'admin'
                    ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {getRoleText(authInfo?.role || 'user')}
              </span>
            </div>
            <div className='flex items-center justify-between gap-2'>
              <div className='font-semibold text-slate-900 dark:text-white text-sm truncate'>
                {authInfo?.username || 'default'}
              </div>
              <div className='text-[11px] text-slate-400 dark:text-slate-500 flex-shrink-0'>
                {storageType === 'localstorage' ? '本地存储' : storageType}
              </div>
            </div>
          </div>
        </div>

        <div className='p-1.5 space-y-0.5'>
          <button
            onClick={handleSettings}
            className='w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-sm'
          >
            <Settings className='w-4 h-4 text-slate-400' />
            <span className='font-medium'>本地设置</span>
          </button>

          <button
            onClick={handleContentFilter}
            className='w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-sm'
          >
            <Filter className='w-4 h-4 text-slate-400' />
            <span className='font-medium'>内容过滤</span>
          </button>

          {showAdminPanel && (
            <button
              onClick={handleAdminPanel}
              className='w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-sm'
            >
              <Shield className='w-4 h-4 text-slate-400' />
              <span className='font-medium'>管理面板</span>
            </button>
          )}

          {showChangePassword && (
            <button
              onClick={handleChangePassword}
              className='w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors text-sm'
            >
              <KeyRound className='w-4 h-4 text-slate-400' />
              <span className='font-medium'>修改密码</span>
            </button>
          )}

          <div className='my-1 border-t border-slate-200/80 dark:border-white/10' />

          <button
            onClick={handleLogout}
            className='w-full px-3 py-2 rounded-lg text-left flex items-center gap-2.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors text-sm'
          >
            <LogOut className='w-4 h-4' />
            <span className='font-medium'>登出</span>
          </button>
        </div>

        <button
          onClick={() =>
            window.open('https://github.com/katelya77/KatelyaTV', '_blank')
          }
          className='w-full px-3 py-2 border-t border-slate-200/80 dark:border-white/10 text-center flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-xs'
        >
          <div className='flex items-center gap-1.5'>
            <span className='font-mono'>v{CURRENT_VERSION}</span>
            {!isChecking &&
              updateStatus &&
              updateStatus !== UpdateStatus.FETCH_FAILED && (
                <span
                  className={`w-2 h-2 rounded-full ${
                    updateStatus === UpdateStatus.HAS_UPDATE
                      ? 'bg-amber-500'
                      : updateStatus === UpdateStatus.NO_UPDATE
                      ? 'bg-emerald-500'
                      : ''
                  }`}
                />
              )}
          </div>
        </button>
      </div>
    </>
  );

  const settingsPanel = (
    <>
      <div
        className='fixed inset-0 bg-black/60 backdrop-blur-sm z-[1000]'
        onClick={handleCloseSettings}
      />

      <div className='fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-[1001] p-6'>
        <div className='flex items-center justify-between mb-6'>
          <div className='flex items-center gap-3'>
            <h3 className='text-lg font-bold text-slate-900 dark:text-white'>
              本地设置
            </h3>
            <button
              onClick={handleResetSettings}
              className='px-2 py-1 text-xs text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-md transition-colors'
              title='重置为默认设置'
            >
              重置
            </button>
          </div>
          <button
            onClick={handleCloseSettings}
            className='w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors'
            aria-label='关闭'
          >
            <X className='w-4 h-4' />
          </button>
        </div>

        <div className='space-y-5'>
          <div className='flex items-center justify-between gap-4'>
            <div>
              <h4 className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                默认聚合搜索结果
              </h4>
              <p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5'>
                搜索时默认按标题和年份聚合显示结果
              </p>
            </div>
            <label className='flex items-center cursor-pointer flex-shrink-0'>
              <div className='relative'>
                <input
                  type='checkbox'
                  className='sr-only peer'
                  checked={defaultAggregateSearch}
                  onChange={(e) => handleAggregateToggle(e.target.checked)}
                />
                <div className='w-11 h-6 bg-slate-300 rounded-full peer-checked:bg-emerald-500 transition-colors dark:bg-slate-700' />
                <div className='absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform peer-checked:translate-x-5' />
              </div>
            </label>
          </div>

          <div className='flex items-center justify-between gap-4'>
            <div>
              <h4 className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                启用优选和测速
              </h4>
              <p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5'>
                如出现播放器劫持问题可关闭
              </p>
            </div>
            <label className='flex items-center cursor-pointer flex-shrink-0'>
              <div className='relative'>
                <input
                  type='checkbox'
                  className='sr-only peer'
                  checked={enableOptimization}
                  onChange={(e) => handleOptimizationToggle(e.target.checked)}
                />
                <div className='w-11 h-6 bg-slate-300 rounded-full peer-checked:bg-emerald-500 transition-colors dark:bg-slate-700' />
                <div className='absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform peer-checked:translate-x-5' />
              </div>
            </label>
          </div>

          <div className='border-t border-slate-200 dark:border-white/10' />

          <div className='flex items-center justify-between gap-4'>
            <div>
              <h4 className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                启用豆瓣代理
              </h4>
              <p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5'>
                启用后，豆瓣数据将通过代理服务器获取
              </p>
            </div>
            <label className='flex items-center cursor-pointer flex-shrink-0'>
              <div className='relative'>
                <input
                  type='checkbox'
                  className='sr-only peer'
                  checked={enableDoubanProxy}
                  onChange={(e) => handleDoubanProxyToggle(e.target.checked)}
                />
                <div className='w-11 h-6 bg-slate-300 rounded-full peer-checked:bg-emerald-500 transition-colors dark:bg-slate-700' />
                <div className='absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform peer-checked:translate-x-5' />
              </div>
            </label>
          </div>

          <div className='space-y-2'>
            <div>
              <h4 className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                豆瓣代理地址
              </h4>
              <p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5'>
                仅在启用豆瓣代理时生效，留空则使用服务器 API
              </p>
            </div>
            <input
              type='text'
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/60 transition-colors ${
                enableDoubanProxy
                  ? 'border-slate-300 dark:border-white/10 bg-white dark:bg-[#1a1f2e] text-slate-900 dark:text-white placeholder:text-slate-400'
                  : 'border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-[#1a1f2e]/50 text-slate-400 cursor-not-allowed'
              }`}
              placeholder='例如: https://proxy.example.com/fetch?url='
              value={doubanProxyUrl}
              onChange={(e) => handleDoubanProxyUrlChange(e.target.value)}
              disabled={!enableDoubanProxy}
            />
          </div>

          <div className='border-t border-slate-200 dark:border-white/10' />

          <div className='flex items-center justify-between gap-4'>
            <div>
              <h4 className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                启用图片代理
              </h4>
              <p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5'>
                启用后，所有图片加载将通过代理服务器
              </p>
            </div>
            <label className='flex items-center cursor-pointer flex-shrink-0'>
              <div className='relative'>
                <input
                  type='checkbox'
                  className='sr-only peer'
                  checked={enableImageProxy}
                  onChange={(e) => handleImageProxyToggle(e.target.checked)}
                />
                <div className='w-11 h-6 bg-slate-300 rounded-full peer-checked:bg-emerald-500 transition-colors dark:bg-slate-700' />
                <div className='absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform peer-checked:translate-x-5' />
              </div>
            </label>
          </div>

          <div className='space-y-2'>
            <div>
              <h4 className='text-sm font-medium text-slate-800 dark:text-slate-200'>
                图片代理地址
              </h4>
              <p className='text-xs text-slate-500 dark:text-slate-400 mt-0.5'>
                仅在启用图片代理时生效
              </p>
            </div>
            <input
              type='text'
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/60 transition-colors ${
                enableImageProxy
                  ? 'border-slate-300 dark:border-white/10 bg-white dark:bg-[#1a1f2e] text-slate-900 dark:text-white placeholder:text-slate-400'
                  : 'border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-[#1a1f2e]/50 text-slate-400 cursor-not-allowed'
              }`}
              placeholder='例如: https://imageproxy.example.com/?url='
              value={imageProxyUrl}
              onChange={(e) => handleImageProxyUrlChange(e.target.value)}
              disabled={!enableImageProxy}
            />
          </div>
        </div>

        <div className='mt-6 pt-4 border-t border-slate-200 dark:border-white/10'>
          <p className='text-xs text-slate-500 dark:text-slate-400 text-center'>
            这些设置仅保存在当前浏览器的本地存储中
          </p>
        </div>
      </div>
    </>
  );

  const changePasswordPanel = (
    <>
      <div
        className='fixed inset-0 bg-black/60 backdrop-blur-sm z-[1000]'
        onClick={handleCloseChangePassword}
      />

      <div className='fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-[1001] p-6'>
        <div className='flex items-center justify-between mb-6'>
          <h3 className='text-lg font-bold text-slate-900 dark:text-white'>
            修改密码
          </h3>
          <button
            onClick={handleCloseChangePassword}
            className='w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors'
            aria-label='关闭'
          >
            <X className='w-4 h-4' />
          </button>
        </div>

        <div className='space-y-4'>
          <div>
            <label className='block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5'>
              新密码
            </label>
            <input
              type='password'
              className='w-full px-3 py-2.5 border border-slate-300 dark:border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/60 transition-colors bg-white dark:bg-[#1a1f2e] text-slate-900 dark:text-white placeholder:text-slate-400'
              placeholder='请输入新密码（至少 8 位）'
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={passwordLoading}
            />
          </div>

          <div>
            <label className='block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5'>
              确认密码
            </label>
            <input
              type='password'
              className='w-full px-3 py-2.5 border border-slate-300 dark:border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/60 transition-colors bg-white dark:bg-[#1a1f2e] text-slate-900 dark:text-white placeholder:text-slate-400'
              placeholder='请再次输入新密码'
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={passwordLoading}
            />
          </div>

          {passwordError && (
            <div className='text-rose-600 dark:text-rose-400 text-sm bg-rose-50 dark:bg-rose-500/10 p-3 rounded-lg border border-rose-200 dark:border-rose-500/30'>
              {passwordError}
            </div>
          )}
        </div>

        <div className='flex gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-white/10'>
          <button
            onClick={handleCloseChangePassword}
            className='flex-1 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 rounded-lg transition-colors'
            disabled={passwordLoading}
          >
            取消
          </button>
          <button
            onClick={handleSubmitChangePassword}
            className='flex-1 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
            disabled={passwordLoading || !newPassword || !confirmPassword}
          >
            {passwordLoading ? '修改中...' : '确认修改'}
          </button>
        </div>

        <p className='mt-4 text-xs text-slate-500 dark:text-slate-400 text-center'>
          修改密码后需要重新登录
        </p>
      </div>
    </>
  );

  return (
    <>
      <div className='relative'>
        <button
          onClick={handleMenuClick}
          className='w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-white/10'
          aria-label='用户菜单'
          title='账户与设置'
        >
          <User className='w-4 h-4' />
        </button>
        {updateStatus === UpdateStatus.HAS_UPDATE && (
          <div className='absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-white dark:ring-[#0b0d12]' />
        )}
      </div>

      {isOpen && mounted && createPortal(menuPanel, document.body)}
      {isSettingsOpen && mounted && createPortal(settingsPanel, document.body)}
      {isChangePasswordOpen &&
        mounted &&
        createPortal(changePasswordPanel, document.body)}
    </>
  );
};
