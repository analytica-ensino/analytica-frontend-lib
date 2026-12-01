import {
  BnccSkillRole,
  ExperienceFieldCode,
  LearningRight,
  TeacherGuideTab,
} from './types';

/** Rótulo de cada aba, na ordem de exibição. */
export const TEACHER_GUIDE_TABS: { value: TeacherGuideTab; label: string }[] = [
  { value: TeacherGuideTab.LEARNING, label: 'O que a turma aprende' },
  { value: TeacherGuideTab.SCENES, label: 'Cena por cena' },
  { value: TeacherGuideTab.CLASSROOM, label: 'Como usar em sala' },
  { value: TeacherGuideTab.MEDIATION, label: 'Mediação' },
  { value: TeacherGuideTab.INCLUSION, label: 'Inclusão' },
];

/** Nome de cada campo de experiência. */
export const EXPERIENCE_FIELD_NAMES: Record<ExperienceFieldCode, string> = {
  [ExperienceFieldCode.EO]: 'O eu, o outro e o nós',
  [ExperienceFieldCode.CG]: 'Corpo, gestos e movimentos',
  [ExperienceFieldCode.TS]: 'Traços, sons, cores e formas',
  [ExperienceFieldCode.EF]: 'Escuta, fala, pensamento e imaginação',
  [ExperienceFieldCode.ET]:
    'Espaços, tempos, quantidades, relações e transformações',
  [ExperienceFieldCode.CO]: 'Computação',
};

/** Rótulo do card da BNCC conforme o papel da habilidade. */
export const BNCC_ROLE_LABELS: Record<BnccSkillRole, string> = {
  [BnccSkillRole.PRIMARY]: 'Objetivo principal',
  [BnccSkillRole.COMPLEMENTARY]: 'Objetivo complementar',
  [BnccSkillRole.TRANSVERSAL]: 'Objetivo transversal',
};

/** Nome de cada direito de aprendizagem. */
export const LEARNING_RIGHT_LABELS: Record<LearningRight, string> = {
  [LearningRight.LIVE_TOGETHER]: 'Conviver',
  [LearningRight.PLAY]: 'Brincar',
  [LearningRight.PARTICIPATE]: 'Participar',
  [LearningRight.EXPLORE]: 'Explorar',
  [LearningRight.EXPRESS]: 'Expressar',
  [LearningRight.KNOW_ONESELF]: 'Conhecer-se',
};

/**
 * Formata segundos como `m:ss`.
 *
 * @param seconds - Segundos desde o início do vídeo
 * @returns Tempo formatado, ex.: `84` → `"1:24"`
 */
export const formatSeconds = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
};

/**
 * Converte o tempo de uma cena em segundos.
 *
 * @param time - `"m:ss"` (como o backend guarda) ou segundos
 * @returns Segundos, ex.: `"1:24"` → `84`
 */
export const parseTimeToSeconds = (time: string | number): number => {
  if (typeof time === 'number') return time;
  const [minutes, seconds] = time.split(':').map(Number);
  return minutes * 60 + seconds;
};

/**
 * Nome do direito de aprendizagem: os valores conhecidos em português, o
 * resto como veio (o campo é texto livre no backend).
 *
 * @param right - Valor de `learning_rights[].right`
 * @returns Nome exibido
 */
export const getLearningRightLabel = (right: string): string =>
  LEARNING_RIGHT_LABELS[right as LearningRight] ?? right;
