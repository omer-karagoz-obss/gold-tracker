import { useRef, useState } from 'react';
import {
  User,
  Download,
  Upload,
  RotateCcw,
  LogOut,
  Database,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import { useTheme, type ThemePreference } from '../context/ThemeContext';
import { useStore } from '../context/StoreContext';
import { usePrices } from '../context/PricesContext';
import { useToast } from '../context/ToastContext';
import { SegmentedControl } from './SegmentedControl';
import { ConfirmSheet } from './ConfirmSheet';
import { triggerHaptic } from '../lib/assets';

const THEME_OPTIONS: Array<{ id: ThemePreference; label: string }> = [
  { id: 'system', label: 'Sistem' },
  { id: 'light', label: 'Açık' },
  { id: 'dark', label: 'Koyu' },
];

export function ProfileView() {
  const { preference, setPreference } = useTheme();
  const { mode, user, investments, portfolios, sales, exportBackup, importBackup, resetDemoData, signOut } =
    useStore();
  const { lastUpdated, sourceStatus, refreshing, refreshPrices } = usePrices();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kenz-yedek-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    triggerHaptic(8);
    showToast({ type: 'success', message: 'Yedek dosyası indirildi.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = importBackup(text);
    if (res.ok) {
      triggerHaptic(10);
      showToast({ type: 'success', message: 'Yedek başarıyla geri yüklendi.' });
    } else {
      showToast({ type: 'error', message: res.error || 'İçe aktarma başarısız.' });
    }
  };

  const handleRefresh = async () => {
    const ok = await refreshPrices();
    showToast({
      type: ok ? 'success' : 'error',
      message: ok ? 'Piyasa fiyatları güncellendi.' : 'Fiyatlara şu an ulaşılamadı.',
    });
  };

  const displayName =
    mode === 'local'
      ? 'Kenz Yerel Kullanıcı'
      : user?.is_anonymous
        ? 'Misafir Kullanıcı'
        : (user?.user_metadata?.full_name as string) || user?.email || 'Hesabım';

  const statusLabel =
    sourceStatus === 'live'
      ? 'Canlı API'
      : sourceStatus === 'cached'
        ? 'Önbellek'
        : 'Referans Veri';

  return (
    <div className="space-y-6 pb-8">
      {/* User Summary */}
      <div className="flex items-center gap-4 surface-card rounded-2xl p-4">
        <div className="h-14 w-14 rounded-2xl bg-bullion-soft text-bullion flex items-center justify-center shrink-0">
          <User className="h-7 w-7" strokeWidth={1.8} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold tracking-[-0.015em] text-ink-primary truncate">
            {displayName}
          </p>
          <div className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-secondary">
            {mode === 'local' ? (
              <>
                <HardDrive className="h-3.5 w-3.5 text-bullion" />
                <span>Yerel Mod · Örnek veriler tarayıcıda saklanır</span>
              </>
            ) : (
              <>
                <Database className="h-3.5 w-3.5 text-gain" />
                <span>Supabase ile senkronize</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { label: 'Varlık', value: investments.length },
          { label: 'Liste', value: portfolios.length },
          { label: 'Satış', value: sales.length },
        ].map((stat) => (
          <div key={stat.label} className="surface-card rounded-2xl py-3 px-2 text-center">
            <p className="text-[20px] font-bold text-ink-primary tabular-nums">{stat.value}</p>
            <p className="text-[12px] text-ink-secondary mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Appearance */}
      <div className="space-y-2.5">
        <h3 className="text-[13px] font-semibold text-ink-secondary px-1">Görünüm</h3>
        <SegmentedControl
          options={THEME_OPTIONS}
          value={preference}
          onChange={(pref) => {
            triggerHaptic(5);
            setPreference(pref);
          }}
          layoutId="kenz-theme-seg"
          className="w-full"
        />
      </div>

      {/* Market Data Status */}
      <div className="surface-card rounded-2xl divide-y divide-hairline overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 gap-3">
          <div>
            <p className="text-[15px] font-medium text-ink-primary">Piyasa Verisi</p>
            <p className="text-[12.5px] text-ink-secondary mt-0.5 tabular-nums">
              {statusLabel}
              {lastUpdated
                ? ` · ${lastUpdated.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="pressable-sm inline-flex items-center gap-1.5 rounded-xl bg-bullion-soft px-3 py-2 text-[13px] font-semibold text-bullion"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Yenile
          </button>
        </div>
      </div>

      {/* Data Management */}
      <div className="space-y-2.5">
        <h3 className="text-[13px] font-semibold text-ink-secondary px-1">Veri Yönetimi</h3>
        <div className="surface-card rounded-2xl divide-y divide-hairline overflow-hidden">
          <button
            type="button"
            onClick={handleExport}
            className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover-surface pressable-sm"
          >
            <Download className="h-[18px] w-[18px] text-bullion shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-ink-primary">Yedek İndir (JSON)</p>
              <p className="text-[12.5px] text-ink-secondary">Tüm varlık, liste ve satış kayıtları</p>
            </div>
          </button>

          {mode === 'local' && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover-surface pressable-sm"
              >
                <Upload className="h-[18px] w-[18px] text-bullion shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-ink-primary">Yedek Geri Yükle</p>
                  <p className="text-[12.5px] text-ink-secondary">Daha önce indirilen JSON dosyasını yükle</p>
                </div>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportFile}
              />

              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover-surface pressable-sm"
              >
                <RotateCcw className="h-[18px] w-[18px] text-loss shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-loss">Örnek Verileri Sıfırla</p>
                  <p className="text-[12.5px] text-ink-secondary">Varsayılan portföyü yeniden yükler</p>
                </div>
              </button>
            </>
          )}
        </div>
      </div>

      {mode === 'supabase' && (
        <button
          type="button"
          onClick={signOut}
          className="w-full surface-card rounded-2xl py-3.5 px-4 flex items-center justify-center gap-2 text-loss font-semibold pressable hover-surface"
        >
          <LogOut className="h-4.5 w-4.5" />
          Çıkış Yap
        </button>
      )}

      <ConfirmSheet
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          triggerHaptic(10);
          showToast({ type: 'info', message: 'Örnek portföy verileri sıfırlandı.' });
        }}
        title="Örnek Verileri Sıfırla"
        message="Yerel tarayıcıdaki tüm değişiklikleriniz silinip varsayılan örnek portföy geri yüklenecek."
        confirmLabel="Sıfırla"
      />
    </div>
  );
}
