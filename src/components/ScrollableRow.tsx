import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ScrollableRowProps {
  children: React.ReactNode;
  scrollDistance?: number;
}

export default function ScrollableRow({
  children,
  scrollDistance = 880,
}: ScrollableRowProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showLeftScroll, setShowLeftScroll] = useState(false);
  const [showRightScroll, setShowRightScroll] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const checkScroll = () => {
    if (containerRef.current) {
      const { scrollWidth, clientWidth, scrollLeft } = containerRef.current;
      const threshold = 2;
      setShowRightScroll(scrollWidth - (scrollLeft + clientWidth) > threshold);
      setShowLeftScroll(scrollLeft > threshold);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);

    const resizeObserver = new ResizeObserver(() => {
      checkScroll();
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', checkScroll);
      resizeObserver.disconnect();
    };
  }, [children]);

  useEffect(() => {
    if (containerRef.current) {
      const observer = new MutationObserver(() => {
        setTimeout(checkScroll, 100);
      });

      observer.observe(containerRef.current, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });

      return () => observer.disconnect();
    }
  }, []);

  const handleScrollRightClick = () => {
    containerRef.current?.scrollBy({
      left: scrollDistance,
      behavior: 'smooth',
    });
  };

  const handleScrollLeftClick = () => {
    containerRef.current?.scrollBy({
      left: -scrollDistance,
      behavior: 'smooth',
    });
  };

  return (
    <div
      className='relative'
      onMouseEnter={() => {
        setIsHovered(true);
        checkScroll();
      }}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        ref={containerRef}
        className='flex gap-4 overflow-x-auto scrollbar-hide py-1 pb-2'
        onScroll={checkScroll}
      >
        {children}
      </div>

      {showLeftScroll && (
        <button
          onClick={handleScrollLeftClick}
          aria-label='向左滚动'
          className={`hidden sm:flex absolute -left-4 top-[40%] -translate-y-1/2 z-20 w-10 h-10 bg-white/95 dark:bg-[#1a1f2e]/95 hover:bg-emerald-500 dark:hover:bg-emerald-500 text-slate-700 dark:text-slate-200 hover:text-white rounded-full shadow-lg border border-slate-200/80 dark:border-white/15 items-center justify-center transition-all duration-200 hover:scale-105 ${
            isHovered ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <ChevronLeft className='w-5 h-5' />
        </button>
      )}

      {showRightScroll && (
        <button
          onClick={handleScrollRightClick}
          aria-label='向右滚动'
          className={`hidden sm:flex absolute -right-4 top-[40%] -translate-y-1/2 z-20 w-10 h-10 bg-white/95 dark:bg-[#1a1f2e]/95 hover:bg-emerald-500 dark:hover:bg-emerald-500 text-slate-700 dark:text-slate-200 hover:text-white rounded-full shadow-lg border border-slate-200/80 dark:border-white/15 items-center justify-center transition-all duration-200 hover:scale-105 ${
            isHovered ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <ChevronRight className='w-5 h-5' />
        </button>
      )}
    </div>
  );
}
