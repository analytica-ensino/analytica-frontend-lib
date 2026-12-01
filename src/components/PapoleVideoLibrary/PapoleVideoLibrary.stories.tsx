import type { Story } from '@ladle/react';
import { PapoleVideoLibrary } from './PapoleVideoLibrary';
import { PapoleVideoDetails } from './PapoleVideoDetails';
import type { BaseApiClient } from '../../types/api';
import type { PapoleVideoCard } from '../../types/papoleVideos';
import {
  buildLibraryPage,
  buildVideoCard,
  buildVideoDetail,
  GOTINHAS,
  PASSEIOS,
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

/** Answers the library and the video routes from the catalog above. */
const apiClient = {
  get: async (url: string, config?: { params?: Record<string, unknown> }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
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
