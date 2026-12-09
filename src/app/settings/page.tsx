'use client';

import { Settings, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { getSession } from '@/lib/session.client';

import AdultContentFilter from '@/components/AdultContentFilter';
import PageLayout from '@/components/PageLayout';

function UserSettingsContent() {
  const router = useRouter();
  const [authInfo, setAuthInfo] = useState<{ userName: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    void getSession().then((session) => {
      if (!session?.username) {
        router.push('/login');
        return;
      }
      setAuthInfo({ userName: session.username });
      setIsLoading(false);
    });
  }, [router]);

  const handleFilterUpdate = (_enabled: boolean) => {
    // 已通过 /api/user/settings 同步保存到服务端
  };

  if (isLoading) {
    return (
      <PageLayout activePath='/settings'>
        <div className='flex items-center justify-center py-24'>
          <div className='animate-spin rounded-full h-8 w-8 border-2 border-emerald-500 border-t-transparent' />
        </div>
      </PageLayout>
    );
  }

  if (!authInfo) {
    return null;
  }

  return (
    <PageLayout activePath='/settings'>
      <div className='max-w-3xl mx-auto space-y-6'>
        <section className='bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm'>
          <div className='flex items-center gap-3'>
            <div className='w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400'>
              <Settings className='w-5 h-5' />
            </div>
            <div>
              <h1 className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-white'>
                用户设置
              </h1>
              <p className='text-xs sm:text-sm text-slate-500 dark:text-slate-400'>
                管理您的个人内容过滤与隐私偏好
              </p>
            </div>
          </div>

          <div className='inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0b0d12] border border-slate-200/80 dark:border-white/10 self-start sm:self-auto'>
            <User className='w-4 h-4 text-slate-500 dark:text-slate-400' />
            <span className='text-sm font-medium text-slate-900 dark:text-white'>
              {authInfo.userName}
            </span>
          </div>
        </section>

        <section className='space-y-3'>
          <h2 className='text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1'>
            内容过滤
          </h2>
          <AdultContentFilter
            userName={authInfo.userName}
            onUpdate={handleFilterUpdate}
          />
        </section>

        <p className='text-center text-xs text-slate-500 dark:text-slate-400 pt-2'>
          设置会自动保存到服务器并在已登录设备间同步
        </p>
      </div>
    </PageLayout>
  );
}

export default function UserSettingsPage() {
  return (
    <Suspense>
      <UserSettingsContent />
    </Suspense>
  );
}
