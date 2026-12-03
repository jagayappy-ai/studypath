import { Bookmark } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/StateMessage';
import { UniversityGrid } from '@/components/university/UniversityGrid';
import { useCollections } from '@/context/collections';
import { useUniversitiesByIds } from '@/hooks/queries';
import { useSeo } from '@/hooks/useSeo';

export default function FavoritesPage() {
  useSeo({ page: 'favorites', path: '/favorites' });
  const { t } = useTranslation();
  const { favorites } = useCollections();
  const { data, isLoading, isError, refetch } = useUniversitiesByIds(favorites);
  const items = data?.filter((u) => favorites.includes(u.id));

  return (
    <>
      <PageHeader title={t('favorites.title')} subtitle={t('favorites.subtitle')} />
      <div className="container-page py-8">
        <UniversityGrid
          items={favorites.length ? items : []}
          isLoading={favorites.length > 0 && isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          skeletonCount={Math.min(favorites.length, 6) || 3}
          empty={
            <EmptyState
              icon={Bookmark}
              title={t('favorites.emptyTitle')}
              text={t('favorites.emptyText')}
              action={<ButtonLink to="/universities">{t('favorites.browse')}</ButtonLink>}
            />
          }
        />
      </div>
    </>
  );
}
