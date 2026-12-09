'use client';

import { Play } from 'lucide-react';
import Link from 'next/link';

import { BackButton } from './BackButton';
import { useSite } from './SiteProvider';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

interface MobileHeaderProps {
  showBackButton?: boolean;
}

const MobileHeader = ({ showBackButton = false }: MobileHeaderProps) => {
  const { siteName } = useSite();
  return (
    <header className='md:hidden sticky top-0 z-40 w-full bg-white/85 backdrop-blur-xl border-b border-slate-200/80 dark:bg-[#0b0d12]/85 dark:border-white/10'>
      <div className='h-14 flex items-center justify-between px-4'>
        <div className='flex items-center gap-2 min-w-[40px]'>
          {showBackButton && <BackButton />}
        </div>

        <Link
          href='/'
          className='flex items-center gap-2 hover:opacity-85 transition-opacity'
        >
          <span className='w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400'>
            <Play className='w-3.5 h-3.5 fill-current' />
          </span>
          <span className='text-lg font-bold tracking-tight text-slate-900 dark:text-white'>
            {siteName}
          </span>
        </Link>

        <div className='flex items-center gap-1.5'>
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;
