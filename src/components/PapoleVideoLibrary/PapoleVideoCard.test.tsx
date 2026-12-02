import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PapoleVideoCard } from './PapoleVideoCard';
import { buildVideoCard } from './papoleVideoLibrary.mock';

const renderCard = (onOpen = jest.fn()) => {
  const { container } = render(
    <ul>
      <PapoleVideoCard video={buildVideoCard()} onOpen={onOpen} />
    </ul>
  );
  return { container, onOpen };
};

describe('PapoleVideoCard', () => {
  it('shows the cover, the kicker, the title and the duration', () => {
    const { container } = renderCard();

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://cdn.example.com/papole-videos/v-1/capa.jpg'
    );
    expect(
      screen.getByText('EI03 • Coleção Gotinhas • EP 01')
    ).toBeInTheDocument();
    expect(screen.getByText('Mistura de cores')).toBeInTheDocument();
    expect(screen.getByText('Duração 1min 49s')).toBeInTheDocument();
  });

  it('opens the video from the whole card', () => {
    const { onOpen } = renderCard();

    fireEvent.click(
      screen.getByRole('button', { name: 'Abrir o vídeo Mistura de cores' })
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('stands in for a cover that fails to load', () => {
    const { container } = renderCard();

    fireEvent.error(container.querySelector('img') as HTMLImageElement);

    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
