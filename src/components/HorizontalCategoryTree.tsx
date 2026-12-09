import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

export interface CategoryNode {
  id: string;
  name: string;
  parent_id?: string | null;
  children?: CategoryNode[];
}

interface HorizontalCategoryTreeProps {
  categories: CategoryNode[];
  selectedCategory: string;
  onCategorySelect: (categoryId: string) => void;
}

const HorizontalCategoryTree = ({
  categories,
  selectedCategory,
  onCategorySelect,
}: HorizontalCategoryTreeProps) => {
  const [loadingCategory, setLoadingCategory] = useState<string | null>(null);
  const [activeMainCategory, setActiveMainCategory] = useState<string | null>(
    null
  );

  const handleCategoryClick = async (categoryId: string) => {
    setLoadingCategory(categoryId);
    await new Promise((resolve) => setTimeout(resolve, 150));
    onCategorySelect(categoryId);
    setLoadingCategory(null);
  };

  const handleMainCategoryClick = (categoryId: string) => {
    if (activeMainCategory === categoryId) {
      setActiveMainCategory(null);
    } else {
      setActiveMainCategory(categoryId);
    }
    handleCategoryClick(categoryId);
  };

  const isInActivePath = (categoryId: string): boolean => {
    if (selectedCategory === categoryId) return true;

    for (const rootCategory of categories) {
      if (rootCategory.id === categoryId && rootCategory.children) {
        return rootCategory.children.some(
          (child) => child.id === selectedCategory
        );
      }
    }
    return false;
  };

  const getActiveSubCategories = () => {
    if (!activeMainCategory) return [];
    const mainCategory = categories.find(
      (cat) => cat.id === activeMainCategory
    );
    return mainCategory?.children || [];
  };

  return (
    <div className='w-full space-y-4'>
      {categories && categories.length > 0 ? (
        <div className='space-y-3'>
          {/* 一级分类导航 */}
          <div className='flex items-center flex-wrap gap-2'>
            <button
              type='button'
              onClick={() => {
                handleCategoryClick('all');
                setActiveMainCategory(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-[#1a1f2e] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
              }`}
            >
              <span>全部</span>
              {loadingCategory === 'all' && (
                <span className='w-3 h-3 border border-current border-t-transparent rounded-full animate-spin' />
              )}
            </button>

            {categories.map((category) => {
              const hasChildren =
                category.children && category.children.length > 0;
              const isMainSelected = selectedCategory === category.id;
              const isMainActive = activeMainCategory === category.id;
              const isInPath = isInActivePath(category.id);

              return (
                <button
                  type='button'
                  key={category.id}
                  onClick={() => handleMainCategoryClick(category.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isMainSelected
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : isMainActive || isInPath
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-100 dark:bg-[#1a1f2e] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  <span className='whitespace-nowrap'>{category.name}</span>
                  {hasChildren && (
                    <span
                      className={`text-[11px] px-1.5 py-0.2 rounded-md ${
                        isMainSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200/80 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {category.children?.length}
                    </span>
                  )}
                  {hasChildren && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isMainActive ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  )}
                  {loadingCategory === category.id && (
                    <span className='w-3 h-3 border border-current border-t-transparent rounded-full animate-spin' />
                  )}
                </button>
              );
            })}
          </div>

          {/* 二级子分类 */}
          {activeMainCategory && getActiveSubCategories().length > 0 && (
            <div className='bg-slate-50 dark:bg-[#0f131c] border border-slate-200/80 dark:border-white/10 rounded-xl p-3.5'>
              <div className='flex items-center gap-2 mb-2.5'>
                <span className='w-1 h-4 bg-emerald-500 rounded-full' />
                <span className='text-xs font-medium text-slate-500 dark:text-slate-400'>
                  {categories.find((cat) => cat.id === activeMainCategory)?.name}{' '}
                  子分类
                </span>
              </div>
              <div className='flex flex-wrap gap-2'>
                {getActiveSubCategories().map((child) => {
                  const isChildSelected = selectedCategory === child.id;

                  return (
                    <button
                      type='button'
                      key={child.id}
                      onClick={() => handleCategoryClick(child.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                        isChildSelected
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-white dark:bg-[#1a1f2e] text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200/80 dark:border-white/10'
                      }`}
                    >
                      {child.name}
                      {loadingCategory === child.id && (
                        <span className='inline-block ml-1.5 w-3 h-3 border border-current border-t-transparent rounded-full animate-spin' />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className='flex items-center justify-center py-8'>
          <div className='flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400'>
            <div className='w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin' />
            <span>正在加载分类...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default HorizontalCategoryTree;
