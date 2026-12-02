import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { LibraryGrid } from './LibraryGrid';

const renderGrid = (
  state: Partial<{ loading: boolean; error: boolean; empty: boolean }> = {},
  onRetry = jest.fn()
) => {
  render(
    <LibraryGrid
      loading={false}
      error={false}
      empty={false}
      onRetry={onRetry}
      errorText="Não foi possível carregar os vídeos."
      emptyTitle="Nenhum vídeo encontrado"
      skeletonClassName="aspect-[4/5]"
      loadingTestId="grid-loading"
      {...state}
    >
      <li>Mistura de cores</li>
    </LibraryGrid>
  );
  return { onRetry };
};

describe('LibraryGrid', () => {
  it('lists the cards', () => {
    renderGrid();

    expect(screen.getByRole('list')).toHaveTextContent('Mistura de cores');
  });

  it('shows skeletons of the given shape while loading', () => {
    renderGrid({ loading: true });

    const loading = screen.getByTestId('grid-loading');
    expect(loading.children).toHaveLength(6);
    expect(loading.firstElementChild).toHaveClass('aspect-[4/5]', 'w-full');
    expect(screen.queryByText('Mistura de cores')).not.toBeInTheDocument();
  });

  it('says when nothing matches', () => {
    renderGrid({ empty: true });

    expect(screen.getByText('Nenhum vídeo encontrado')).toBeInTheDocument();
    expect(
      screen.getByText('Tente outros filtros ou outra busca.')
    ).toBeInTheDocument();
  });

  it('shows the failure over everything else, with a retry', () => {
    const { onRetry } = renderGrid({ error: true, loading: true, empty: true });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os vídeos.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
