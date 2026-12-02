import { Skeleton } from './Skeleton';

export function PageLoader() {
  return (
    <div className="container-page py-12" role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-9 w-2/3 max-w-md" />
      <Skeleton className="mt-4 h-5 w-full max-w-xl" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-72" />
        ))}
      </div>
    </div>
  );
}
