import { memo } from 'react';
import type { AssetType } from '../lib/supabase';
import { ASSET_META } from '../lib/assets';

interface AssetBadgeProps {
  type: AssetType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-9 w-9 rounded-xl', icon: 'h-4 w-4' },
  md: { box: 'h-10 w-10 rounded-xl', icon: 'h-[18px] w-[18px]' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6' },
};

export const AssetBadge = memo(function AssetBadge({
  type,
  size = 'md',
  className = '',
}: AssetBadgeProps) {
  const meta = ASSET_META[type];
  const Icon = meta.icon;
  const dims = SIZE_MAP[size];

  return (
    <div
      className={`${dims.box} flex items-center justify-center shrink-0 ${className}`}
      style={{
        backgroundColor: meta.badgeBg,
        color: meta.badgeColor,
      }}
      aria-hidden="true"
    >
      <Icon className={dims.icon} strokeWidth={1.9} />
    </div>
  );
});
