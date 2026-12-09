'use client';

import { ArrowLeft } from 'lucide-react';

export function BackButton() {
  return (
    <button
      onClick={() => window.history.back()}
      className='w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white/80 hover:bg-white dark:text-slate-300 dark:hover:text-white dark:bg-[#131722]/90 dark:hover:bg-[#1a1f2e] border border-slate-200/80 dark:border-white/10 transition-colors'
      aria-label='返回上一页'
      title='返回'
    >
      <ArrowLeft className='w-4 h-4' />
    </button>
  );
}
