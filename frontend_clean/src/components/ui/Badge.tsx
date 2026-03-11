'use client';

import { cn, statusColors } from '@/lib/utils';

interface BadgeProps {
  text: string;
  className?: string;
}

export default function Badge({ text, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        statusColors[text] || 'bg-gray-100 text-gray-800',
        className
      )}
    >
      {text.replace(/_/g, ' ')}
    </span>
  );
}
