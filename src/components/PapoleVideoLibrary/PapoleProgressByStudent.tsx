import { useState } from 'react';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft';
import { ChalkboardTeacherIcon } from '@phosphor-icons/react/dist/csr/ChalkboardTeacher';
import { ClockIcon } from '@phosphor-icons/react/dist/csr/Clock';
import { MonitorPlayIcon } from '@phosphor-icons/react/dist/csr/MonitorPlay';
import { UsersThreeIcon } from '@phosphor-icons/react/dist/csr/UsersThree';
import Button from '../Button/Button';
import IconButton from '../IconButton/IconButton';
import { SkeletonCard } from '../Skeleton/Skeleton';
import Text from '../Text/Text';
import { TimeCard, type TimeCardData } from '../TimeReport/TimeReport';
import type { ColumnConfig } from '../TableProvider/TableProvider';
import { cn } from '../../utils/utils';
import { MISSING_VALUE, formatCount } from '../../utils/reportFormat';
import type { BaseApiClient } from '../../types/api';
import type {
  PapoleProgressFilters,
  PapoleProgressStudentRow,
  PapoleProgressStudentsData,
} from '../../types/papoleVideos';
import {
  NO_PROGRESS_FILTERS,
  formatWatchHours,
  progressFiltersKey,
} from './papoleVideoProgress.utils';
import {
  PapoleProgressFilterSelects,
  PapoleProgressTable,
  StudentNameCell,
} from './PapoleProgressParts';
import { PapoleStudentVideosModal } from './PapoleStudentVideosModal';
import {
  usePapoleProgressFilterOptions,
  usePapoleProgressStudents,
  type PapoleProgressQuery,
} from './usePapoleVideoProgress';

export interface PapoleProgressByStudentProps {
  /** The host's API client */
  apiClient: BaseApiClient;
  /** Back to the library */
  onBack: () => void;
  className?: string;
}

const FIRST_PAGE: PapoleProgressQuery = { page: 1, limit: 10, search: '' };

/** A count as a table cell. */
const countCell = (value: unknown) => formatCount(Number(value));

const COLUMNS: ColumnConfig<PapoleProgressStudentRow>[] = [
  {
    key: 'name',
    label: 'Nome',
    render: (_value, row) => <StudentNameCell name={row.name} />,
  },
  {
    key: 'schoolName',
    label: 'Escola',
    render: (_value, row) => row.schoolName ?? MISSING_VALUE,
  },
  {
    key: 'schoolYearName',
    label: 'Ano',
    render: (_value, row) => row.schoolYearName ?? MISSING_VALUE,
  },
  {
    key: 'className',
    label: 'Turma',
    render: (_value, row) => row.className ?? MISSING_VALUE,
  },
  { key: 'watched', label: 'Vídeos assistidos', render: countCell },
  { key: 'inProgress', label: 'Vídeos em andamento', render: countCell },
  { key: 'notStarted', label: 'Vídeos não iniciados', render: countCell },
];

/**
 * The cards of the page.
 *
 * @param summary - The counts of the filtered students
 * @returns One card per figure
 */
const summaryCards = (
  summary: PapoleProgressStudentsData['summary']
): TimeCardData[] => [
  {
    id: 'watched-videos',
    label: 'Vídeos assistidos',
    value: formatCount(summary.watchedVideos),
    icon: <MonitorPlayIcon size={16} />,
  },
  {
    id: 'total-students',
    label: 'Total de estudantes',
    value: formatCount(summary.totalStudents),
    icon: <ChalkboardTeacherIcon size={16} />,
  },
  {
    id: 'classes',
    label: 'Turmas',
    value: formatCount(summary.classCount),
    icon: <UsersThreeIcon size={16} />,
  },
  {
    id: 'time-spent',
    label: 'Tempo em vídeos',
    value: formatWatchHours(summary.timeSpentMinutes),
    icon: <ClockIcon size={16} />,
  },
];

/**
 * "Progresso por estudante" (AE-3384): every student of the teacher's or
 * manager's scope and how many of the videos released to them they watched,
 * have in progress and have not started. Filtered by school year and class,
 * with the cards of the filtered students; a student opens their videos.
 */
export const PapoleProgressByStudent = ({
  apiClient,
  onBack,
  className,
}: Readonly<PapoleProgressByStudentProps>) => {
  const [filters, setFilters] =
    useState<PapoleProgressFilters>(NO_PROGRESS_FILTERS);
  const [query, setQuery] = useState(FIRST_PAGE);
  const [openStudentId, setOpenStudentId] = useState<string | null>(null);
  const options = usePapoleProgressFilterOptions(apiClient);
  const progress = usePapoleProgressStudents(apiClient, query, filters);

  const summary = progress.data?.summary;

  return (
    <div
      className={cn('flex w-full flex-col gap-6', className)}
      data-testid="papole-progress-by-student"
    >
      <header className="flex flex-wrap items-center gap-3">
        <IconButton
          icon={<CaretLeftIcon size={20} />}
          onClick={onBack}
          aria-label="Voltar para a biblioteca de vídeos"
          className="shrink-0"
        />
        <Text
          as="h1"
          size="xl"
          weight="bold"
          className="min-w-0 flex-1 text-text-950"
        >
          Progresso por estudante
        </Text>
        <PapoleProgressFilterSelects
          options={options.data}
          filters={filters}
          onChange={(next) => {
            setFilters(next);
            setQuery((previous) => ({ ...previous, page: 1 }));
          }}
        />
      </header>

      {progress.error ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <Text size="sm" className="text-error-600">
            Não foi possível carregar o progresso dos estudantes.
          </Text>
          <Button variant="outline" size="small" onClick={progress.retry}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {summary
              ? summaryCards(summary).map((card) => (
                  <TimeCard key={card.id} data={card} />
                ))
              : Array.from({ length: 4 }, (_, index) => (
                  <SkeletonCard key={index} className="h-[104px]" />
                ))}
          </div>

          <PapoleProgressTable<PapoleProgressStudentRow>
            // Starts over from page 1 when the filters change
            key={progressFiltersKey(filters)}
            tableId="papole-progress-by-student"
            title="Desempenho por estudante"
            rows={progress.data?.students ?? []}
            columns={COLUMNS}
            total={progress.data?.pagination.total ?? 0}
            loading={progress.loading}
            itemLabel="estudantes"
            searchPlaceholder="Buscar estudante"
            rowKey="userInstitutionId"
            emptyTitle="Nenhum estudante encontrado"
            onQueryChange={setQuery}
            onRowClick={(row) => setOpenStudentId(row.userInstitutionId)}
            rowActionLabel={(row) => `Ver os vídeos de ${row.name}`}
          />
        </>
      )}

      {openStudentId && (
        <PapoleStudentVideosModal
          apiClient={apiClient}
          userInstitutionId={openStudentId}
          onClose={() => setOpenStudentId(null)}
        />
      )}
    </div>
  );
};

export default PapoleProgressByStudent;
