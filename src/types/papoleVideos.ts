import type { TeacherGuideData } from '../components/TeacherGuide/types';

/** The collection a Papolê video belongs to. */
export interface PapoleVideoCollection {
  id: string;
  code: string;
  name: string;
}

/** One card of the staff video library (`GET /papole-videos/library`). */
export interface PapoleVideoCard {
  id: string;
  code: string;
  title: string;
  summary: string;
  /** How it was made, e.g. "Animação 2D, gotinhas de tinta" */
  style: string;
  /** e.g. "4 a 5 anos" */
  ageRange: string;
  /** The age group of its BNCC codes (`EI03`); null without them */
  ageGroup: string | null;
  durationSeconds: number;
  coverUrl: string;
  /** Its number in the collection, from 1 */
  episode: number;
  collection: PapoleVideoCollection;
  /** Every BNCC code: primary, then complementary, then transversal */
  bnccCodes: string[];
  experienceFieldCodes: string[];
}

/** One video of the staff library, with the player and the whole guide. */
export interface PapoleVideoDetail extends PapoleVideoCard {
  videoUrl: string;
  /** The HLS master playlist; null until the video is converted */
  videoHlsUrl: string | null;
  bnccPrimaryCodes: string[];
  bnccComplementaryCodes: string[];
  bnccTransversalCodes: string[];
  teacherGuide: TeacherGuideData;
}

/** How many videos fall under each value of each filter. */
export interface PapoleVideoLibraryFacets {
  collections: { id: string; name: string; count: number }[];
  experienceFields: { code: string; count: number }[];
  bnccCodes: { code: string; count: number }[];
}

/** One page of the staff video library. */
export interface PapoleVideoLibraryPage {
  items: PapoleVideoCard[];
  total: number;
  page: number;
  limit: number;
  facets: PapoleVideoLibraryFacets;
}

/** The search and the filters of the staff video library. */
export interface PapoleVideoLibraryFilters {
  search: string;
  collectionIds: string[];
  experienceFields: string[];
  bnccCodes: string[];
}
