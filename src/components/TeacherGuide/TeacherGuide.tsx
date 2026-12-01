import { useId, useState, type ReactNode } from 'react';
import Button from '../Button/Button';
import Menu, { MenuContent, MenuItem } from '../Menu/Menu';
import Table, {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../Table/Table';
import Text from '../Text/Text';
import { cn } from '../../utils/utils';
import {
  ExperienceFieldRole,
  TeacherGuideTab,
  type TeacherGuideData,
} from './types';
import {
  BNCC_ROLE_LABELS,
  EXPERIENCE_FIELD_NAMES,
  LEARNING_RIGHT_LABELS,
  TEACHER_GUIDE_TABS,
  formatSeconds,
} from './utils';

export interface TeacherGuideProps {
  /** Conteúdo do `teacher_guide.json` do vídeo. */
  guide: TeacherGuideData;
  /** Recebe o início da cena, em segundos. Sem ele, o tempo não é clicável. */
  onSeek?: (seconds: number) => void;
  /** Aba aberta ao montar; padrão: "O que a turma aprende". */
  defaultTab?: TeacherGuideTab;
  className?: string;
}

const LEARNING_RIGHTS_INTRO =
  'Na Educação Infantil não há componentes curriculares: a BNCC organiza o trabalho em seis direitos de aprendizagem e desenvolvimento (conviver, brincar, participar, explorar, expressar e conhecer-se) e em campos de experiências. Este vídeo e a sequência sugerida mobilizam principalmente estes:';

const BODY_CLASSES = 'text-text-700';

/** Título e corpo de uma seção do guia. */
const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <Text as="h3" size="md" weight="bold" color="text-text-950">
      {title}
    </Text>
    {children}
  </section>
);

/** Lista com bullets. */
const BulletList = ({ items }: { items: ReactNode[] }) => (
  <ul className="flex flex-col gap-1 list-disc pl-5 marker:text-text-700">
    {items.map((item, index) => (
      <Text key={index} as="li" size="sm" className={BODY_CLASSES}>
        {item}
      </Text>
    ))}
  </ul>
);

/** Um item vira parágrafo; vários viram lista; nenhum some com a seção. */
const TextListSection = ({
  title,
  items,
}: {
  title: string;
  items: string[];
}) => {
  if (items.length === 0) return null;
  return (
    <Section title={title}>
      {items.length === 1 ? (
        <Text size="sm" className={BODY_CLASSES}>
          {items[0]}
        </Text>
      ) : (
        <BulletList items={items} />
      )}
    </Section>
  );
};

/** Card de borda clara com rótulo à esquerda e conteúdo à direita. */
const LabeledCard = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <li className="flex gap-4 p-4 rounded-xl border border-border-200 bg-background">
    <Text
      as="span"
      size="sm"
      weight="bold"
      color="text-text-950"
      className="w-24 shrink-0"
    >
      {label}
    </Text>
    <div className="flex flex-col gap-2 min-w-0">{children}</div>
  </li>
);

/** Rótulo pequeno em caixa alta seguido do texto. */
const CardField = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-1">
    <Text
      as="span"
      size="2xs"
      weight="bold"
      color="text-text-950"
      className="uppercase"
    >
      {label}
    </Text>
    <Text size="sm" className={BODY_CLASSES}>
      {value}
    </Text>
  </div>
);

