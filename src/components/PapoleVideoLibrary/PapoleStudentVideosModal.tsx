import { useState } from 'react';
import Button from '../Button/Button';
import Modal from '../Modal/Modal';
import Text from '../Text/Text';
import { MetricBox } from '../shared/MetricBox';
import { SectionTitle, UserHeader } from '../shared/ModalComponents';
import { SkeletonCard } from '../Skeleton/Skeleton';
import type { ColumnConfig } from '../TableProvider/TableProvider';
import type { BaseApiClient } from '../../types/api';
import type { PapoleStudentVideoRow } from '../../types/papoleVideos';
import {
  formatLastAccess,
  formatWatchClock,
  watchedTimeLabel,
} from './papoleVideoProgress.utils';
import { PapoleProgressTable, WatchStatusBadge } from './PapoleProgressParts';
import {
  usePapoleStudentVideos,
  type PapoleProgressQuery,
} from './usePapoleVideoProgress';

export interface PapoleStudentVideosModalProps {
  /** The host's API client */
  apiClient: BaseApiClient;
  /** The student's enrollment */
  userInstitutionId: string;
  onClose: () => void;
}

const FIRST_PAGE: PapoleProgressQuery = { page: 1, limit: 10, search: '' };

const COLUMNS: ColumnConfig<PapoleStudentVideoRow>[] = [
  {
    key: 'title',
    label: 'Vídeo',
    render: (_value, row) => (
      <Text size="sm" className="text-text-950">
        {row.title}
      </Text>
    ),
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
      watchedTimeLabel(row.watchedPercent, row.durationSeconds),
  },
  {
    key: 'lastInteraction',
    label: 'Último acesso',
    render: (_value, row) => formatLastAccess(row.lastInteraction),
  },
];

/**
 * The videos of the page the student's table shows: searched by title,
 * ignoring case and accents, then sliced. The API returns every video of the
 * student at once, in library order.
 *
 * @param videos - Every video of the student
 * @param query - The page and the search
 * @returns The videos that match and the page of them
 */
export const pageOfStudentVideos = (
  videos: PapoleStudentVideoRow[],
  query: PapoleProgressQuery
) => {
  const normalize = (text: string) =>
    text
      .normalize('NFD')
      .replaceAll(/\p{Diacritic}/gu, '')
      .toLowerCase();
  const search = normalize(query.search.trim());
  const matching = search
    ? videos.filter((video) => normalize(video.title).includes(search))
    : videos;
  const start = (query.page - 1) * query.limit;
  return {
    total: matching.length,
    rows: matching.slice(start, start + query.limit),
  };
};

/**
 * "Progresso em vídeos" (AE-3384): every video released to one student and
 * how they watched it, with the counts of each status and the time spent.
 */
export const PapoleStudentVideosModal = ({
  apiClient,
  userInstitutionId,
  onClose,
}: Readonly<PapoleStudentVideosModalProps>) => {
  const [query, setQuery] = useState(FIRST_PAGE);
  const { data, loading, error, retry } = usePapoleStudentVideos(
    apiClient,
    userInstitutionId
  );
  const page = pageOfStudentVideos(data?.videos ?? [], query);

  const content = (() => {
    if (error) {
      return (
        <div className="flex flex-col items-start gap-3" role="alert">
          <Text size="sm" className="text-error-600">
            Não foi possível carregar o progresso do estudante.
          </Text>
          <Button variant="outline" size="small" onClick={retry}>
            Tentar novamente
          </Button>
        </div>
      );
    }
    if (!data) {
      return (
        <div
          className="flex flex-col gap-4"
          data-testid="papole-student-videos-loading"
        >
          <SkeletonCard className="h-16" />
          <SkeletonCard className="h-24" />
          <SkeletonCard className="h-64" />
        </div>
      );
    }
    const { student, summary } = data;
    return (
      <>
        <UserHeader
          name={student.name}
          school={student.schoolName ?? ''}
          className={student.className ?? ''}
          year={student.schoolYearName ?? ''}
        />
        <section className="flex flex-col gap-3">
          <SectionTitle>Dados de visualização</SectionTitle>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricBox label="Vídeos assistidos" value={summary.watched} />
            <MetricBox label="Vídeos em andamento" value={summary.inProgress} />
            <MetricBox
              label="Vídeos não iniciados"
              value={summary.notStarted}
            />
            <MetricBox
              label="Tempo total em vídeo"
              value={formatWatchClock(summary.timeSpentMinutes)}
            />
          </div>
        </section>
        <PapoleProgressTable<PapoleStudentVideoRow>
          tableId="papole-student-videos"
          title="Dados por vídeo"
          rows={page.rows}
          columns={COLUMNS}
          total={page.total}
          loading={loading}
          itemLabel="vídeos"
          searchPlaceholder="Buscar vídeo"
          rowKey="id"
          emptyTitle="Nenhum vídeo encontrado"
          onQueryChange={setQuery}
        />
      </>
    );
  })();

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Progresso em vídeos"
      size="xl"
      contentClassName="max-h-[80vh] overflow-y-auto"
    >
      <div className="flex flex-col gap-6" data-testid="papole-student-videos">
        {content}
      </div>
    </Modal>
  );
};

export default PapoleStudentVideosModal;
