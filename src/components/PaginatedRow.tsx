'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';

interface PaginatedRowProps {
  children: React.ReactNode[];
  itemsPerPage?: number;
  className?: string;
  onLoadMore?: () => Promise<void>;
  hasMoreData?: boolean;
  isLoading?: boolean;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  totalPages?: number;
}

export default function PaginatedRow({
  children,
  itemsPerPage = 10,
  className = '',
  onLoadMore,
  hasMoreData = true,
  isLoading = false,
  currentPage = 1,
  onPageChange,
  totalPages,
}: PaginatedRowProps) {
  const [startIndex, setStartIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const uniqueId = useId();

  useEffect(() => {
    setStartIndex((currentPage - 1) * itemsPerPage);
  }, [currentPage, itemsPerPage]);

  const currentItems = useMemo(() => {
    const endIndex = startIndex + itemsPerPage;
    if (endIndex <= children.length) {
      return children.slice(startIndex, endIndex);
    }
    const firstPart = children.slice(startIndex);
    const secondPart = children.slice(0, endIndex - children.length);
    return [...firstPart, ...secondPart];
  }, [children, startIndex, itemsPerPage]);

  const handlePrevPage = () => {
    if (onPageChange && currentPage > 1) {
      onPageChange(currentPage - 1);
      return;
    }

    setStartIndex((prev) => {
      const newIndex = prev - itemsPerPage;
      return newIndex < 0 ? 0 : newIndex;
    });
  };

  const handleNextPage = async () => {
    if (onPageChange && totalPages) {
      if (currentPage < totalPages) {
        onPageChange(currentPage + 1);
      }
      return;
    }

    const newIndex = startIndex + itemsPerPage;

    if (newIndex >= children.length && hasMoreData && onLoadMore && !isLoading) {
      try {
        await onLoadMore();
        setStartIndex(newIndex);
      } catch {
        // ignore
      }
    } else if (newIndex < children.length) {
      setStartIndex(newIndex);
    } else {
      setStartIndex(0);
    }
  };

  const canGoPrev = onPageChange ? currentPage > 1 : startIndex > 0;
  const canGoNext =
    onPageChange && totalPages
      ? currentPage < totalPages
      : children.length > itemsPerPage &&
        (startIndex + itemsPerPage < children.length ||
          hasMoreData ||
          startIndex + itemsPerPage >= children.length);

  const needsPagination = children.length > itemsPerPage;

  return (
    <div
      className={`relative ${className}`}
      data-paginated-row={uniqueId}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5 relative'>
        {currentItems}

        {needsPagination && (
          <>
            {canGoPrev && (
              <button
                onClick={handlePrevPage}
                className={`hidden md:flex absolute -left-5 top-[42%] -translate-y-1/2 z-20 w-10 h-10 bg-white/95 dark:bg-[#1a1f2e]/95 hover:bg-emerald-500 dark:hover:bg-emerald-500 text-slate-700 dark:text-slate-200 hover:text-white rounded-full shadow-lg border border-slate-200/80 dark:border-white/15 items-center justify-center transition-all duration-200 hover:scale-105 ${
                  isHovered ? 'opacity-100' : 'opacity-0'
                }`}
                aria-label='上一页'
              >
                <ChevronLeft className='w-5 h-5' />
              </button>
            )}

            {canGoNext && (
              <button
                onClick={handleNextPage}
                disabled={isLoading}
                className={`hidden md:flex absolute -right-5 top-[42%] -translate-y-1/2 z-20 w-10 h-10 bg-white/95 dark:bg-[#1a1f2e]/95 hover:bg-emerald-500 dark:hover:bg-emerald-500 text-slate-700 dark:text-slate-200 hover:text-white rounded-full shadow-lg border border-slate-200/80 dark:border-white/15 items-center justify-center transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isHovered ? 'opacity-100' : 'opacity-0'
                }`}
                aria-label={isLoading ? '加载中...' : '下一页'}
              >
                {isLoading ? (
                  <div className='w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin' />
                ) : (
                  <ChevronRight className='w-5 h-5' />
                )}
              </button>
            )}
          </>
        )}
      </div>

      {needsPagination && (
        <div className='mt-4 flex md:hidden items-center justify-end gap-2'>
          <button
            onClick={handlePrevPage}
            disabled={!canGoPrev}
            className='px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 disabled:opacity-40'
          >
            上一页
          </button>
          <button
            onClick={handleNextPage}
            disabled={!canGoNext || isLoading}
            className='px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#131722] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 disabled:opacity-40'
          >
            {isLoading ? '加载中...' : '下一页'}
          </button>
        </div>
      )}
    </div>
  );
}
