import { SlidersHorizontalIcon } from '@phosphor-icons/react/dist/csr/SlidersHorizontal';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import MultiSearchSelect from '../MultiSearchSelect/MultiSearchSelect';
import type { MultiSearchSelectOption } from '../MultiSearchSelect/types';
import Search from '../Search/Search';
import Text from '../Text/Text';
import type { PapoleVideoLibraryFacets } from '../../types/papoleVideos';
import { experienceFieldName, selectedLabel } from './papoleVideoLibrary.utils';
import type {
  PapoleVideoFilterKey,
  UsePapoleVideoLibraryFiltersReturn,
} from './usePapoleVideoLibraryFilters';

export interface PapoleVideoLibraryFiltersProps {
  /** The fields, from `usePapoleVideoLibraryFilters` */
  state: UsePapoleVideoLibraryFiltersReturn;
  /** The options of each filter, from the library's last answer */
  facets: PapoleVideoLibraryFacets | null;
}

/** The options of each filter, with their counts, in alphabetical order. */
const optionsOf = (
  facets: PapoleVideoLibraryFacets | null
): Record<PapoleVideoFilterKey, MultiSearchSelectOption[]> => {
  const byLabel = (a: MultiSearchSelectOption, b: MultiSearchSelectOption) =>
    a.label.localeCompare(b.label, 'pt-BR', { numeric: true });
  return {
    collectionIds: (facets?.collections ?? [])
      .map(({ id, name, count }) => ({ value: id, label: name, count }))
      .sort(byLabel),
    experienceFields: (facets?.experienceFields ?? [])
      .map(({ code, count }) => ({
        value: code,
        label: experienceFieldName(code),
        count,
      }))
      .sort(byLabel),
    bnccCodes: (facets?.bnccCodes ?? [])
      .map(({ code, count }) => ({ value: code, label: code, count }))
      .sort(byLabel),
  };
};

/** The three filters, in the order of the screen. */
const FILTERS: {
  key: PapoleVideoFilterKey;
  label: string;
  emptyText: string;
}[] = [
  {
    key: 'collectionIds',
    label: 'Coleção',
    emptyText: 'Nenhuma coleção encontrada',
  },
  {
    key: 'experienceFields',
    label: 'Campo de experiência',
    emptyText: 'Nenhum campo encontrado',
  },
  {
    key: 'bnccCodes',
    label: 'Código BNCC',
    emptyText: 'Nenhum código encontrado',
  },
];

/**
 * "Filtrar acervo" of the video library: the collection, experience field
 * and BNCC code filters (several values each, every option with its number
 * of videos), the active filters as removable chips and the search.
 */
export const PapoleVideoLibraryFilters = ({
  state,
  facets,
}: Readonly<PapoleVideoLibraryFiltersProps>) => {
  const options = optionsOf(facets);
  // A value the last counts no longer carry still reads as itself
  const fallbackLabel = (key: PapoleVideoFilterKey, value: string) =>
    key === 'experienceFields' ? experienceFieldName(value) : value;
  const labelOf = (key: PapoleVideoFilterKey, value: string) =>
    options[key].find((option) => option.value === value)?.label ??
    fallbackLabel(key, value);
  const active = FILTERS.flatMap(({ key }) =>
    state[key].map((value) => ({ key, value, label: labelOf(key, value) }))
  );

  return (
    <section
      aria-labelledby="papole-video-filters-title"
      className="flex flex-col gap-3 rounded-xl border border-border-100 bg-background p-4"
    >
      <div className="flex items-center gap-2 text-text-950">
        <SlidersHorizontalIcon size={20} aria-hidden="true" />
        <Text as="h2" id="papole-video-filters-title" size="md" weight="bold">
          Filtrar acervo
        </Text>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        {FILTERS.map(({ key, label, emptyText }) => (
          <MultiSearchSelect
            key={key}
            label={label}
            values={state[key]}
            onValuesChange={(values) => state.setValues(key, values)}
            options={options[key]}
            placeholder="Todos"
            searchPlaceholder="Buscar"
            emptyText={emptyText}
            formatSelected={selectedLabel}
            className="md:min-w-0 md:flex-1"
          />
        ))}
      </div>

      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Text size="sm" weight="medium" className="text-text-800">
            Filtros ativos
          </Text>
          {active.map(({ key, value, label }) => (
            <button
              key={`${key}:${value}`}
              type="button"
              onClick={() => state.removeValue(key, value)}
              aria-label={`Remover o filtro ${label}`}
              className="inline-flex max-w-full items-center gap-1 rounded-md bg-primary-50 px-2 py-1 text-left text-xs text-primary-950 hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indicator-info"
            >
              <span className="truncate">{label}</span>
              <XIcon size={12} aria-hidden="true" className="shrink-0" />
            </button>
          ))}
        </div>
      )}

      <Search
        options={[]}
        showDropdown={false}
        value={state.searchInput}
        onChange={(event) => state.setSearchInput(event.target.value)}
        placeholder="Buscar por título, coleção, faixa etária ou código BNCC…"
        aria-label="Buscar vídeos"
        containerClassName="!w-full !max-w-none"
        data-testid="papole-video-search"
      />
    </section>
  );
};
