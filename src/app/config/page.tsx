'use client';

import { Check, Copy, Tv } from 'lucide-react';
import { Suspense, useCallback, useState } from 'react';

import PageLayout from '@/components/PageLayout';

export const dynamic = 'force-dynamic';

function ConfigPageClient() {
  const [copied, setCopied] = useState(false);
  const [format, setFormat] = useState<'json' | 'base64'>('json');

  const getConfigUrl = useCallback(() => {
    if (typeof window === 'undefined') return '';
    const baseUrl = window.location.origin;
    return `${baseUrl}/api/tvbox?format=${format}`;
  }, [format]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getConfigUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <PageLayout activePath='/config'>
      <div className='max-w-3xl mx-auto space-y-6'>
        <section className='bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 shadow-sm'>
          <div className='flex items-center gap-3'>
            <div className='w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400'>
              <Tv className='w-5 h-5' />
            </div>
            <div>
              <h1 className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-white'>
                TVBox 接口配置
              </h1>
              <p className='text-xs sm:text-sm text-slate-500 dark:text-slate-400'>
                生成与当前站点同步的视频源订阅地址，兼容 JSON 与 Base64 格式
              </p>
            </div>
          </div>
        </section>

        <section className='bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm'>
          <div>
            <label className='block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2'>
              输出格式
            </label>
            <div className='inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#0b0d12] border border-slate-200/80 dark:border-white/10'>
              <button
                type='button'
                onClick={() => setFormat('json')}
                className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  format === 'json'
                    ? 'bg-white dark:bg-[#1e2436] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                JSON 格式
              </button>
              <button
                type='button'
                onClick={() => setFormat('base64')}
                className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  format === 'base64'
                    ? 'bg-white dark:bg-[#1e2436] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Base64 格式
              </button>
            </div>
          </div>

          <div>
            <label className='block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2'>
              配置链接
            </label>
            <div className='flex flex-col sm:flex-row gap-2.5'>
              <input
                type='text'
                readOnly
                value={getConfigUrl()}
                className='flex-1 px-3.5 py-2.5 border border-slate-200 dark:border-white/10 rounded-xl bg-slate-50 dark:bg-[#0b0d12] text-slate-900 dark:text-slate-100 font-mono text-xs sm:text-sm'
              />
              <button
                onClick={handleCopy}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className='w-4 h-4' />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className='w-4 h-4' />
                    <span>复制链接</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        <section className='bg-white dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm'>
          <h2 className='text-base font-bold text-slate-900 dark:text-white'>
            使用说明
          </h2>
          <ol className='space-y-3 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside'>
            <li>选择适合客户端的格式（JSON 或 Base64），点击复制配置链接。</li>
            <li>打开 TVBox 应用，在「配置管理」中粘贴复制的订阅链接。</li>
            <li>
              出于隐私与合规保护，未登录匿名请求不会导出标记为成人内容的视频源。
            </li>
          </ol>
        </section>
      </div>
    </PageLayout>
  );
}

export default function ConfigPage() {
  return (
    <Suspense>
      <ConfigPageClient />
    </Suspense>
  );
}
