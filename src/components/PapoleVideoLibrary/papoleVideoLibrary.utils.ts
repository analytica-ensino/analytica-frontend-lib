import { EXPERIENCE_FIELD_NAMES } from '../TeacherGuide/utils';
import type { ExperienceFieldCode } from '../TeacherGuide/types';
import type { PapoleVideoCard } from '../../types/papoleVideos';

/** Videos per page of the library, as in the Figma. */
export const PAPOLE_VIDEO_LIBRARY_PAGE_SIZE = 24;

/** The BNCC age groups of Early Childhood, by code. */
const AGE_GROUP_NAMES: Record<string, string> = {
  EI01: 'Bebês',
  EI02: 'Crianças bem pequenas',
  EI03: 'Crianças pequenas',
};

/**
 * A duration as the cards show it.
 *
 * @param seconds - Whole seconds
 * @returns e.g. "1min 49s", "2min", "45s", "1h 5min"
 */
export const formatVideoDuration = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`;
  if (minutes > 0) return rest > 0 ? `${minutes}min ${rest}s` : `${minutes}min`;
  return `${rest}s`;
};

/** Two digits, as the episode numbers are written ("EP 01"). */
const twoDigits = (value: number) => String(value).padStart(2, '0');

/**
 * The line above a card's title.
 *
 * @param video - The card
 * @returns e.g. "EI03 • Coleção Gotinhas • EP 01" (the card shows it in capitals)
 */
export const videoKicker = (video: PapoleVideoCard): string =>
  [
    video.ageGroup,
    `Coleção ${video.collection.name}`,
    `EP ${twoDigits(video.episode)}`,
  ]
    .filter(Boolean)
    .join(' • ');

/**
 * The line under a video's title on its page.
 *
 * @param video - The video
 * @returns e.g. "Episódio 01 • Coleção Gotinhas"
 */
export const videoSubtitle = (video: PapoleVideoCard): string =>
  `Episódio ${twoDigits(video.episode)} • Coleção ${video.collection.name}`;

/**
 * The age group of a video, as its page shows it.
 *
 * @param video - The video
 * @returns e.g. "Crianças pequenas (EI03)"; the age range without a known group
 */
export const videoAgeGroupLabel = (video: PapoleVideoCard): string => {
  const name = video.ageGroup ? AGE_GROUP_NAMES[video.ageGroup] : undefined;
  return name ? `${name} (${video.ageGroup})` : video.ageRange;
};

/**
 * The name of an experience field.
 *
 * @param code - Its code (`ET`)
 * @returns e.g. "Espaços, tempos, quantidades, relações e transformações"; the
 * code itself when unknown
 */
export const experienceFieldName = (code: string): string =>
  EXPERIENCE_FIELD_NAMES[code as ExperienceFieldCode] ?? code;

/**
 * How many videos matched.
 *
 * @param total - The number of videos
 * @returns "1 vídeo", "39 vídeos"
 */
export const videoCountLabel = (total: number): string =>
  total === 1 ? '1 vídeo' : `${total} vídeos`;

/**
 * A multi-select's text once something is chosen.
 *
 * @param count - How many values are chosen
 * @returns "1 selecionado", "2 selecionados"
 */
export const selectedLabel = (count: number): string =>
  count === 1 ? '1 selecionado' : `${count} selecionados`;
