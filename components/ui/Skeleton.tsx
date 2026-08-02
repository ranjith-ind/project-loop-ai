import React from 'react';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-[#222222] rounded animate-pulse ${className}`} />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 w-full">
      <Skeleton className="w-1/3 h-5 mb-4" />
      <Skeleton className="w-full h-4 mb-2" />
      <Skeleton className="w-5/6 h-4" />
    </div>
  );
}

export function SkeletonKPI() {
  return (
    <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 w-full">
      <Skeleton className="w-24 h-4 mb-4" />
      <Skeleton className="w-16 h-8 mb-2" />
      <Skeleton className="w-20 h-3" />
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="w-full border border-[#2A2A2A] rounded-[18px] overflow-hidden bg-[#181818]">
      <div className="flex border-b border-[#2A2A2A] p-4 gap-4">
        <Skeleton className="w-1/4 h-4" />
        <Skeleton className="w-1/4 h-4" />
        <Skeleton className="w-1/4 h-4" />
        <Skeleton className="w-1/4 h-4" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex border-b border-[#2A2A2A] last:border-0 p-4 gap-4">
          <Skeleton className="w-1/4 h-4" />
          <Skeleton className="w-1/4 h-4" />
          <Skeleton className="w-1/4 h-4" />
          <Skeleton className="w-1/4 h-4" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonText({ width = 'w-32', className = '' }: { width?: string, className?: string }) {
  return <Skeleton className={`h-4 ${width} ${className}`} />;
}
