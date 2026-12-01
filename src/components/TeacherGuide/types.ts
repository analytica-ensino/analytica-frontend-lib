/** Abas do Guia do Professor, na ordem em que aparecem. */
export enum TeacherGuideTab {
  LEARNING = 'learning',
  SCENES = 'scenes',
  CLASSROOM = 'classroom',
  MEDIATION = 'mediation',
  INCLUSION = 'inclusion',
}

/** Campos de experiência da Educação Infantil (letras do código BNCC). */
export enum ExperienceFieldCode {
  EO = 'EO',
  CG = 'CG',
  TS = 'TS',
  EF = 'EF',
  ET = 'ET',
  CO = 'CO',
}

/** Papel de um campo de experiência no vídeo. */
export enum ExperienceFieldRole {
  PRIMARY = 'primary',
  COMPLEMENTARY = 'complementary',
}

/** Papel de uma habilidade da BNCC no vídeo. */
export enum BnccSkillRole {
  PRIMARY = 'primary',
  COMPLEMENTARY = 'complementary',
  TRANSVERSAL = 'transversal',
}

/** Direitos de aprendizagem e desenvolvimento da BNCC. */
export enum LearningRight {
  LIVE_TOGETHER = 'live_together',
  PLAY = 'play',
  PARTICIPATE = 'participate',
  EXPLORE = 'explore',
  EXPRESS = 'express',
  KNOW_ONESELF = 'know_oneself',
}

/** Cena do roteiro; tempos em segundos inteiros desde o início do vídeo. */
export interface TeacherGuideScene {
  start: number;
  end: number;
  description: string;
  focus: string;
}

export interface TeacherGuideExperienceField {
  code: ExperienceFieldCode;
  role: ExperienceFieldRole;
}

export interface TeacherGuideBnccSkill {
  code: string;
  role: BnccSkillRole;
  field: ExperienceFieldCode;
  where: string;
}

export interface TeacherGuideLearningRight {
  right: LearningRight;
  how: string;
}

export interface TeacherGuideSituation {
  situation: string;
  what_to_do: string;
}

/** Conteúdo do `teacher_guide.json` de um vídeo (chaves em inglês). */
export interface TeacherGuideData {
  approach: string;
  scenes: TeacherGuideScene[];
  experience_fields: TeacherGuideExperienceField[];
  bncc_skills: TeacherGuideBnccSkill[];
  general_competency: { number: number; how: string };
  learning_rights: TeacherGuideLearningRight[];
  tct: string[];
  expected_learning: string[];
  before: string[];
  during: string[];
  after: string[];
  materials: string[];
  questions: string[];
  situations: TeacherGuideSituation[];
  inclusion: string[];
  care?: string;
  computing?: string;
}
