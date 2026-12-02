import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { BaseApiClient } from '../../types/api';
import { PapoleProgressByStudent } from './PapoleProgressByStudent';
import { pageOfStudentVideos } from './PapoleStudentVideosModal';
import {
  PROGRESS_FILTER_OPTIONS,
  buildProgressStudentRow,
  buildProgressStudentsData,
  buildStudentVideoRow,
  buildStudentVideosData,
} from './papoleVideoLibrary.mock';

const STUDENT_VIDEOS = buildStudentVideosData([
  buildStudentVideoRow(),
  buildStudentVideoRow({
    id: 'v-2',
    title: 'A chuva que pinta',
    status: 'in_progress',
    watchedPercent: 50,
    durationSeconds: 120,
    timeSpentMinutes: 1,
  }),
]);

/** Answers the filters, the overview and a student, by route. */
const clientAnswering = () => {
  const get = jest.fn((url: string) => {
    const answers: Record<string, unknown> = {
      '/papole-videos/students/filters': PROGRESS_FILTER_OPTIONS,
      '/papole-videos/students': buildProgressStudentsData([
        buildProgressStudentRow(),
        buildProgressStudentRow({
          userInstitutionId: 'ui-bia',
          name: 'Bia Costa',
          watched: 0,
          inProgress: 0,
          notStarted: 6,
        }),
      ]),
      '/papole-videos/students/ui-ana': STUDENT_VIDEOS,
    };
    return Promise.resolve({ data: { data: answers[url] } });
  });
  return { get, client: { get } as unknown as BaseApiClient };
};

describe('PapoleProgressByStudent', () => {
  it('shows the cards and each student with their counts', async () => {
    const { client } = clientAnswering();
    render(<PapoleProgressByStudent apiClient={client} onBack={jest.fn()} />);

    expect(await screen.findByText('Bia Costa')).toBeInTheDocument();
    expect(screen.getByTestId('time-card-watched-videos')).toHaveTextContent(
      '100'
    );
    expect(screen.getByTestId('time-card-total-students')).toHaveTextContent(
      '200'
    );
    expect(screen.getByTestId('time-card-classes')).toHaveTextContent('30');
    expect(screen.getByTestId('time-card-time-spent')).toHaveTextContent(
      '12h 20min'
    );
    expect(screen.getAllByText('Escola Municipal Papolê')).toHaveLength(2);
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('asks for the students of the school year picked', async () => {
    const { get, client } = clientAnswering();
    render(<PapoleProgressByStudent apiClient={client} onBack={jest.fn()} />);
    await screen.findByText('Bia Costa');

    fireEvent.click(screen.getByRole('combobox', { name: /^Série/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Pré II' }));

    await waitFor(() =>
      expect(
        get.mock.calls
          .filter(([url]) => url === '/papole-videos/students')
          .at(-1)
      ).toEqual([
        '/papole-videos/students',
        { params: { page: 1, limit: 10, schoolYearIds: 'y-pre2' } },
      ])
    );
  });

  it("opens a student's videos and closes them", async () => {
    const { client } = clientAnswering();
    render(<PapoleProgressByStudent apiClient={client} onBack={jest.fn()} />);

    fireEvent.click(await screen.findByText('Ana Beatriz'));

    const modal = await screen.findByTestId('papole-student-videos');
    expect(await screen.findByText('A chuva que pinta')).toBeInTheDocument();
    expect(modal).toHaveTextContent(
      'Escola Municipal Papolê • Pré II A • Pré II'
    );
    expect(modal).toHaveTextContent('Em andamento • 50%');
    expect(modal).toHaveTextContent('1:00 / 2:00');
    expect(modal).toHaveTextContent('00:04:00');

    fireEvent.click(screen.getByRole('button', { name: 'Fechar modal' }));
    expect(
      screen.queryByTestId('papole-student-videos')
    ).not.toBeInTheDocument();
  });

  it('goes back to the library', async () => {
    const onBack = jest.fn();
    const { client } = clientAnswering();
    render(<PapoleProgressByStudent apiClient={client} onBack={onBack} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Voltar para a biblioteca de vídeos',
      })
    );

    expect(onBack).toHaveBeenCalled();
  });
});

describe('pageOfStudentVideos', () => {
  const videos = [
    buildStudentVideoRow({ id: 'v-1', title: 'Mistura de cores' }),
    buildStudentVideoRow({ id: 'v-2', title: 'A chuva que pinta' }),
    buildStudentVideoRow({ id: 'v-3', title: 'Passeio no parque' }),
  ];

  it('searches the titles ignoring case and accents', () => {
    expect(
      pageOfStudentVideos(videos, { page: 1, limit: 10, search: 'PASSEÍO' })
    ).toEqual({ total: 1, rows: [videos[2]] });
  });

  it('slices the page', () => {
    expect(
      pageOfStudentVideos(videos, { page: 2, limit: 2, search: '' })
    ).toEqual({ total: 3, rows: [videos[2]] });
  });
});
