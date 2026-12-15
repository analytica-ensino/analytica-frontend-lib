import Text from '../Text/Text';
import { cn } from '../../utils/utils';
import { MedalIcon } from '@phosphor-icons/react/dist/csr/Medal';
import { WarningIcon } from '@phosphor-icons/react/dist/csr/Warning';
import { ScoreType } from '../../types/common';
import { formatScore } from './utils';
import {
  type RankingVariant,
  type SimulatedStudentRankingItem,
  type SimulatedStudentRankingProps,
  type SimulatedRankingCardProps,
} from './types';

/**
 * Position background colors by variant
 */
const POSITION_BACKGROUNDS: Record<RankingVariant, Record<number, string>> = {
  highlight: {
    1: 'bg-success-100',
    2: 'bg-success-50',
    3: 'bg-success-25',
  },
  attention: {
    1: 'bg-error-100',
    2: 'bg-error-50',
    3: 'bg-error-25',
  },
};

/**
 * Badge background colors by variant
 */
const BADGE_BACKGROUNDS: Record<RankingVariant, string> = {
  highlight: 'bg-warning-300',
  attention: 'bg-error-300',
};

/**
 * Score badge classes by variant
 */
const SCORE_BADGE_CLASSES: Record<RankingVariant, string> = {
  highlight: 'bg-success-200 text-success-900',
  attention: 'bg-error-200 text-error-900',
};

/**
 * Individual student card
 */
function StudentCard({
  student,
  variant,
  scoreType = ScoreType.PERCENTAGE,
}: Readonly<{
  student: SimulatedStudentRankingItem;
  variant: RankingVariant;
  scoreType?: ScoreType;
}>) {
  const backgroundClass =
    POSITION_BACKGROUNDS[variant][student.position] || 'bg-background-50';

  return (
    <div
      className={cn(
        'flex flex-row items-center w-full p-4 gap-2 rounded-xl',
        backgroundClass
      )}
    >
      {/* Position badge — a posição vai por extenso num texto sr-only e o
          número visual fica oculto para não ser lido duas vezes. */}
      <Text
        as="span"
        className="sr-only"
      >{`Posição ${student.position}:`}</Text>
      <Text
        as="span"
        size="xs"
        weight="bold"
        aria-hidden="true"
        className={cn(
          'w-5 h-5 rounded-full flex items-center justify-center text-text',
          BADGE_BACKGROUNDS[variant]
        )}
      >
        {student.position}
      </Text>

      {/* Name and optional subtitle */}
      <div className="flex-1 min-w-0 flex flex-col">
        <Text
          size="sm"
          weight="bold"
          className="text-text-950 tracking-[0.2px] truncate"
        >
          {student.name}
        </Text>
        {student.subtitle && (
          <Text size="xs" className="text-text-500 truncate">
            {student.subtitle}
          </Text>
        )}
      </div>

      {/* Score badge */}
      <Text as="span" className="sr-only">
        Média:
      </Text>
      <Text
        as="span"
        size="xs"
        weight="bold"
        className={cn(
          'flex flex-row items-center h-[22px] px-2 rounded text-text',
          SCORE_BADGE_CLASSES[variant]
        )}
      >
        {formatScore(student.average, scoreType)}
      </Text>
    </div>
  );
}

/**
 * Ranking card component
 */
export function SimulatedRankingCard({
  title,
  variant,
  students,
  icon,
  scoreType = ScoreType.PERCENTAGE,
}: SimulatedRankingCardProps) {
  return (
    <div className="flex flex-col gap-4 p-5 bg-background border border-border-50 rounded-xl flex-1">
      <div className="flex items-center justify-between">
        <Text size="md" weight="semibold" className="text-text-950">
          {title}
        </Text>
        {icon}
      </div>
      <div className="flex flex-col gap-2">
        {/* Lista ordenada: o leitor de tela anuncia o total de estudantes e a
            posição de cada linha na lista. */}
        {students.length > 0 && (
          <ol className="flex flex-col gap-2">
            {students.map((student) => (
              <li
                key={
                  student.userInstitutionId ?? `${variant}-${student.position}`
                }
              >
                <StudentCard
                  student={student}
                  variant={variant}
                  scoreType={scoreType}
                />
              </li>
            ))}
          </ol>
        )}
        {students.length === 0 && (
          <Text size="sm" className="text-text-500 text-center py-4">
            Nenhum estudante encontrado
          </Text>
        )}
      </div>
    </div>
  );
}

/**
 * SimulatedStudentRanking - Student ranking component for simulated exams
 *
 * Displays two cards side by side:
 * - Highlight: Top performing students (with medal icon)
 * - Attention: Students needing attention (with warning icon)
 *
 * Supports both percentage (0-100%) and TRI (0-1000) score display.
 *
 * @example
 * ```tsx
 * <SimulatedStudentRanking
 *   highlightStudents={[
 *     { position: 1, name: 'João', average: 85.5 },
 *     { position: 2, name: 'Maria', average: 82.3 },
 *   ]}
 *   attentionStudents={[
 *     { position: 1, name: 'Pedro', average: 45.2 },
 *     { position: 2, name: 'Ana', average: 48.7 },
 *   ]}
 *   scoreType="percentage"
 * />
 * ```
 */
export function SimulatedStudentRanking({
  highlightTitle = 'Estudantes em destaque',
  attentionTitle = 'Estudantes com maior dificuldade',
  highlightStudents,
  attentionStudents,
  scoreType = ScoreType.PERCENTAGE,
}: SimulatedStudentRankingProps) {
  return (
    // By the room the block has, not by the window: the AI assistant docked
    // beside the page narrows it, and the cards then stack (AE-3418).
    <div className="@container w-full">
      <div className="grid grid-cols-1 @5xl:grid-cols-2 print:grid-cols-2 gap-4">
        <SimulatedRankingCard
          title={highlightTitle}
          variant="highlight"
          students={highlightStudents}
          icon={
            <MedalIcon
              size={20}
              weight="fill"
              className="text-warning-500"
              aria-hidden="true"
            />
          }
          scoreType={scoreType}
        />
        <SimulatedRankingCard
          title={attentionTitle}
          variant="attention"
          students={attentionStudents}
          icon={
            <WarningIcon
              size={20}
              weight="fill"
              className="text-error-500"
              aria-hidden="true"
            />
          }
          scoreType={scoreType}
        />
      </div>
    </div>
  );
}

export default SimulatedStudentRanking;
