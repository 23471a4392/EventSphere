import React from 'react';

interface CardSkeletonProps {
  count?: number;
  columnsClass?: string;
  heightClass?: string;
}

/** Reusable accessible skeleton grid shown while marketplace cards load. */
export function CardSkeleton({
  count = 6,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  heightClass = 'h-56',
}: CardSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className={`grid gap-4 ${columnsClass}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`${heightClass} animate-pulse rounded-xl border border-ivory-200 bg-ivory-200/80`}
        />
      ))}
    </div>
  );
}
