import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PapoleVideoDetails } from './PapoleVideoDetails';
import type { BaseApiClient } from '../../types/api';
import type { TeacherGuideData } from '../TeacherGuide/types';
import { buildVideoDetail } from './papoleVideoLibrary.mock';

const mockPlayer = jest.fn();

// The player is VideoPlayer's (its seek and fullscreen requests are tested
// there): here it only shows what the page asks of it.
jest.mock('../VideoPlayer/VideoPlayer', () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => {
    mockPlayer(props);
    return <div data-testid="player" />;
  },
}));

// The progress modal is tested on its own: here it only shows it is open.
jest.mock('./PapoleVideoProgressModal', () => ({
  PapoleVideoProgressModal: ({
    video,
    onClose,
  }: {
    video: { id: string };
    onClose: () => void;
  }) => (
    <div data-testid="progress-modal">
      <span>Progresso de {video.id}</span>
      <button type="button" onClick={onClose}>
        Fechar progresso
      </button>
    </div>
  ),
}));

const lastPlayerProps = () =>
  mockPlayer.mock.calls[mockPlayer.mock.calls.length - 1][0];

const clientAnswering = (get: jest.Mock) =>
  ({ get }) as unknown as BaseApiClient;

const renderDetails = (get: jest.Mock, onBack = jest.fn()) => {
  const client = clientAnswering(get);
  render(
    <PapoleVideoDetails apiClient={client} videoId="v-1" onBack={onBack} />
  );
  return { onBack };
};

describe('PapoleVideoDetails', () => {
  beforeEach(() => {
    mockPlayer.mockClear();
  });

  it('shows the video with its sheet and its guide', async () => {
    const video = buildVideoDetail({
      videoHlsUrl: 'https://cdn.example.com/v-1/master.m3u8',
    });
    renderDetails(jest.fn().mockResolvedValue({ data: { data: video } }));

    expect(
      await screen.findByRole('heading', { name: 'Mistura de cores' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Episódio 01 • Coleção Gotinhas')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Esta prévia do vídeo não altera o progresso dos estudantes.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText(video.summary)).toBeInTheDocument();
    expect(screen.getByText('1min 49s')).toBeInTheDocument();
    expect(
      screen.getByText('Animação 2D, gotinhas de tinta')
    ).toBeInTheDocument();
    expect(screen.getByText('Crianças pequenas (EI03)')).toBeInTheDocument();
    expect(screen.getByText(video.teacherGuide.approach)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Guia do professor' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: 'O que a turma aprende' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(lastPlayerProps()).toMatchObject({
      src: video.videoUrl,
      hlsSrc: 'https://cdn.example.com/v-1/master.m3u8',
      poster: video.coverUrl,
      autoSave: false,
      hideHeader: true,
    });
  });

  it('plays the MP4 when the video has no HLS yet', async () => {
    renderDetails(
      jest.fn().mockResolvedValue({ data: { data: buildVideoDetail() } })
    );

    await screen.findByTestId('player');
    expect(lastPlayerProps().hlsSrc).toBeUndefined();
  });

  it("plays from a scene's time picked in the guide", async () => {
    renderDetails(
      jest.fn().mockResolvedValue({ data: { data: buildVideoDetail() } })
    );
    fireEvent.click(await screen.findByRole('tab', { name: 'Cena por cena' }));

    fireEvent.click(
      screen.getByRole('button', { name: 'Ir para 0:36 no vídeo' })
    );
    expect(lastPlayerProps().seekRequest).toEqual({ seconds: 36, id: 1 });

    fireEvent.click(
      screen.getByRole('button', { name: 'Ir para 0:36 no vídeo' })
    );
    expect(lastPlayerProps().seekRequest).toEqual({ seconds: 36, id: 2 });
  });

  it('projects the video to the class in "Modo sala"', async () => {
    renderDetails(
      jest.fn().mockResolvedValue({ data: { data: buildVideoDetail() } })
    );
    await screen.findByTestId('player');
    expect(lastPlayerProps().fullscreenRequest).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Modo sala' }));

    expect(lastPlayerProps().fullscreenRequest).toBe(1);
  });

  it('goes back to the library', async () => {
    const { onBack } = renderDetails(
      jest.fn().mockResolvedValue({ data: { data: buildVideoDetail() } })
    );

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Voltar para a biblioteca de vídeos',
      })
    );

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps the video when its guide cannot be shown', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const broken = {
      ...buildVideoDetail().teacherGuide,
      bncc_skills: 'EI03ET01',
    } as unknown as TeacherGuideData;
    renderDetails(
      jest.fn().mockResolvedValue({
        data: { data: buildVideoDetail({ teacherGuide: broken }) },
      })
    );

    expect(
      await screen.findByText(
        'Não foi possível exibir o Guia do Professor deste vídeo.'
      )
    ).toBeInTheDocument();
    expect(screen.getByTestId('player')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Modo sala' })
    ).toBeInTheDocument();
    jest.mocked(console.error).mockRestore();
  });

  it('shows the loading state, then the failure with a retry', async () => {
    const get = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: { data: buildVideoDetail() } });
    renderDetails(get);

    expect(
      screen.getByTestId('papole-video-details-loading')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Modo sala' })
    ).not.toBeInTheDocument();
    expect(
      await screen.findByText('Não foi possível carregar o vídeo.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Mistura de cores' })
      ).toBeInTheDocument()
    );
  });

  it("opens and closes the video's progress", async () => {
    renderDetails(
      jest.fn().mockResolvedValue({ data: { data: buildVideoDetail() } })
    );

    fireEvent.click(
      await screen.findByRole('button', { name: 'Progresso do vídeo' })
    );

    expect(screen.getByText('Progresso de v-1')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Modo sala' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fechar progresso' }));

    expect(screen.queryByTestId('progress-modal')).not.toBeInTheDocument();
  });
});
