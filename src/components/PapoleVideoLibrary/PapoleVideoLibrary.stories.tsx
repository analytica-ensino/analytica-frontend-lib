import type { Story } from '@ladle/react';
import { PapoleVideoLibrary } from './PapoleVideoLibrary';
import { PapoleVideoDetails } from './PapoleVideoDetails';
import { PapoleProgressByStudent } from './PapoleProgressByStudent';
import type { BaseApiClient } from '../../types/api';
import type { PapoleVideoCard } from '../../types/papoleVideos';
import {
  buildEnrollment,
  buildLibraryPage,
  buildProgressStudentRow,
  buildProgressStudentsData,
  buildStudentVideoRow,
  buildStudentVideosData,
  buildVideoCard,
  buildVideoDetail,
  buildVideoStudentRow,
  buildVideoStudentsData,
  GOTINHAS,
  PASSEIOS,
  PROGRESS_FILTER_OPTIONS,
} from './papoleVideoLibrary.mock';

export default {
  title: 'PapoleVideoLibrary',
};

/** The video Ladle serves (`public/fixtures/video`), played by every card. */
const SAMPLE_VIDEO = new URL('fixtures/video/sample.mp4', document.baseURI)
  .href;

const TITLES = [
  'Mistura de cores',
  'A chuva que pinta',
  'Passeio no parque',
  'O sapo e a lagoa',
  'Bater palma, bater o pé',
  'Contando estrelas',
];

const catalog: PapoleVideoCard[] = Array.from({ length: 30 }, (_, index) => {
  const collection = index % 3 === 2 ? PASSEIOS : GOTINHAS;
  return buildVideoCard({
    id: `v-${index + 1}`,
    title: TITLES[index % TITLES.length],
    episode: Math.floor(index / 3) + 1,
    collection,
    ageGroup: collection === PASSEIOS ? 'EI01' : 'EI03',
    durationSeconds: 100 + index * 7,
    experienceFieldCodes: collection === PASSEIOS ? ['CG'] : ['ET', 'TS'],
    coverUrl: '',
  });
});

const NAMES = [
  'Ana Beatriz',
  'Bruno Costa',
  'Cláudia Dias',
  'Eduardo Ferreira',
  'Fernanda Gomes',
  'Gustavo Henrique',
  'Juliana Lima',
  'Lucas Martins',
  'Mariana Oliveira',
  'Roberto Silva',
  'Tatiane Souza',
  'Vinícius Rocha',
];

const STATUSES = ['watched', 'in_progress', 'not_started'] as const;

/** The students of the progress views, with a status each. */
const students = NAMES.map((name, index) =>
  buildEnrollment({ userInstitutionId: `ui-${index + 1}`, name })
);

/**
 * The page of students a progress route asks for, searched by name.
 *
 * @param params - The page, the limit and the search of the request
 * @returns The students of the page and how many match
 */
const studentsPage = (params: Record<string, unknown>) => {
  const page = Number(params.page ?? 1);
  const limit = Number(params.limit ?? 10);
  const search = String(params.search ?? '').toLowerCase();
  const matching = students.filter(
    (student) => !search || student.name.toLowerCase().includes(search)
  );
  return {
    rows: matching.slice((page - 1) * limit, page * limit),
    total: matching.length,
    page,
    limit,
  };
};

/**
 * Answers the progress routes (AE-3384) from the students above.
 *
 * @param url - The route
 * @param params - The query
 * @returns The answer; null when the route is not a progress one
 */
const progressAnswer = (url: string, params: Record<string, unknown>) => {
  if (url === '/papole-videos/students/filters') return PROGRESS_FILTER_OPTIONS;
  const studentId = url.match(/^\/papole-videos\/students\/(.+)$/)?.[1];
  if (studentId) {
    return {
      ...buildStudentVideosData(
        catalog.slice(0, 12).map((video, index) =>
          buildStudentVideoRow({
            id: video.id,
            title: video.title,
            durationSeconds: video.durationSeconds,
            status: STATUSES[index % 3],
            watchedPercent: [100, 50, 0][index % 3],
            timeSpentMinutes: [3, 1, 0][index % 3],
            lastInteraction:
              index % 3 === 2 ? null : '2026-12-01T13:05:00.000Z',
          })
        )
      ),
      student:
        students.find((student) => student.userInstitutionId === studentId) ??
        students[0],
    };
  }
  const { rows, total, page, limit } = studentsPage(params);
  const pagination = {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };
  if (url === '/papole-videos/students') {
    return {
      ...buildProgressStudentsData(
        rows.map((student, index) =>
          buildProgressStudentRow({ ...student, watched: index % 4 })
        )
      ),
      pagination,
    };
  }
  if (/^\/papole-videos\/[^/]+\/students$/.test(url)) {
    return {
      ...buildVideoStudentsData(
        rows.map((student, index) =>
          buildVideoStudentRow({
            ...student,
            status: STATUSES[index % 3],
            watchedPercent: [100, 50, 0][index % 3],
            lastInteraction:
              index % 3 === 2 ? null : '2026-12-01T13:05:00.000Z',
          })
        )
      ),
      pagination,
    };
  }
  return null;
};

/** Answers the library and the video routes from the catalog above. */
const apiClient = {
  get: async (url: string, config?: { params?: Record<string, unknown> }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const progress = progressAnswer(url, config?.params ?? {});
    if (progress) return { data: { data: progress } };
    const videoId = url.match(/\/papole-videos\/library\/(.+)$/)?.[1];
    if (videoId) {
      const card = catalog.find((item) => item.id === videoId) ?? catalog[0];
      return {
        data: {
          data: buildVideoDetail({ ...card, videoUrl: SAMPLE_VIDEO }),
        },
      };
    }
    const params = config?.params ?? {};
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 24);
    const collections = String(params.collectionIds ?? '')
      .split(',')
      .filter(Boolean);
    const search = String(params.search ?? '').toLowerCase();
    const matching = catalog.filter(
      (video) =>
        (collections.length === 0 ||
          collections.includes(video.collection.id)) &&
        (!search || video.title.toLowerCase().includes(search))
    );
    return {
      data: {
        data: buildLibraryPage(
          matching.slice((page - 1) * limit, page * limit),
          { total: matching.length, page, limit }
        ),
      },
    };
  },
} as unknown as BaseApiClient;

export const Library: Story = () => (
  <div className="mx-auto max-w-[1150px] p-4">
    <PapoleVideoLibrary apiClient={apiClient} />
  </div>
);

export const VideoPage: Story = () => (
  <div className="mx-auto max-w-[1150px] p-4">
    <PapoleVideoDetails
      apiClient={apiClient}
      videoId="v-1"
      onBack={() => undefined}
    />
  </div>
);

export const ProgressByStudent: Story = () => (
  <div className="mx-auto max-w-[1150px] p-4">
    <PapoleProgressByStudent apiClient={apiClient} onBack={() => undefined} />
  </div>
);
