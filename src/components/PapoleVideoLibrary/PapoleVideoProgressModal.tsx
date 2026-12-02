import { useState } from 'react';
import { ClockIcon } from '@phosphor-icons/react/dist/csr/Clock';
import { FilmStripIcon } from '@phosphor-icons/react/dist/csr/FilmStrip';
import { UserCircleIcon } from '@phosphor-icons/react/dist/csr/UserCircle';
import Button from '../Button/Button';
import Modal from '../Modal/Modal';
import Text from '../Text/Text';
import { MetricBox } from '../shared/MetricBox';
import { SectionTitle } from '../shared/ModalComponents';
import { SkeletonCard } from '../Skeleton/Skeleton';
import type { ColumnConfig } from '../TableProvider/TableProvider';
import type { BaseApiClient } from '../../types/api';
import type {
  PapoleProgressFilters,
  PapoleVideoDetail,
  PapoleVideoStudentRow,
} from '../../types/papoleVideos';
import {
  formatVideoDuration,
  videoAgeGroupLabel,
} from './papoleVideoLibrary.utils';
import {
  NO_PROGRESS_FILTERS,
  formatLastAccess,
  formatWatchClock,
  progressFiltersKey,
  watchedTimeLabel,
} from './papoleVideoProgress.utils';
import {
  PapoleProgressFilterSelects,
  PapoleProgressTable,
  StudentNameCell,
  WatchStatusBadge,
} from './PapoleProgressParts';
import {
  usePapoleProgressFilterOptions,
  usePapoleVideoStudents,
  type PapoleProgressQuery,
} from './usePapoleVideoProgress';

export interface PapoleVideoProgressModalProps {
  /** The host's API client */
  apiClient: BaseApiClient;
  /** The video whose progress is shown */
  video: PapoleVideoDetail;
  isOpen: boolean;
  onClose: () => void;
}

const FIRST_PAGE: PapoleProgressQuery = { page: 1, limit: 10, search: '' };

/** The columns of the students' table. */
const columns = (
  durationSeconds: number
): ColumnConfig<PapoleVideoStudentRow>[] => [
  {
    key: 'name',
    label: 'Nome',
    render: (_value, row) => <StudentNameCell name={row.name} />,
  },
  {
    key: 'status',
    label: 'Status',
    render: (_value, row) => <WatchStatusBadge watching={row} />,
  },
  {
    key: 'watchedPercent',
    label: 'Tempo assistido',
    render: (_value, row) =>
      watchedTimeLabel(row.watchedPercent, durationSeconds),
  },
  {
    key: 'lastInteraction',
    label: 'Último acesso',
    render: (_value, row) => formatLastAccess(row.lastInteraction),
  },
];

/**
 * "Progresso do vídeo" (AE-3384): how the students of the teacher's or
 * manager's scope watched one video. Filtered by school year and class, with
 * the counts of each status and the time spent, and the students a page at a
 * time. Only what the students watched themselves counts: a video played to
 * the class, in class mode, records nothing.
 */
export const PapoleVideoProgressModal = ({
  apiClient,
  video,
  isOpen,
  onClose,
}: Readonly<PapoleVideoProgressModalProps>) => {
  const [filters, setFilters] =
    useState<PapoleProgressFilters>(NO_PROGRESS_FILTERS);
  const [query, setQuery] = useState(FIRST_PAGE);
  const options = usePapoleProgressFilterOptions(apiClient);
  const progress = usePapoleVideoStudents(
    apiClient,
    isOpen ? video.id : null,
    query,
    filters
  );

  const summary = progress.data?.summary;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Progresso do vídeo"
      size="xl"
      contentClassName="max-h-[80vh] overflow-y-auto"
    >
      <div className="flex flex-col gap-6" data-testid="papole-video-progress">
        <div className="flex flex-col gap-2 border-b border-border-50 pb-4">
          <Text size="md" weight="bold" className="text-text-950">
            {video.title}
          </Text>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-text-700">
            <li className="flex items-center gap-2">
              <ClockIcon size={18} aria-hidden="true" />
              <Text as="span" size="sm">
                {formatVideoDuration(video.durationSeconds)}
              </Text>
            </li>
            <li className="flex items-center gap-2">
              <FilmStripIcon size={18} aria-hidden="true" />
              <Text as="span" size="sm">
                {video.style}
              </Text>
            </li>
            <li className="flex items-center gap-2">
              <UserCircleIcon size={18} aria-hidden="true" />
              <Text as="span" size="sm">
                {videoAgeGroupLabel(video)}
              </Text>
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle>Filtros</SectionTitle>
          <PapoleProgressFilterSelects
            options={options.data}
            filters={filters}
            onChange={(next) => {
              setFilters(next);
              setQuery((previous) => ({ ...previous, page: 1 }));
            }}
          />
        </div>

        {progress.error ? (
          <div className="flex flex-col items-start gap-3" role="alert">
            <Text size="sm" className="text-error-600">
              Não foi possível carregar o progresso do vídeo.
            </Text>
            <Button variant="outline" size="small" onClick={progress.retry}>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <>
            <section className="flex flex-col gap-3">
              <SectionTitle>Dados de visualização</SectionTitle>
              {summary ? (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <MetricBox
                    label="Vídeos assistidos"
                    value={summary.watched}
                  />
                  <MetricBox
                    label="Vídeos em andamento"
                    value={summary.inProgress}
                  />
                  <MetricBox
                    label="Vídeos não iniciados"
                    value={summary.notStarted}
                  />
                  <MetricBox
                    label="Tempo total em vídeo"
                    value={formatWatchClock(summary.timeSpentMinutes)}
                  />
                </div>
              ) : (
                <SkeletonCard className="h-24" />
              )}
            </section>

            <PapoleProgressTable<PapoleVideoStudentRow>
              // Starts over from page 1 when the filters change
              key={progressFiltersKey(filters)}
              tableId="papole-video-progress"
              title="Dados por estudante"
              rows={progress.data?.students ?? []}
              columns={columns(video.durationSeconds)}
              total={progress.data?.pagination.total ?? 0}
              loading={progress.loading}
              itemLabel="estudantes"
              searchPlaceholder="Buscar estudante"
              rowKey="userInstitutionId"
              emptyTitle="Nenhum estudante encontrado"
              onQueryChange={setQuery}
            />
          </>
        )}
      </div>
    </Modal>
  );
};

export default PapoleVideoProgressModal;
