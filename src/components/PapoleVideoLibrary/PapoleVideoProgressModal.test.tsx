import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { BaseApiClient } from '../../types/api';
import { PapoleVideoProgressModal } from './PapoleVideoProgressModal';
import {
  PROGRESS_FILTER_OPTIONS,
  buildVideoDetail,
  buildVideoStudentRow,
  buildVideoStudentsData,
} from './papoleVideoLibrary.mock';
import { formatLastAccess } from './papoleVideoProgress.utils';

/** Answers the filters and the students of the video, by route. */
const clientAnswering = (students = buildVideoStudentsData()) => {
  const get = jest.fn((url: string) =>
    Promise.resolve({
      data: {
        data:
          url === '/papole-videos/students/filters'
            ? PROGRESS_FILTER_OPTIONS
            : students,
      },
    })
  );
  return { get, client: { get } as unknown as BaseApiClient };
};

const studentsCalls = (get: jest.Mock) =>
  get.mock.calls.filter(([url]) => url === '/papole-videos/v-1/students');

describe('PapoleVideoProgressModal', () => {
  it('shows the video, the counts and each student with their status', async () => {
    const watched = buildVideoStudentRow({
      userInstitutionId: 'ui-bia',
      name: 'Bia Costa',
      status: 'watched',
      watchedPercent: 100,
      timeSpentMinutes: 2,
      lastInteraction: '2026-11-30T09:00:00.000Z',
    });
    const notStarted = buildVideoStudentRow({
      userInstitutionId: 'ui-caio',
      name: 'Caio Dias',
      status: 'not_started',
      watchedPercent: 0,
      timeSpentMinutes: 0,
      lastInteraction: null,
    });
    const inProgress = buildVideoStudentRow();
    const { client } = clientAnswering(
      buildVideoStudentsData([inProgress, watched, notStarted])
    );

    render(
      <PapoleVideoProgressModal
        apiClient={client}
        video={buildVideoDetail({ durationSeconds: 120 })}
        isOpen
        onClose={jest.fn()}
      />
    );

    expect(await screen.findByText('Em andamento • 50%')).toBeInTheDocument();
    expect(screen.getByText('Progresso do vídeo')).toBeInTheDocument();
    expect(screen.getByText('Mistura de cores')).toBeInTheDocument();
    expect(screen.getByText('01:23:00')).toBeInTheDocument();
    expect(screen.getByText('Ana Beatriz')).toBeInTheDocument();
    expect(screen.getByText('1:00 / 2:00')).toBeInTheDocument();
    expect(
      screen.getByText(formatLastAccess(inProgress.lastInteraction))
    ).toBeInTheDocument();
    expect(screen.getByText('Assistido')).toBeInTheDocument();
    expect(screen.getByText('2:00 / 2:00')).toBeInTheDocument();
    expect(screen.getByText('Não iniciado')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('asks again for the students of the class picked, from the first page', async () => {
    const { get, client } = clientAnswering();
    render(
      <PapoleVideoProgressModal
        apiClient={client}
        video={buildVideoDetail()}
        isOpen
        onClose={jest.fn()}
      />
    );
    await screen.findByText('Ana Beatriz');

    fireEvent.click(screen.getByRole('combobox', { name: /^Turma/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Pré II B' }));

    await waitFor(() =>
      expect(studentsCalls(get).at(-1)).toEqual([
        '/papole-videos/v-1/students',
        { params: { page: 1, limit: 10, classIds: 'c-pre2b' } },
      ])
    );
  });

  it('offers only the classes of the school year picked', async () => {
    const { client } = clientAnswering();
    render(
      <PapoleVideoProgressModal
        apiClient={client}
        video={buildVideoDetail()}
        isOpen
        onClose={jest.fn()}
      />
    );
    await screen.findByText('Ana Beatriz');

    fireEvent.click(screen.getByRole('combobox', { name: /^Série/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Pré I' }));
    fireEvent.click(screen.getByRole('combobox', { name: /^Turma/ }));

    expect(screen.getByRole('option', { name: 'Pré I A' })).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Pré II A' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Pré II B' })
    ).not.toBeInTheDocument();
  });

  it('offers to try again when the progress cannot be loaded', async () => {
    const get = jest.fn((url: string) =>
      url === '/papole-videos/students/filters'
        ? Promise.resolve({ data: { data: PROGRESS_FILTER_OPTIONS } })
        : Promise.reject(new Error('offline'))
    );
    render(
      <PapoleVideoProgressModal
        apiClient={{ get } as unknown as BaseApiClient}
        video={buildVideoDetail()}
        isOpen
        onClose={jest.fn()}
      />
    );

    expect(
      await screen.findByText('Não foi possível carregar o progresso do vídeo.')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await waitFor(() => expect(studentsCalls(get)).toHaveLength(2));
  });
});