const LearningTab = ({ guide }: { guide: TeacherGuideData }) => {
  const primaryField = guide.experience_fields.find(
    (field) => field.role === ExperienceFieldRole.PRIMARY
  );
  const complementaryFields = guide.experience_fields
    .filter((field) => field.role === ExperienceFieldRole.COMPLEMENTARY)
    .map((field) => EXPERIENCE_FIELD_NAMES[field.code]);

  return (
    <>
      <Section title="Objetivos de aprendizagem e desenvolvimento da BNCC">
        <Text size="sm" className={BODY_CLASSES}>
          {primaryField &&
            `Campo de experiência principal: ${EXPERIENCE_FIELD_NAMES[primaryField.code]}.`}
          {complementaryFields.length > 0 &&
            ` Campos complementares: ${complementaryFields.join('; ')}.`}
        </Text>
        <ul className="flex flex-col gap-2">
          {guide.bncc_skills.map((skill) => (
            <LabeledCard key={skill.code} label={`(${skill.code})`}>
              <CardField
                label={BNCC_ROLE_LABELS[skill.role]}
                value={EXPERIENCE_FIELD_NAMES[skill.field]}
              />
              <CardField label="No vídeo" value={skill.where} />
            </LabeledCard>
          ))}
        </ul>
      </Section>

      <Section title="Competência geral da BNCC">
        <Text size="sm" className={BODY_CLASSES}>
          <Text as="strong" size="sm" weight="bold" color="text-text-950">
            Competência {guide.general_competency.number}:
          </Text>{' '}
          {guide.general_competency.how}
        </Text>
      </Section>

      {guide.learning_rights.length > 0 && (
        <Section title="Direitos de aprendizagem e desenvolvimento">
          <Text size="sm" className={BODY_CLASSES}>
            {LEARNING_RIGHTS_INTRO}
          </Text>
          <BulletList
            items={guide.learning_rights.map((item) => (
              <>
                <Text as="strong" size="sm" weight="bold" color="text-text-950">
                  {LEARNING_RIGHT_LABELS[item.right]}:
                </Text>{' '}
                {item.how}
              </>
            ))}
          />
        </Section>
      )}

      {guide.tct.length > 0 && (
        <Section title="Temas Contemporâneos Transversais">
          <ul className="flex flex-col gap-2">
            {guide.tct.map((theme) => (
              <li
                key={theme}
                className="p-4 rounded-xl border border-border-200 bg-background"
              >
                <Text size="sm" className={BODY_CLASSES}>
                  {theme}
                </Text>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <TextListSection
        title="O que esperamos ver nas crianças"
        items={guide.expected_learning}
      />

      {guide.computing && (
        <Section title="Computação na Educação Infantil">
          <Text size="sm" className={BODY_CLASSES}>
            {guide.computing}
          </Text>
        </Section>
      )}
    </>
  );
};

const ScenesTab = ({
  guide,
  onSeek,
}: {
  guide: TeacherGuideData;
  onSeek?: (seconds: number) => void;
}) => (
  <Table variant="borderless">
    <TableHeader>
      <TableRow variant="defaultBorderless">
        <TableHead className="!px-2 !text-sm">Trecho</TableHead>
        <TableHead className="!px-2 !text-sm">O que acontece</TableHead>
        <TableHead className="!px-2 !text-sm">Conceito</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {guide.scenes.map((scene) => {
        const range = `${formatSeconds(scene.start)} a ${formatSeconds(scene.end)}`;
        return (
          <TableRow key={scene.start} variant="defaultBorderless">
            <TableCell className="align-top !px-2 !py-2">
              {onSeek ? (
                <Button
                  size="extra-small"
                  className="!px-3 !py-1.5 rounded-full"
                  aria-label={`Ir para ${formatSeconds(scene.start)} no vídeo`}
                  onClick={() => onSeek(scene.start)}
                >
                  {range}
                </Button>
              ) : (
                <Text as="span" size="xs" weight="bold" color="text-text-950">
                  {range}
                </Text>
              )}
            </TableCell>
            <TableCell className="align-top whitespace-normal !px-2 !py-2">
              <Text size="sm" className={BODY_CLASSES}>
                {scene.description}
              </Text>
            </TableCell>
            <TableCell className="align-top whitespace-normal !px-2 !py-2">
              <Text size="sm" className={BODY_CLASSES}>
                {scene.focus}
              </Text>
            </TableCell>
          </TableRow>
        );
      })}
    </TableBody>
  </Table>
);

const ClassroomTab = ({ guide }: { guide: TeacherGuideData }) => (
  <>
    <TextListSection title="Antes do vídeo" items={guide.before} />
    <TextListSection title="Durante" items={guide.during} />
    <TextListSection title="Depois" items={guide.after} />
    <TextListSection title="Materiais" items={guide.materials} />
  </>
);

const MediationTab = ({ guide }: { guide: TeacherGuideData }) => (
  <>
    <TextListSection title="Perguntas que ajudam" items={guide.questions} />
    <TextListSection
      title="Situações comuns e como intervir"
      items={guide.situations.map(
        (item) => `${item.situation} ${item.what_to_do}`
      )}
    />
  </>
);

const InclusionTab = ({ guide }: { guide: TeacherGuideData }) => (
  <>
    <TextListSection
      title="Acessibilidade e inclusão"
      items={guide.inclusion}
    />
    {guide.care && (
      <Section title="Cuidados">
        <Text size="sm" className={BODY_CLASSES}>
          {guide.care}
        </Text>
      </Section>
    )}
  </>
);

/**
 * Guia do Professor de um vídeo da Biblioteca de Vídeos EI, em cinco abas.
 * Começa no título "Guia do professor"; player, cabeçalho e card lateral
 * (com a abordagem) ficam com a tela que usa o componente.
 *
 * @example
 * ```tsx
 * <TeacherGuide guide={teacherGuide} onSeek={(s) => player.seek(s)} />
 * ```
 */
export const TeacherGuide = ({
  guide,
  onSeek,
  defaultTab = TeacherGuideTab.LEARNING,
  className,
}: TeacherGuideProps) => {
  const [activeTab, setActiveTab] = useState<TeacherGuideTab>(defaultTab);
  const baseId = useId();
  const tabId = (tab: TeacherGuideTab) => `${baseId}-tab-${tab}`;
  const panelId = (tab: TeacherGuideTab) => `${baseId}-panel-${tab}`;

  const panels: Record<TeacherGuideTab, ReactNode> = {
    [TeacherGuideTab.LEARNING]: <LearningTab guide={guide} />,
    [TeacherGuideTab.SCENES]: <ScenesTab guide={guide} onSeek={onSeek} />,
    [TeacherGuideTab.CLASSROOM]: <ClassroomTab guide={guide} />,
    [TeacherGuideTab.MEDIATION]: <MediationTab guide={guide} />,
    [TeacherGuideTab.INCLUSION]: <InclusionTab guide={guide} />,
  };

  return (
    <div className={cn('flex flex-col gap-4 w-full', className)}>
      <Text as="h2" size="md" weight="bold" color="text-text-950">
        Guia do professor
      </Text>

      <Menu
        value={activeTab}
        defaultValue={defaultTab}
        variant="menu2"
        semantics="tabs"
        onValueChange={(value) => setActiveTab(value as TeacherGuideTab)}
        className="!p-0 border-b border-border-200"
      >
        <MenuContent variant="menu2" aria-label="Guia do professor">
          {TEACHER_GUIDE_TABS.map((tab) => (
            <MenuItem
              key={tab.value}
              value={tab.value}
              variant="menu2"
              id={tabId(tab.value)}
              aria-controls={panelId(tab.value)}
              className="!text-sm !px-2 whitespace-nowrap"
            >
              {tab.label}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>

      <div
        role="tabpanel"
        id={panelId(activeTab)}
        aria-labelledby={tabId(activeTab)}
        tabIndex={0}
        className="flex flex-col gap-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-indicator-info rounded-sm"
      >
        {panels[activeTab]}
      </div>
    </div>
  );
};

export default TeacherGuide;
