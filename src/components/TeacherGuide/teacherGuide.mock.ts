import {
  BnccSkillRole,
  ExperienceFieldCode,
  ExperienceFieldRole,
  LearningRight,
  type TeacherGuideData,
} from './types';

/** Guia do EI01, "Palma, pé, palma, pé!", usado na story e nos testes. */
export const TEACHER_GUIDE_EI01: TeacherGuideData = {
  approach:
    'O vídeo é uma brincadeira de corpo que vira descoberta: a turma bate palma e bate o pé com o Tico e percebe que a sequência se repete sempre na mesma ordem. Depois o mesmo padrão aparece em desenho. Na sala, a experiência continua com padrões inventados pelas crianças.',
  scenes: [
    {
      start: 0,
      end: 13,
      description: 'A professora abre o vídeo e chama a turma.',
      focus: 'Convite',
    },
    {
      start: 14,
      end: 35,
      description: 'O Tico chega e pede que a turma bata palma e bata o pé.',
      focus: 'Aquecer os dois movimentos',
    },
    {
      start: 36,
      end: 73,
      description:
        'O Tico faz palma, pé, palma, pé, dá o nome de padrão e pergunta o que vem depois.',
      focus: 'Sequência que se repete na mesma ordem',
    },
    {
      start: 74,
      end: 139,
      description: 'Música do padrão, para marcar com palmas e pés.',
      focus: 'Padrão no ritmo',
    },
    {
      start: 140,
      end: 171,
      description:
        'O padrão vira desenho: a bolinha é a palma e o triângulo é o pé.',
      focus: 'O mesmo padrão em outra linguagem',
    },
    {
      start: 172,
      end: 193,
      description:
        'Um padrão novo (palma, palma, pé) e um pedaço que sumiu para a turma completar.',
      focus: 'Padrão de três tempos',
    },
    {
      start: 194,
      end: 220,
      description:
        'O Tico retoma a ideia, convida a turma a inventar um padrão e se despede.',
      focus: 'Fechamento e convite',
    },
  ],
  experience_fields: [
    { code: ExperienceFieldCode.CO, role: ExperienceFieldRole.PRIMARY },
    { code: ExperienceFieldCode.CG, role: ExperienceFieldRole.COMPLEMENTARY },
    { code: ExperienceFieldCode.TS, role: ExperienceFieldRole.COMPLEMENTARY },
    { code: ExperienceFieldCode.ET, role: ExperienceFieldRole.COMPLEMENTARY },
  ],
  bncc_skills: [
    {
      code: 'EI03CO01',
      role: BnccSkillRole.PRIMARY,
      field: ExperienceFieldCode.CO,
      where:
        'De 0:36 a 1:13 a criança reconhece o padrão palma, pé em sons e movimentos; de 2:20 a 2:51, o mesmo padrão em desenhos.',
    },
    {
      code: 'EI03CG03',
      role: BnccSkillRole.COMPLEMENTARY,
      field: ExperienceFieldCode.CG,
      where:
        'A turma cria e repete os gestos junto com o Tico e na música (1:14 a 2:19).',
    },
    {
      code: 'EI03TS01',
      role: BnccSkillRole.COMPLEMENTARY,
      field: ExperienceFieldCode.TS,
      where:
        'Depois do vídeo, ao inventar padrões com sons do corpo e de objetos.',
    },
    {
      code: 'EI03ET04',
      role: BnccSkillRole.TRANSVERSAL,
      field: ExperienceFieldCode.ET,
      where: 'No registro do padrão com duas formas, como o Tico pede no fim.',
    },
  ],
  general_competency: {
    number: 2,
    how: 'Nas perguntas "O que vem depois?", em que a turma levanta um palpite e confere em seguida.',
  },
  learning_rights: [
    {
      right: LearningRight.PLAY,
      how: 'O vídeo é uma brincadeira de palmas e pés, com música.',
    },
    {
      right: LearningRight.EXPLORE,
      how: 'Movimentos, sons do corpo e sequências que se repetem.',
    },
    {
      right: LearningRight.EXPRESS,
      how: 'Com o corpo e com o desenho, o padrão que descobriu ou inventou.',
    },
    {
      right: LearningRight.PARTICIPATE,
      how: 'Cada criança pode propor o seu padrão para a turma seguir.',
    },
  ],
  tct: [],
  expected_learning: [
    'Repetir o padrão palma, pé na mesma ordem.',
    'Dizer ou mostrar o que vem depois.',
    'Reconhecer o mesmo padrão em desenhos.',
    'Inventar um padrão com dois movimentos.',
  ],
  before: [
    'Abra espaço para a turma ficar em pé e se mexer.',
    'Combine o sinal de parar: mãos para cima, sem som.',
  ],
  during: [
    'Assista ao vídeo inteiro, sem parar. Ele já espera a resposta da turma depois de cada pergunta (uma plaquinha com três bolinhas marca o tempo).',
    'Quem quiser bate palma e pé junto com o Tico e com a música. É opcional.',
  ],
  after: [
    'Criar outro padrão com dois movimentos (palma, joelho).',
    'Um grupo faz o padrão e o outro continua.',
    'Desenhar o padrão com duas formas, como no vídeo.',
  ],
  materials: ['Papel e giz de cera', 'Tampinhas ou blocos de duas cores'],
  questions: [
    'O que vem depois da palma?',
    'Como você sabe?',
    'Que outro padrão dá para fazer com o corpo?',
    'Onde mais tem coisa que se repete?',
  ],
  situations: [
    {
      situation: 'A turma acelera e perde a ordem.',
      what_to_do: 'Diminua o ritmo e fale junto: palma, pé, palma, pé.',
    },
    {
      situation: 'A criança troca a ordem.',
      what_to_do:
        'Faça ao lado dela, devagar, e deixe que ela siga o seu movimento.',
    },
  ],
  inclusion: [
    'Para crianças com deficiência visual, descreva em voz alta o que aparece na tela e ofereça objetos de verdade para tocar durante as atividades.',
    'Para crianças surdas ou com deficiência auditiva, fique de frente para a turma, repita as perguntas com gestos e mostre os objetos de verdade. As palavras e os números principais aparecem escritos na tela.',
    'Para crianças com mobilidade reduzida, deixe os materiais ao alcance, numa mesa na altura certa, e adapte os gestos ao movimento que a criança consegue fazer.',
    'Para crianças com sensibilidade a sons, baixe um pouco o volume na música e nos efeitos.',
  ],
  computing:
    'Eixo Pensamento Computacional, sem computador: a criança reconhece um padrão de repetição em sons, movimentos e desenhos e diz qual é o próximo elemento.',
};
