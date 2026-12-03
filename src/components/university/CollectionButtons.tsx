import { Bookmark, BookmarkCheck, GitCompareArrows } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCollections } from '@/context/collections';
import { useToast } from '@/context/toast';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

type Look = 'button' | 'icon';

export function SaveButton({
  id,
  name,
  look = 'button',
  className,
}: {
  id: string;
  name: string;
  look?: Look;
  className?: string;
}) {
  const { t } = useTranslation();
  const { isFavorite, toggleFavorite } = useCollections();
  const saved = isFavorite(id);
  const Icon = saved ? BookmarkCheck : Bookmark;
  const label = `${saved ? t('common.saved') : t('common.save')}: ${name}`;

  if (look === 'icon') {
    return (
      <button
        type="button"
        onClick={() => toggleFavorite(id)}
        aria-pressed={saved}
        aria-label={label}
        title={saved ? t('common.saved') : t('common.save')}
        className={cn(
          'grid size-11 place-items-center rounded-full shadow-[var(--shadow-soft)] backdrop-blur transition-colors',
          saved ? 'bg-accent text-[#2b1a00]' : 'bg-surface/90 text-ink hover:bg-surface',
          className,
        )}
      >
        <Icon className="size-4" aria-hidden />
      </button>
    );
  }
  return (
    <Button
      variant={saved ? 'accent' : 'outline'}
      onClick={() => toggleFavorite(id)}
      aria-pressed={saved}
      aria-label={label}
      className={className}
    >
      <Icon className="size-4" aria-hidden />
      {saved ? t('common.saved') : t('common.save')}
    </Button>
  );
}

export function CompareButton({
  id,
  name,
  size = 'md',
  className,
}: {
  id: string;
  name: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const { t } = useTranslation();
  const { isCompared, toggleCompare } = useCollections();
  const { notify } = useToast();
  const active = isCompared(id);
  return (
    <Button
      variant={active ? 'secondary' : 'ghost'}
      size={size}
      aria-pressed={active}
      aria-label={`${active ? t('common.inCompare') : t('common.compare')}: ${name}`}
      onClick={() => {
        if (!toggleCompare(id)) notify(t('university.compareFull'));
      }}
      className={className}
    >
      <GitCompareArrows className="size-4" aria-hidden />
      {active ? t('common.inCompare') : t('common.compare')}
    </Button>
  );
}
