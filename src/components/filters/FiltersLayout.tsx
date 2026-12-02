import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';

interface FiltersLayoutProps {
  sidebar: ReactNode;
  toolbar: ReactNode;
  children: ReactNode;
  activeCount: number;
  onReset: () => void;
  total?: number;
}

/** Sticky sidebar on desktop, slide-over drawer on mobile. */
export function FiltersLayout({
  sidebar,
  toolbar,
  children,
  activeCount,
  onReset,
  total,
}: FiltersLayoutProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const head = (
    <div className="flex items-center justify-between">
      <h2 className="font-display text-lg font-bold">{t('filters.title')}</h2>
      {activeCount > 0 && (
        <button
          type="button"
          onClick={onReset}
          className="text-primary text-sm font-semibold hover:underline"
        >
          {t('common.clearAll')}
        </button>
      )}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[272px_1fr]">
      <aside aria-label={t('filters.title')} className="hidden lg:block">
        <div className="card sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto px-5 py-4">
          {head}
          {sidebar}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            className="lg:hidden"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            {t('common.filters')}
            {activeCount > 0 && (
              <span className="bg-accent grid size-5 place-items-center rounded-full text-xs font-bold text-[#2b1a00]">
                {activeCount}
              </span>
            )}
          </Button>
          {toolbar}
        </div>
        {children}
      </div>

      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={t('filters.title')}
          >
            <motion.div
              className="absolute inset-0 bg-black/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.22 }}
              className="bg-surface absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col shadow-[var(--shadow-lift)]"
            >
              <div className="border-line flex items-center gap-3 border-b px-5 py-4">
                <div className="flex-1">{head}</div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t('nav.closeMenu')}
                  className="hover:bg-surface-2 grid size-9 place-items-center rounded-lg"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5">{sidebar}</div>
              <div className="border-line border-t p-4">
                <Button className="w-full" onClick={() => setOpen(false)}>
                  {t('common.showResults')}
                  {total !== undefined && ` (${total})`}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
