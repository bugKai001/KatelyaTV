'use client';

import { Clover, Film, Home, Play, Search, Tv } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { BackButton } from './BackButton';
import MobileBottomNav from './MobileBottomNav';
import MobileHeader from './MobileHeader';
import { useSite } from './SiteProvider';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

interface PageLayoutProps {
  children: React.ReactNode;
  activePath?: string;
}

const TopNavbar = ({ activePath }: { activePath?: string }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { siteName } = useSite();

  const [active, setActive] = useState(activePath || '/');
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    if (activePath) {
      setActive(activePath);
    } else {
      const queryString = searchParams.toString();
      const fullPath = queryString ? `${pathname}?${queryString}` : pathname;
      setActive(fullPath);
    }
  }, [activePath, pathname, searchParams]);

  const handleQuickSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = quickQuery.trim();
      if (trimmed) {
        router.push(`/search?q=${encodeURIComponent(trimmed)}`);
      } else {
        router.push('/search');
      }
    },
    [quickQuery, router]
  );

  const menuItems = [
    { icon: Home, label: '首页', href: '/' },
    { icon: Film, label: '电影', href: '/douban?type=movie' },
    { icon: Tv, label: '剧集', href: '/douban?type=tv' },
    { icon: Clover, label: '综艺', href: '/douban?type=show' },
    { icon: Search, label: '搜索', href: '/search' },
  ];

  return (
    <nav className='w-full bg-white/85 backdrop-blur-xl border-b border-slate-200/80 dark:bg-[#0b0d12]/85 dark:border-white/10 fixed top-0 left-0 right-0 z-40 hidden md:block'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8'>
        <div className='flex items-center justify-between h-16 gap-6'>
          {/* 左侧：品牌标识与频道导航 */}
          <div className='flex items-center gap-8 min-w-0'>
            <Link
              href='/'
              className='flex items-center gap-2.5 select-none group flex-shrink-0'
            >
              <span className='w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors'>
                <Play className='w-4 h-4 fill-current' />
              </span>
              <span className='text-lg font-bold tracking-tight text-slate-900 dark:text-white'>
                {siteName}
              </span>
            </Link>

            <div className='flex items-center gap-1'>
              {menuItems.map((item) => {
                const typeMatch = item.href.match(/type=([^&]+)/)?.[1];
                const decodedActive = decodeURIComponent(active);
                const decodedItemHref = decodeURIComponent(item.href);

                const isActive =
                  item.href === '/'
                    ? decodedActive === '/'
                    : item.href === '/search'
                    ? decodedActive.startsWith('/search')
                    : decodedActive === decodedItemHref ||
                      (decodedActive.startsWith('/douban') &&
                        !!typeMatch &&
                        decodedActive.includes(`type=${typeMatch}`));

                const Icon = item.icon;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setActive(item.href)}
                    data-active={isActive}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon className='h-4 w-4' />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 右侧：快捷搜索 + 主题与账户菜单 */}
          <div className='flex items-center gap-2.5 flex-shrink-0'>
            {!pathname.startsWith('/search') && (
              <form
                onSubmit={handleQuickSearch}
                className='hidden lg:flex items-center relative'
              >
                <Search className='w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none' />
                <input
                  type='text'
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder='快速搜索影片...'
                  className='w-48 xl:w-56 h-9 pl-8 pr-3 text-xs rounded-lg bg-slate-100/90 dark:bg-[#131722] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500/50 transition-all'
                />
              </form>
            )}
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </div>
    </nav>
  );
};

const PageLayout = ({ children, activePath = '/' }: PageLayoutProps) => {
  const isPlayPage = ['/play'].includes(activePath);

  return (
    <div className='w-full min-h-screen flex flex-col'>
      <MobileHeader showBackButton={isPlayPage} />
      <TopNavbar activePath={activePath} />

      <div className='relative flex-1 min-w-0 md:pt-16'>
        <main className='mb-16 md:mb-0'>
          <div
            className={`mx-auto w-full ${
              isPlayPage ? 'max-w-[1440px]' : 'max-w-7xl'
            } px-4 sm:px-6 lg:px-8 py-5 sm:py-7`}
            style={{
              paddingBottom: 'calc(4rem + env(safe-area-inset-bottom))',
            }}
          >
            {isPlayPage && (
              <div className='hidden md:flex items-center mb-3'>
                <BackButton />
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      <div className='md:hidden'>
        <MobileBottomNav activePath={activePath} />
      </div>
    </div>
  );
};

export default PageLayout;
