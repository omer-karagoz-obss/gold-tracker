import { motion } from 'framer-motion';
import { TrendingUp, Wallet, PieChart, History } from 'lucide-react';
import { triggerHaptic } from '../lib/assets';

export type TabId = 'dashboard' | 'portfolios' | 'insights' | 'history';

interface NavigationProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const TABS: Array<{ id: TabId; label: string; icon: typeof TrendingUp }> = [
  { id: 'dashboard', label: 'Piyasalar', icon: TrendingUp },
  { id: 'portfolios', label: 'Varlıklar', icon: Wallet },
  { id: 'insights', label: 'Analiz', icon: PieChart },
  { id: 'history', label: 'Satışlar', icon: History },
];

export function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <nav
      aria-label="Ana menü"
      className="fixed left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-[400px]"
      style={{ bottom: 'max(14px, env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="glass-nav rounded-full p-1.5 flex items-center justify-between gap-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id !== activeTab) {
                  triggerHaptic(5);
                  onTabChange(tab.id);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-full pressable-sm transition-colors ${
                isActive ? 'text-bullion' : 'text-ink-secondary hover-surface'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="kenz-nav-pill"
                  transition={{ type: 'spring', bounce: 0.14, duration: 0.34 }}
                  className="absolute inset-0 rounded-full bg-bullion-soft"
                />
              )}
              <Icon
                className="relative z-10 h-[20px] w-[20px]"
                strokeWidth={isActive ? 2.35 : 1.9}
              />
              <span
                className={`relative z-10 mt-0.5 text-[10.5px] leading-tight tracking-[0.01em] ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
