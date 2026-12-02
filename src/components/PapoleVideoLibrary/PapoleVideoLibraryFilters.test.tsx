import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PapoleVideoLibraryFilters } from './PapoleVideoLibraryFilters';
import type { UsePapoleVideoLibraryFiltersReturn } from './usePapoleVideoLibraryFilters';
import {
  buildLibraryPage,
  GOTINHAS,
  PASSEIOS,
} from './papoleVideoLibrary.mock';

const FACETS = buildLibraryPage([]).facets;

const stateWith = (
  overrides: Partial<UsePapoleVideoLibraryFiltersReturn> = {}
): UsePapoleVideoLibraryFiltersReturn => ({
  searchInput: '',
  setSearchInput: jest.fn(),
  collectionIds: [],
  experienceFields: [],
  bnccCodes: [],
  setValues: jest.fn(),
  removeValue: jest.fn(),
  filters: {
    search: '',
    collectionIds: [],
    experienceFields: [],
    bnccCodes: [],
  },
  ...overrides,
});

describe('PapoleVideoLibraryFilters', () => {
  it('offers the three filters and the search', () => {
    render(<PapoleVideoLibraryFilters state={stateWith()} facets={FACETS} />);

    expect(
      screen.getByRole('heading', { name: 'Filtrar acervo' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Coleção' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Campo de experiência' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Código BNCC' })
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        'Buscar por título, coleção, faixa etária ou código BNCC…'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText('Filtros ativos')).not.toBeInTheDocument();
  });

  it('lists each option with its count, in alphabetical order', () => {
    render(<PapoleVideoLibraryFilters state={stateWith()} facets={FACETS} />);

    fireEvent.click(
      screen.getByRole('combobox', { name: 'Campo de experiência' })
    );

    const options = within(screen.getByRole('listbox')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Corpo, gestos e movimentos01',
      'Espaços, tempos, quantidades, relações e transformações02',
    ]);
  });

  it('chooses the values of a filter', () => {
    const state = stateWith();
    render(<PapoleVideoLibraryFilters state={state} facets={FACETS} />);

    fireEvent.click(screen.getByRole('combobox', { name: 'Coleção' }));
    fireEvent.click(screen.getByRole('option', { name: /Passeios/ }));

    expect(state.setValues).toHaveBeenCalledWith('collectionIds', [
      PASSEIOS.id,
    ]);
  });

  it('says how many values a filter has and lists them as active filters', () => {
    const state = stateWith({
      collectionIds: [GOTINHAS.id, PASSEIOS.id],
      bnccCodes: ['EI03ET02'],
    });
    render(<PapoleVideoLibraryFilters state={state} facets={FACETS} />);

    expect(screen.getByText('2 selecionados')).toBeInTheDocument();
    expect(screen.getByText('1 selecionado')).toBeInTheDocument();
    expect(screen.getByText('Filtros ativos')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Remover o filtro Passeios' })
    );
    expect(state.removeValue).toHaveBeenCalledWith(
      'collectionIds',
      PASSEIOS.id
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Remover o filtro EI03ET02' })
    );
    expect(state.removeValue).toHaveBeenCalledWith('bnccCodes', 'EI03ET02');
  });

  it('names an active value the counts no longer carry', () => {
    render(
      <PapoleVideoLibraryFilters
        state={stateWith({ experienceFields: ['EO'] })}
        facets={null}
      />
    );

    expect(
      screen.getByRole('button', {
        name: 'Remover o filtro O eu, o outro e o nós',
      })
    ).toBeInTheDocument();
  });

  it('passes the typed search on', () => {
    const state = stateWith();
    render(<PapoleVideoLibraryFilters state={state} facets={FACETS} />);

    fireEvent.change(screen.getByLabelText('Buscar vídeos'), {
      target: { value: 'chuva' },
    });

    expect(state.setSearchInput).toHaveBeenCalledWith('chuva');
  });
});
