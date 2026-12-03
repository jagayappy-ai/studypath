import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NameSearch } from '@/components/search/NameSearch';

/** Search button in the header that opens a quick university-name search. */
export function HeaderSearch() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  const [path, setPath] = useState(location.pathname);
  if (path !== location.pathname) {
    setPath(location.pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="header-search"
        aria-label={open ? t('nameSearch.close') : t('nameSearch.open')}
        onClick={() => setOpen((v) => !v)}
        className="border-line bg-surface text-muted hover:text-ink grid size-11 place-items-center rounded-lg border"
      >
        {open ? <X className="size-4" aria-hidden /> : <Search className="size-4" aria-hidden />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            id="header-search"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="border-line bg-bg absolute inset-x-0 top-full border-b py-4 shadow-[var(--shadow-lift)]"
          >
            <div className="container-page max-w-2xl">
              <NameSearch hideLabel autoFocus onPicked={() => setOpen(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
