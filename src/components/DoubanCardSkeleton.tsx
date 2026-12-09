import { ImagePlaceholder } from '@/components/ImagePlaceholder';

const DoubanCardSkeleton = () => {
  return (
    <div className='w-full'>
      <div className='relative w-full flex flex-col'>
        <ImagePlaceholder aspectRatio='aspect-[2/3]' />
        <div className='mt-2.5 flex justify-center'>
          <div className='h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded animate-pulse' />
        </div>
      </div>
    </div>
  );
};

export default DoubanCardSkeleton;
