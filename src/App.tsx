import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import type { AssetType, Investment, Sale } from './lib/supabase';
import { ASSET_META, triggerHaptic } from './lib/assets';
import { useStore } from './context/StoreContext';
import { useToast } from './context/ToastContext';
import { Auth } from './components/Auth';
import { Navigation, type TabId } from './components/Navigation';
import { MarketsView } from './components/MarketsView';
import { PortfoliosView } from './components/PortfoliosView';
import { InsightsView } from './components/InsightsView';
import { HistoryView } from './components/HistoryView';
import { AddEditInvestmentSheet } from './components/AddEditInvestmentSheet';
import { SellSheet } from './components/SellSheet';
import { InvestmentDetailSheet } from './components/InvestmentDetailSheet';
import { SaleDetailSheet } from './components/SaleDetailSheet';
import { BottomSheet } from './components/BottomSheet';
import { ProfileView } from './components/ProfileView';

const BALANCE_VISIBLE_KEY = 'isBalanceVisible';

export default function App() {
  const { mode, session, authLoading } = useStore();

  if (authLoading) {
    return (
      <div className="min-h-[100dvh] bg-canvas flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-bullion border-t-transparent animate-spin" />
      </div>
    );
  }

  if (mode === 'supabase' && !session) {
    return <Auth />;
  }

  return <MainShell key={session?.user?.id ?? 'local'} />;
}

function MainShell() {
  const { deleteInvestment, restoreInvestment, deleteSale, restoreSale } = useStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [isBalanceVisible, setIsBalanceVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(BALANCE_VISIBLE_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Sheets state
  const [addSheet, setAddSheet] = useState<{
    open: boolean;
    type?: AssetType;
    portfolioId?: string | null;
    editing?: Investment | null;
  }>({ open: false });

  const [sellTarget, setSellTarget] = useState<Investment | null>(null);
  const [detailTarget, setDetailTarget] = useState<Investment | null>(null);
  const [saleDetailTarget, setSaleDetailTarget] = useState<Sale | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(BALANCE_VISIBLE_KEY, JSON.stringify(isBalanceVisible));
    } catch {
      /* ignore */
    }
  }, [isBalanceVisible]);

  const openAdd = useCallback((type?: AssetType, portfolioId?: string | null) => {
    setAddSheet({ open: true, type, portfolioId, editing: null });
  }, []);

  const openEdit = useCallback((inv: Investment) => {
    setAddSheet({ open: true, editing: inv });
  }, []);

  const handleDeleteInvestment = useCallback(
    async (inv: Investment) => {
      const meta = ASSET_META[inv.type];
      const { removed, error } = await deleteInvestment(inv.id);
      if (error) {
        showToast({ type: 'error', message: error });
        return;
      }
      if (removed) {
        triggerHaptic(10);
        showToast({
          type: 'info',
          message: `${meta.name} silindi.`,
          actionLabel: 'Geri Al',
          onAction: () => {
            restoreInvestment(removed);
            showToast({ type: 'success', message: `${meta.name} geri yüklendi.` });
          },
        });
      }
    },
    [deleteInvestment, restoreInvestment, showToast]
  );

  const handleDeleteSale = useCallback(
    async (sale: Sale) => {
      const meta = ASSET_META[sale.type];
      const { removed, error } = await deleteSale(sale.id);
      if (error) {
        showToast({ type: 'error', message: error });
        return;
      }
      if (removed) {
        triggerHaptic(10);
        showToast({
          type: 'info',
          message: `${meta.name} satış kaydı silindi.`,
          actionLabel: 'Geri Al',
          onAction: () => {
            restoreSale(removed);
            showToast({ type: 'success', message: 'Satış kaydı geri yüklendi.' });
          },
        });
      }
    },
    [deleteSale, restoreSale, showToast]
  );

  return (
    <div className="app-shell bg-canvas text-ink-primary">
      {/* Main Scrollable Content (responsive centered mobile-first shell) */}
      <main
        className="mx-auto w-full max-w-[540px] px-4 pt-3"
        style={{ paddingBottom: 'calc(104px + env(safe-area-inset-bottom, 0px))' }}
      >
        <motion.div
          key={activeTab}
          initial={{ opacity: 0.65, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        >
          {activeTab === 'dashboard' && (
            <MarketsView
              isBalanceVisible={isBalanceVisible}
              onToggleBalance={() => setIsBalanceVisible((v) => !v)}
              onOpenAdd={(type) => openAdd(type)}
              onOpenInsights={() => setActiveTab('insights')}
              onOpenProfile={() => setProfileOpen(true)}
            />
          )}

          {activeTab === 'portfolios' && (
            <PortfoliosView
              isBalanceVisible={isBalanceVisible}
              onSelectInvestment={(inv) => setDetailTarget(inv)}
              onEditInvestment={openEdit}
              onSellInvestment={(inv) => setSellTarget(inv)}
              onOpenAdd={(portfolioId) => openAdd(undefined, portfolioId)}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsView
              isBalanceVisible={isBalanceVisible}
              onOpenProfile={() => setProfileOpen(true)}
              onOpenAdd={() => openAdd()}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              isBalanceVisible={isBalanceVisible}
              onSelectSale={(sale) => setSaleDetailTarget(sale)}
            />
          )}
        </motion.div>
      </main>

      {/* Floating Translucent Tab Bar */}
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Sheets */}
      <AddEditInvestmentSheet
        isOpen={addSheet.open}
        onClose={() => setAddSheet({ open: false })}
        initialType={addSheet.type}
        initialPortfolioId={addSheet.portfolioId}
        editingInvestment={addSheet.editing}
      />

      <SellSheet
        investment={sellTarget}
        isOpen={Boolean(sellTarget)}
        onClose={() => setSellTarget(null)}
      />

      <InvestmentDetailSheet
        investment={detailTarget}
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        onEdit={openEdit}
        onSell={(inv) => setSellTarget(inv)}
        onDelete={handleDeleteInvestment}
      />

      <SaleDetailSheet
        sale={saleDetailTarget}
        isOpen={Boolean(saleDetailTarget)}
        onClose={() => setSaleDetailTarget(null)}
        onDelete={handleDeleteSale}
      />

      <BottomSheet
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Profil & Ayarlar"
        maxWidthClass="max-w-md"
      >
        <ProfileView />
      </BottomSheet>
    </div>
  );
}
