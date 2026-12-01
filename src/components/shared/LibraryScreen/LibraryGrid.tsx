import type { ReactNode } from 'react';
import Button from '../../Button/Button';
import EmptyState from '../../EmptyState/EmptyState';
import { SkeletonRounded } from '../../Skeleton/Skeleton';
import Text from '../../Text/Text';

/** The grid of a staff library screen: two columns on a phone, six on a computer. */
const LIBRARY_GRID =
  'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6';

export interface LibraryGridProps {
  readonly loading: boolean;
  readonly error: boolean;
  /** Nothing matches the filters */
  readonly empty: boolean;
  readonly onRetry: () => void;
  /** e.g. "Não foi possível carregar os livros." */
  readonly errorText: string;
  /** e.g. "Nenhum livro encontrado" */
  readonly emptyTitle: string;
  /** The shape of a skeleton card, e.g. "aspect-[2/3]" */
  readonly skeletonClassName: string;
  readonly loadingTestId: string;
  /** The cards (`<li>`), when there are items */
  readonly children: ReactNode;
}

/**
 * The items of a staff library screen (books, videos), or what stands in for
 * them: the skeletons while loading, the error with a retry, or the empty
 * state. The error wins over everything else.
 */
export const LibraryGrid = ({
  loading,
  error,
  empty,
  onRetry,
  errorText,
  emptyTitle,
  skeletonClassName,
  loadingTestId,
  children,
}: LibraryGridProps) => {
  if (error) {
    return (
      <div className="flex flex-col items-start gap-3" role="alert">
        <Text size="sm" className="text-error-600">
          {errorText}
        </Text>
        <Button variant="outline" size="small" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (loading) {
    return (
      <div className={LIBRARY_GRID} data-testid={loadingTestId}>
        {Array.from({ length: 6 }, (_, index) => (
          <SkeletonRounded
            key={index}
            className={`${skeletonClassName} w-full`}
          />
        ))}
      </div>
    );
  }
  if (empty) {
    return (
      <EmptyState
        title={emptyTitle}
        description="Tente outros filtros ou outra busca."
        size="compact"
      />
    );
  }
  return <ul className={LIBRARY_GRID}>{children}</ul>;
};
