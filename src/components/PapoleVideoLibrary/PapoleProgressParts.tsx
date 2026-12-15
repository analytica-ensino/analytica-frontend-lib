import type { ReactNode } from 'react';
import Badge from '../Badge/Badge';
import Select, {
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../Select/Select';
import TableProvider, {
  type ColumnConfig,
  type TableParams,
} from '../TableProvider/TableProvider';
import Text from '../Text/Text';
import { UserIcon } from '../UserIcon/UserIcon';
import type {
  PapoleProgressFilterOptions,
  PapoleProgressFilters,
  PapoleVideoWatching,
} from '../../types/papoleVideos';
import {
  PAPOLE_PROGRESS_PAGE_SIZES,
  WATCH_STATUS_BADGE_ACTION,
  classesOfSchoolYear,
  watchStatusLabel,
  withSchoolYear,
} from './papoleVideoProgress.utils';
import type { PapoleProgressQuery } from './usePapoleVideoProgress';

/** The value of the "every one" item of a select: `''` shows the placeholder. */
const ALL = '__all__';

/** A select of the progress filters, with an "every one" item first. */
const FilterSelect = ({
  label,
  allLabel,
  value,
  options,
  onChange,
}: {
  readonly label: string;
  readonly allLabel: string;
  readonly value: string | null;
  readonly options: { id: string; name: string }[];
  readonly onChange: (value: string | null) => void;
}) => (
  <Select
    value={value ?? ALL}
    onValueChange={(picked) => onChange(picked === ALL ? null : picked)}
    className="w-auto"
  >
    <SelectTrigger className="w-auto min-w-45 gap-2" aria-label={label}>
      <SelectValue placeholder={allLabel} />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value={ALL}>{allLabel}</SelectItem>
      {options.map((option) => (
        <SelectItem key={option.id} value={option.id}>
          {option.name}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/**
 * The school year and class filters of the progress views. Picking a school
 * year narrows the classes to its own, and drops a class of another year.
 */
export const PapoleProgressFilterSelects = ({
  options,
  filters,
  onChange,
}: {
  readonly options: PapoleProgressFilterOptions | null;
  readonly filters: PapoleProgressFilters;
  readonly onChange: (filters: PapoleProgressFilters) => void;
}) => (
  <div className="flex flex-wrap items-center gap-3">
    <FilterSelect
      label="Série"
      allLabel="Todas as séries"
      value={filters.schoolYearId}
      options={options?.schoolYears ?? []}
      onChange={(schoolYearId) =>
        onChange(withSchoolYear(options, filters, schoolYearId))
      }
    />
    <FilterSelect
      label="Turma"
      allLabel="Todas as turmas"
      value={filters.classId}
      options={classesOfSchoolYear(options, filters.schoolYearId)}
      onChange={(classId) => onChange({ ...filters, classId })}
    />
  </div>
);

/** The status of a student in a video, as a colored badge. */
export const WatchStatusBadge = ({
  watching,
}: {
  readonly watching: Pick<PapoleVideoWatching, 'status' | 'watchedPercent'>;
}) => (
  <Badge
    variant="solid"
    action={WATCH_STATUS_BADGE_ACTION[watching.status]}
    size="small"
  >
    {watchStatusLabel(watching)}
  </Badge>
);

/** A student's name with the person icon, as the progress tables show it. */
export const StudentNameCell = ({ name }: { readonly name: string }) => (
  <div className="flex min-w-0 items-center gap-2">
    <UserIcon size={24} className="shrink-0" />
    <Text size="sm" className="truncate text-text-950">
      {name}
    </Text>
  </div>
);

export interface PapoleProgressTableProps<T> {
  /** Namespaces the table's URL params */
  tableId: string;
  /** The section title, left of the search */
  title: string;
  rows: T[];
  columns: ColumnConfig<T>[];
  /** Rows across every page */
  total: number;
  loading: boolean;
  /** "estudantes", "vídeos" */
  itemLabel: string;
  searchPlaceholder: string;
  rowKey: keyof T;
  emptyTitle: string;
  onQueryChange: (query: PapoleProgressQuery) => void;
  /** Makes the rows clickable */
  onRowClick?: (row: T) => void;
  /** What a row click does, for screen readers */
  rowActionLabel?: (row: T) => string;
}

/**
 * A table of the progress views: searched and paginated by whoever owns the
 * rows (the API, or the modal for a student's videos), in the order given.
 */
export const PapoleProgressTable = <T extends Record<string, unknown>>({
  tableId,
  title,
  rows,
  columns,
  total,
  loading,
  itemLabel,
  searchPlaceholder,
  rowKey,
  emptyTitle,
  onQueryChange,
  onRowClick,
  rowActionLabel,
}: Readonly<PapoleProgressTableProps<T>>): ReactNode => (
  <TableProvider<T>
    tableId={tableId}
    data={rows}
    headers={columns}
    variant="borderless"
    loading={loading}
    enableSearch
    enablePagination
    enableRowClick={Boolean(onRowClick)}
    onRowClick={onRowClick ? (row) => onRowClick(row) : undefined}
    getRowActionLabel={rowActionLabel}
    caption={title}
    rowKey={rowKey}
    searchPlaceholder={searchPlaceholder}
    paginationConfig={{
      itemLabel,
      itemsPerPageOptions: PAPOLE_PROGRESS_PAGE_SIZES,
      defaultItemsPerPage: PAPOLE_PROGRESS_PAGE_SIZES[0],
      totalItems: total,
    }}
    emptyState={{ title: emptyTitle }}
    onParamsChange={({ page, limit, search }: TableParams) =>
      onQueryChange({ page, limit, search: search ?? '' })
    }
  >
    {(components) => (
      <section className="flex flex-col gap-4" aria-label={title}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Text as="h3" size="md" weight="bold" className="text-text-950">
            {title}
          </Text>
          <div className="w-full lg:w-[400px]">{components.search}</div>
        </div>
        <div className="[&_tbody]:bg-background">{components.table}</div>
        {components.pagination}
      </section>
    )}
  </TableProvider>
);
