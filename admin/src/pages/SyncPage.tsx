import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { getSyncRuns, requestSync } from '../api';
import { SyncRuns } from '../SyncRuns';
import { Card, ErrorBox, PageTitle } from '../ui';

export default function SyncPage() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const [error, setError] = useState<unknown>(null);
  const runs = useQuery({
    queryKey: ['admin', 'syncRuns', 30],
    queryFn: () => getSyncRuns(30),
    // Keep checking while a sync waits or runs.
    refetchInterval: (q) =>
      q.state.data?.some((r) => r.status === 'requested' || r.status === 'running') ? 15000 : false,
  });
  const busy = runs.data?.some((r) => r.status === 'requested' || r.status === 'running') ?? false;
  const start = useMutation({
    mutationFn: requestSync,
    onSuccess: () => {
      setError(null);
      notify(t('admin.sync.requested'));
      void client.invalidateQueries({ queryKey: ['admin', 'syncRuns'] });
    },
    onError: setError,
  });

  return (
    <>
      <PageTitle
        title={t('admin.sync.title')}
        text={t('admin.sync.text')}
        action={
          <Button
            onClick={() => start.mutate()}
            disabled={start.isPending || busy}
            data-testid="sync-start"
          >
            {start.isPending || busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="size-4" aria-hidden />
            )}
            {busy ? t('admin.sync.waiting') : t('admin.sync.start')}
          </Button>
        }
      />
      <div className="space-y-4">
        <ErrorBox error={error ?? runs.error} />
        <Card title={t('admin.sync.history')} text={t('admin.sync.schedule')}>
          {runs.data ? <SyncRuns runs={runs.data} /> : <Skeleton className="h-40 w-full" />}
        </Card>
      </div>
    </>
  );
}
