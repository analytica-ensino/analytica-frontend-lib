import { TEACHER_GUIDE_EI01 } from '../TeacherGuide/teacherGuide.mock';
import type {
  PapoleVideoCard,
  PapoleVideoDetail,
  PapoleVideoLibraryPage,
} from '../../types/papoleVideos';

/** The collections of the examples. */
export const GOTINHAS = {
  id: 'c-gotinhas',
  code: 'GOTINHAS',
  name: 'Gotinhas',
};
export const PASSEIOS = {
  id: 'c-passeios',
  code: 'PASSEIOS',
  name: 'Passeios',
};

/**
 * A card of the library, for tests and stories.
 *
 * @param overrides - What differs from the example
 * @returns The card
 */
export const buildVideoCard = (
  overrides: Partial<PapoleVideoCard> = {}
): PapoleVideoCard => ({
  id: 'v-1',
  code: 'EI03-GOT-01',
  title: 'Mistura de cores',
  summary:
    'A Rubi (vermelha), a Mel (amarela) e o Blu (azul) dão as mãos, giram e viram uma cor nova.',
  style: 'Animação 2D, gotinhas de tinta',
  ageRange: '4 a 5 anos',
  ageGroup: 'EI03',
  durationSeconds: 109,
  coverUrl: 'https://cdn.example.com/papole-videos/v-1/capa.jpg',
  episode: 1,
  collection: GOTINHAS,
  bnccCodes: ['EI03ET02', 'EI03TS02'],
  experienceFieldCodes: ['ET', 'TS'],
  ...overrides,
});

/**
 * A video with its player and guide, for tests and stories.
 *
 * @param overrides - What differs from the example
 * @returns The video
 */
export const buildVideoDetail = (
  overrides: Partial<PapoleVideoDetail> = {}
): PapoleVideoDetail => ({
  ...buildVideoCard(),
  videoUrl: 'https://cdn.example.com/papole-videos/v-1/video.mp4',
  videoHlsUrl: null,
  bnccPrimaryCodes: ['EI03ET02'],
  bnccComplementaryCodes: ['EI03TS02'],
  bnccTransversalCodes: [],
  teacherGuide: TEACHER_GUIDE_EI01,
  ...overrides,
});

/**
 * A page of the library with the given cards and counts that match them.
 *
 * @param items - The cards of the page
 * @param overrides - What differs from the example
 * @returns The page
 */
export const buildLibraryPage = (
  items: PapoleVideoCard[],
  overrides: Partial<PapoleVideoLibraryPage> = {}
): PapoleVideoLibraryPage => ({
  items,
  total: items.length,
  page: 1,
  limit: 24,
  facets: {
    collections: [
      { id: GOTINHAS.id, name: GOTINHAS.name, count: 2 },
      { id: PASSEIOS.id, name: PASSEIOS.name, count: 1 },
    ],
    experienceFields: [
      { code: 'CG', count: 1 },
      { code: 'ET', count: 2 },
    ],
    bnccCodes: [
      { code: 'EI01CG01', count: 1 },
      { code: 'EI03ET02', count: 2 },
    ],
  },
  ...overrides,
});
