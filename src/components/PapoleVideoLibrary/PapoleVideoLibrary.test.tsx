import { act, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PapoleVideoLibrary } from './PapoleVideoLibrary';
import type { BaseApiClient } from '../../types/api';
import {
  buildLibraryPage,
  buildVideoCard,
  PASSEIOS,
} from './papoleVideoLibrary.mock';

// The video's page is PapoleVideoDetails', tested on its own: here it only
// shows which video is open.
jest.mock('./PapoleVideoDetails', () => ({
  PapoleVideoDetails: ({
    videoId,
    onBack,
  }: {
    videoId: string;
    onBack: () => void;
  }) => (
    <div data-testid="details">
      <span>Vídeo {videoId}</span>
      <button type="button" onClick={onBack}>
        Voltar do vídeo
      </button>
    </div>
  ),
}));

// The progress page is PapoleProgressByStudent's, tested on its own.
jest.mock('./PapoleProgressByStudent', () => ({
  PapoleProgressByStudent: ({ onBack }: { onBack: () => void }) => (
    <div data-testid="progress-page">
      <button type="button" onClick={onBack}>
        Voltar do progresso
      </button>
    </div>
  ),
}));

const answer = (page: ReturnType<typeof buildLibraryPage>) => ({
  data: { message: 'ok', data: page },
});

const VIDEOS = [
  buildVideoCard(),
  buildVideoCard({
    id: 'v-3',
    title: 'Passeio no parque',
    ageGroup: 'EI01',
    collection: PASSEIOS,
    durationSeconds: 150,
  }),
];

const renderLibrary = async (get: jest.Mock) => {
  const client = { get } as unknown as BaseApiClient;
  await act(async () => {
    render(<PapoleVideoLibrary apiClient={client} />);
  });
};

describe('PapoleVideoLibrary', () => {
  beforeEach(() => {
    jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 0;
      });
  });

  afterEach(() => jest.restoreAllMocks());

  it('shows the videos with their count', async () => {
    await renderLibrary(
      jest.fn().mockResolvedValue(answer(buildLibraryPage(VIDEOS)))
    );

    expect(
      screen.getByRole('heading', { name: 'Biblioteca de vídeos' })
    ).toBeInTheDocument();
    expect(screen.getByText('2 vídeos')).toBeInTheDocument();
    const cards = screen.getAllByTestId('papole-video-card');
    expect(cards).toHaveLength(2);
    expect(
      within(cards[1]).getByText('EI01 • Coleção Passeios • EP 01')
    ).toBeInTheDocument();
    expect(within(cards[1]).getByText('Passeio no parque')).toBeInTheDocument();
    expect(within(cards[1]).getByText('Duração 2min 30s')).toBeInTheDocument();
  });

  it('says when nothing matches', async () => {
    await renderLibrary(
      jest.fn().mockResolvedValue(answer(buildLibraryPage([])))
    );

    expect(screen.getByText('Nenhum vídeo encontrado')).toBeInTheDocument();
    expect(screen.queryByText('Próxima')).not.toBeInTheDocument();
  });

  it('reports a failure and loads again on retry', async () => {
    const get = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(answer(buildLibraryPage(VIDEOS)));
    await renderLibrary(get);

    expect(
      screen.getByText('Não foi possível carregar os vídeos.')
    ).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    });

    expect(screen.getAllByTestId('papole-video-card')).toHaveLength(2);
  });

  it('shows another page', async () => {
    const get = jest
      .fn()
      .mockResolvedValueOnce(answer(buildLibraryPage(VIDEOS, { total: 30 })))
      .mockResolvedValueOnce(
        answer(
          buildLibraryPage(
            [buildVideoCard({ id: 'v-25', title: 'Página dois' })],
            {
              total: 30,
              page: 2,
            }
          )
        )
      );
    await renderLibrary(get);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Próxima/ }));
    });

    expect(get).toHaveBeenLastCalledWith('/papole-videos/library', {
      params: { page: 2, limit: 24 },
    });
    expect(screen.getByText('Página dois')).toBeInTheDocument();
  });

  it('opens a video over the library and goes back to its card', async () => {
    await renderLibrary(
      jest.fn().mockResolvedValue(answer(buildLibraryPage(VIDEOS)))
    );
    const card = screen.getByRole('button', {
      name: 'Abrir o vídeo Passeio no parque',
    });
    card.focus();

    fireEvent.click(card);

    const dialog = screen.getByRole('dialog', { name: 'Vídeo da biblioteca' });
    expect(within(dialog).getByText('Vídeo v-3')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Voltar do vídeo' })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(card).toHaveFocus();
  });

  it('closes the video on Escape, unless the player is in fullscreen', async () => {
    await renderLibrary(
      jest.fn().mockResolvedValue(answer(buildLibraryPage(VIDEOS)))
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Abrir o vídeo Mistura de cores' })
    );
    const dialog = screen.getByRole('dialog');

    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => dialog,
    });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    Reflect.deleteProperty(document, 'fullscreenElement');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the progress of every student over the library and goes back', async () => {
    await renderLibrary(
      jest.fn().mockResolvedValue(answer(buildLibraryPage(VIDEOS)))
    );
    const button = screen.getByRole('button', {
      name: 'Progresso por estudante',
    });
    button.focus();

    fireEvent.click(button);

    const dialog = screen.getByRole('dialog', {
      name: 'Progresso por estudante',
    });
    expect(within(dialog).getByTestId('progress-page')).toBeInTheDocument();

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Voltar do progresso' })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
