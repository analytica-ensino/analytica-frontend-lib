import type { ReactNode } from 'react';
import Modal from '../Modal/Modal';
import Alert from '../Alert/Alert';
import Text from '../Text/Text';
import { SkeletonText } from '../Skeleton/Skeleton';
import { cn } from '../../utils/utils';
import {
  bgClassToCssVar,
  describeArc,
  polarToCartesian,
} from '../../utils/chartUtils';

/** Where the highlighted slice starts: three o'clock, as in the UX. */
const SLICE_START_ANGLE = 90;

/**
 * One line of the breakdown under the pie (e.g. a simulado type).
 */
export interface TimeChartItemBreakdownRow {
  /** Stable key for the list */
  key: string;
  /** Text of the line, already formatted (e.g. "Simulados tipo enem (6% - 1.616 horas)") */
  label: string;
  /** Tailwind bg- class of the dot */
  colorClass: string;
}

/**
 * Props for {@link TimeChartItemModal}
 */
export interface TimeChartItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Modal title, the slice's legend label (e.g. "Atividades (Enviadas pelo professor)") */
  title: string;
  /** What the item counts, shown in the info alert */
  infoText: string;
  /** Label of the total (e.g. "Total de atividades realizadas") */
  totalLabel: string;
  /** The total, formatted; ignored while loading */
  totalValue?: string;
  /** The reach line (e.g. "32 NREs • 124 escolas • 134 turmas • 134 estudantes") */
  reachText?: string;
  /** Icon beside the total label */
  totalIcon?: ReactNode;
  /** The sentence above the pie (e.g. "Os simulados ocuparam 15% das horas…") */
  summary: string;
  /** Share of the slice, 0-100, as the page's pie shows it */
  percentage: number;
  /** Tailwind bg- class of the slice, the same as the page's pie */
  colorClass: string;
  /** Title of the breakdown list; the list only shows with rows */
  breakdownTitle?: string;
  breakdown?: TimeChartItemBreakdownRow[];
  /** True while the total and the reach are being fetched */
  loading?: boolean;
  /** Shown in place of the total and the reach when they could not be fetched */
  errorMessage?: string;
}

/**
 * A pie with one slice: the item over the gray of everything else.
 */
const SingleSlicePie = ({
  percentage,
  colorClass,
  size = 200,
}: {
  percentage: number;
  colorClass: string;
  size?: number;
}) => {
  const center = size / 2;
  const radius = size * 0.48;
  const clamped = Math.min(Math.max(percentage, 0), 100);
  const endAngle = SLICE_START_ANGLE + (clamped / 100) * 360;
  const label = polarToCartesian(
    center,
    center,
    radius * 0.6,
    (SLICE_START_ANGLE + endAngle) / 2
  );
  const fill = { fill: bgClassToCssVar(colorClass) };

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      data-testid="time-chart-item-pie"
    >
      <circle cx={center} cy={center} r={radius} className="fill-border-100" />
      {clamped >= 99.99 && (
        <circle cx={center} cy={center} r={radius} style={fill} />
      )}
      {clamped > 0 && clamped < 99.99 && (
        <path
          d={describeArc(center, center, radius, SLICE_START_ANGLE, endAngle)}
          style={fill}
        />
      )}
      {clamped > 0 && (
        <text
          x={clamped >= 99.99 ? center : label.x}
          y={clamped >= 99.99 ? center : label.y}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-white"
          style={{ fontSize: '14px', fontWeight: 500 }}
        >
          {`${Math.round(clamped)}%`}
        </text>
      )}
    </svg>
  );
};

/**
 * Detail of a "Dados de horas por item" slice, as the UX drew it; presentational,
 * the consumer formats every number and sentence.
 */
export const TimeChartItemModal = ({
  isOpen,
  onClose,
  title,
  infoText,
  totalLabel,
  totalValue,
  reachText,
  totalIcon,
  summary,
  percentage,
  colorClass,
  breakdownTitle,
  breakdown,
  loading = false,
  errorMessage,
}: TimeChartItemModalProps) => {
  const showsBreakdown = Boolean(breakdown?.length);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="xl">
      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-4 p-5 bg-background border border-border-50 rounded-xl">
          <Alert
            action="info"
            variant="solid"
            description={infoText}
            className="w-full"
          />

          <div className="flex flex-col gap-3">
            <div className="flex flex-row items-center gap-2">
              {totalIcon && (
                <Text
                  as="span"
                  className="text-text-600 [&>svg]:w-4 [&>svg]:h-4"
                  aria-hidden="true"
                >
                  {totalIcon}
                </Text>
              )}
              <Text
                weight="bold"
                className="text-text-600 uppercase text-[8px] leading-[100%]"
              >
                {totalLabel}
              </Text>
            </div>

            {loading && (
              <div
                className="flex flex-col gap-3"
                data-testid="time-chart-item-loading"
              >
                <SkeletonText className="w-24 h-6" />
                <SkeletonText className="w-72 h-4" />
              </div>
            )}

            {!loading && errorMessage && (
              <Text size="sm" className="text-text-600" role="alert">
                {errorMessage}
              </Text>
            )}

            {!loading && !errorMessage && (
              <>
                <Text
                  size="2xl"
                  weight="bold"
                  className="text-primary-800 leading-[100%] tracking-[0.2px]"
                  data-testid="time-chart-item-total"
                >
                  {totalValue}
                </Text>
                {reachText && (
                  <Text
                    size="sm"
                    className="text-text-600 leading-[100%]"
                    data-testid="time-chart-item-reach"
                  >
                    {reachText}
                  </Text>
                )}
              </>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-6 p-5 bg-background border border-border-50 rounded-xl">
          <Text as="h3" size="lg" weight="bold" className="text-text-950">
            {summary}
          </Text>

          <div className="flex items-center justify-center py-2">
            <SingleSlicePie percentage={percentage} colorClass={colorClass} />
          </div>

          {showsBreakdown && (
            <div className="flex flex-col gap-4">
              {breakdownTitle && (
                <Text as="h4" size="lg" weight="bold" className="text-text-950">
                  {breakdownTitle}
                </Text>
              )}
              <ul className="flex flex-col gap-3">
                {breakdown?.map((row) => (
                  <li
                    key={row.key}
                    className="flex flex-row items-center gap-2"
                  >
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full shrink-0',
                        row.colorClass
                      )}
                      aria-hidden="true"
                    />
                    <Text size="md" className="text-text-600">
                      {row.label}
                    </Text>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
};

export default TimeChartItemModal;
