import { ChartDonutIcon } from '@phosphor-icons/react/dist/csr/ChartDonut';
import Button from '../Button/Button';
import Text from '../Text/Text';
import TablePagination from '../Table/TablePagination';
import { cn } from '../../utils/utils';
import type { BaseApiClient } from '../../types/api';
import { PapoleVideoCard } from './PapoleVideoCard';
import { PapoleVideoDetails } from './PapoleVideoDetails';
import { PapoleVideoLibraryFilters } from './PapoleVideoLibraryFilters';
import { PapoleProgressByStudent } from './PapoleProgressByStudent';
import {
  PAPOLE_VIDEO_LIBRARY_PAGE_SIZE,
  videoCountLabel,
} from './papoleVideoLibrary.utils';
import { usePapoleVideoLibrary } from './usePapoleVideoLibrary';
import { usePapoleVideoLibraryFilters } from './usePapoleVideoLibraryFilters';
import { LibraryGrid } from '../shared/LibraryScreen/LibraryGrid';
import {
  LibraryOverlay,
  useLibraryOverlay,
} from '../shared/LibraryScreen/LibraryOverlay';

export interface PapoleVideoLibraryProps {
  /** The host's API client */
  apiClient: BaseApiClient;
  className?: string;
}

/**
 * "Biblioteca de vídeos" of the teacher and the manager in the Papolê
 * (AE-3382): the videos of the school years they see, filtered by collection,
 * experience field and BNCC code and searched, a page at a time. A video opens
 * over the whole screen with its player, its sheet and its Guia do
 * Professor; going back returns to the library as it was. "Progresso por
 * estudante" opens the same way, with every student and the videos they
 * watched (AE-3384).
 */
export const PapoleVideoLibrary = ({
  apiClient,
  className,
}: Readonly<PapoleVideoLibraryProps>) => {
  const filterState = usePapoleVideoLibraryFilters();
  const library = usePapoleVideoLibrary(apiClient, filterState.filters);
  const opened = useLibraryOverlay();
  const progressPage = useLibraryOverlay();

  const ready = !library.loading && !library.error;

  return (
    <div
      className={cn('flex w-full flex-col gap-4', className)}
      data-testid="papole-video-library"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Text as="h1" size="xl" weight="bold" className="text-text-950">
          Biblioteca de vídeos
        </Text>
        <Button
          size="small"
          onClick={() => progressPage.open('students')}
          iconLeft={<ChartDonutIcon size={18} />}
        >
          Progresso por estudante
        </Button>
      </div>

      <PapoleVideoLibraryFilters state={filterState} facets={library.facets} />

      {ready && (
        <Text
          size="sm"
          weight="medium"
          className="border-t border-border-100 pt-4 text-text-800"
        >
          {videoCountLabel(library.total)}
        </Text>
      )}

      <LibraryGrid
        loading={library.loading}
        error={library.error}
        empty={library.items.length === 0}
        onRetry={library.retry}
        errorText="Não foi possível carregar os vídeos."
        emptyTitle="Nenhum vídeo encontrado"
        skeletonClassName="aspect-[4/5]"
        loadingTestId="papole-video-grid-loading"
      >
        {library.items.map((video) => (
          <PapoleVideoCard
            key={video.id}
            video={video}
            onOpen={() => opened.open(video.id)}
          />
        ))}
      </LibraryGrid>

      {ready && library.total > 0 && (
        <TablePagination
          totalItems={library.total}
          currentPage={library.page}
          totalPages={library.totalPages}
          itemsPerPage={PAPOLE_VIDEO_LIBRARY_PAGE_SIZE}
          onPageChange={library.goToPage}
          itemLabel="vídeos"
        />
      )}

      {opened.openId && (
        <LibraryOverlay
          label="Vídeo da biblioteca"
          onClose={opened.close}
          className="overflow-y-auto"
          data-testid="papole-video-library-video"
        >
          <PapoleVideoDetails
            apiClient={apiClient}
            videoId={opened.openId}
            onBack={opened.close}
            className="mx-auto max-w-[1150px] px-4 py-6"
          />
        </LibraryOverlay>
      )}

      {progressPage.openId && (
        <LibraryOverlay
          label="Progresso por estudante"
          onClose={progressPage.close}
          // Off-white, so the white cards, rows and search stand out
          className="overflow-y-auto bg-secondary-50"
          data-testid="papole-video-library-progress"
        >
          <PapoleProgressByStudent
            apiClient={apiClient}
            onBack={progressPage.close}
            className="mx-auto max-w-[1150px] px-4 py-6"
          />
        </LibraryOverlay>
      )}
    </div>
  );
};

export default PapoleVideoLibrary;
