import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '安全警告 - KatelyaTV',
  description: '站点安全配置警告',
};

export default function WarningPage() {
  return (
    <div className='min-h-screen bg-[#f7f8fa] dark:bg-[#0b0d12] flex items-center justify-center p-4'>
      <div className='max-w-2xl w-full bg-white dark:bg-[#131722] rounded-2xl shadow-2xl p-6 sm:p-8 border border-rose-200 dark:border-rose-500/30 space-y-6'>
        <div className='flex items-center gap-4'>
          <div className='w-14 h-14 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center justify-center text-rose-600 dark:text-rose-400 flex-shrink-0'>
            <ShieldAlert className='w-7 h-7' />
          </div>
          <div>
            <h1 className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-white'>
              安全合规配置警告
            </h1>
            <p className='text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1'>
              检测到站点尚未配置访问控制，存在公开暴露与资源滥用风险
            </p>
          </div>
        </div>

        <div className='bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 p-4 rounded-xl flex items-start gap-3'>
          <AlertTriangle className='w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5' />
          <div className='text-sm text-rose-800 dark:text-rose-200'>
            <p className='font-semibold mb-1'>未配置访问密码</p>
            <p>
              当前部署未设置访问控制，任何访客都可以直接调用聚合搜索与播放接口。
            </p>
          </div>
        </div>

        <div className='space-y-3'>
          <h2 className='text-sm font-semibold text-slate-900 dark:text-white'>
            潜在风险
          </h2>
          <ul className='space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside'>
            <li>未经授权的访问可能导致接口资源被恶意抓取或滥用。</li>
            <li>服务器带宽与下游资源配额可能被第三方消耗。</li>
            <li>可能产生合规或版权通知风险。</li>
          </ul>
        </div>

        <div className='bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4 text-sm text-amber-800 dark:text-amber-200'>
          请立即配置{' '}
          <code className='bg-amber-100 dark:bg-amber-500/20 px-1.5 py-0.5 rounded font-mono text-xs'>
            PASSWORD
          </code>{' '}
          环境变量并重新部署站点，以启用访问控制。
        </div>
      </div>
    </div>
  );
}
