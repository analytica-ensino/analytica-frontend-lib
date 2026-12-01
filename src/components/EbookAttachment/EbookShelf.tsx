import type { ReactNode } from 'react';
import { LibraryGrid } from '../shared/LibraryScreen/LibraryGrid';

export interface EbookShelfProps {
  loading: boolean;
  error: boolean;
  /** Nothing matches the filters */
  empty: boolean;
  onRetry: () => void;
  /** The cards (`<li>`), when there are books */
  children: ReactNode;
}

/**
 * The books of a staff library screen, or what stands in for them: the
 * skeletons while loading, the error with a retry, or "Nenhum livro
 * encontrado".
 */
export const EbookShelf = ({
  loading,
  error,
  empty,
  onRetry,
  children,
}: Readonly<EbookShelfProps>) => (
  <LibraryGrid
    loading={loading}
    error={error}
    empty={empty}
    onRetry={onRetry}
    errorText="Não foi possível carregar os livros."
    emptyTitle="Nenhum livro encontrado"
    skeletonClassName="aspect-[2/3]"
    loadingTestId="ebook-shelf-loading"
  >
    {children}
  </LibraryGrid>
);
