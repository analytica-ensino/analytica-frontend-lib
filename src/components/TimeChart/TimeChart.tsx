import {
  useId,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import Text from '../Text/Text';
import { Tooltip } from '../Tooltip/Tooltip';
import { cn } from '../../utils/utils';
import {
  bgClassToCssVar,
  polarToCartesian,
  describeArc,
} from '../../utils/chartUtils';
import { ChartDataTable } from '../shared/ChartDataTable';

export { bgClassToCssVar } from '../../utils/chartUtils';
import { PROFILE_ROLES } from '../../types/chat';
import type { StudentsHighlightPeriod } from '../../hooks/useStudentsHighlight';

/**
 * Keys for TimeChart categories, matching the API field names.
 */
export enum TIME_CHART_CATEGORY_KEY {
  ACTIVITIES = 'activities',
  CONTENT = 'content',
  SIMULATIONS = 'simulations',
  QUESTIONNAIRES = 'questionnaires',
  RECOMMENDED_LESSONS = 'recommendedLessons',
}

/**
 * A single category of time data (e.g., "Atividades", "Conteúdo")
 */
export interface TimeChartCategory {
  /** Unique key matching the API field name */
  key: TIME_CHART_CATEGORY_KEY;
  /** Display label for legends */
  label: string;
  /** Tailwind bg- color class (e.g., "bg-success-700") */
  colorClass: string;
}

/**
 * A single period entry from the API hoursByPeriod array.
 * Can be passed directly from the API response.
 * The `label` field is the period label, other fields are hours by category key.
 */
export interface TimeChartDayData {
  label: string;
  [key: string]: string | number;
}

/**
 * Complete data for the TimeChart component
 */
export interface TimeChartData {
  /** Category definitions (determines colors and legend) */
  categories: TimeChartCategory[];
  /** Per-period breakdown for the stacked bar chart (API hoursByPeriod) */
  hoursByPeriod: TimeChartDayData[];
  /** Percentages for pie chart by category key (API hoursByItem, 0-100).
   *  When provided, pie chart uses these. Otherwise computes from hoursByPeriod totals. */
  hoursByItem?: Record<string, number>;
}

/**
 * Props for the TimeChart component
 */
export interface TimeChartProps extends HTMLAttributes<HTMLDivElement> {
  /** Chart data including categories and period breakdown */
  data: TimeChartData;
  /** Title for the bar chart card */
  barChartTitle?: string;
  /** Title for the pie chart card */
  pieChartTitle?: string;
  /** Height of the bar chart area in pixels */
  chartHeight?: number;
  /** SVG pie chart diameter in pixels */
  pieSize?: number;
  /**
   * Suffix appended to the bar chart values (Y-axis and tooltips).
   * Defaults to 'h' (hours). Pass '' for plain counts.
   */
  unitSuffix?: string;
  /**
   * Called with the category of the pie slice the user clicks (or activates
   * with Enter/Space). Omit it and the pie stays a plain picture.
   */
  onPieSliceClick?: (key: TIME_CHART_CATEGORY_KEY) => void;
}

/**
 * Predefined category configs for student profile
 */
export const STUDENT_CATEGORIES: TimeChartCategory[] = [
  {
    key: TIME_CHART_CATEGORY_KEY.ACTIVITIES,
    label: 'Atividades (Enviadas pelo professor)',
    colorClass: 'bg-success-700',
  },
  {
    key: TIME_CHART_CATEGORY_KEY.SIMULATIONS,
    label: 'Simulados',
    colorClass: 'bg-warning-300',
  },
  {
    key: TIME_CHART_CATEGORY_KEY.QUESTIONNAIRES,
    label: 'Questionários (Questões nas videoaulas)',
    colorClass: 'bg-indicator-info',
  },
  {
    key: TIME_CHART_CATEGORY_KEY.CONTENT,
    label: 'Videoaulas',
    colorClass: 'bg-success-300',
  },
  {
    key: TIME_CHART_CATEGORY_KEY.RECOMMENDED_LESSONS,
    label: 'Videoaulas recomendadas',
    colorClass: 'bg-indicator-positive',
  },
];

/**
 * Predefined category configs for other profiles (teacher, manager)
 */
export const DEFAULT_CATEGORIES: TimeChartCategory[] = [
  {
    key: TIME_CHART_CATEGORY_KEY.ACTIVITIES,
    label: 'Atividades (Enviadas pelo professor)',
    colorClass: 'bg-success-700',
  },
  {
    key: TIME_CHART_CATEGORY_KEY.RECOMMENDED_LESSONS,
    label: 'Videoaulas recomendadas',
    colorClass: 'bg-indicator-positive',
  },
];

// ─── API Types ───────────────────────────────────────────────

/**
 * Request body for POST /access-report/access/chart
 */
export interface TimeChartRequest {
  period: StudentsHighlightPeriod;
  targetProfile: PROFILE_ROLES;
  schoolGroupIds?: string[];
  schoolIds?: string[];
  allSchoolGroupsSelected?: boolean;
  allSchoolsSelected?: boolean;
}

/**
 * A single period entry for student profile response
 */
export interface TimeChartStudentPeriodItem {
  label: string;
  activities: number;
  content: number;
  simulations: number;
  questionnaires: number;
  recommendedLessons: number;
}

/**
 * Hours by item breakdown for student profile (percentages 0-100)
 */
export interface TimeChartStudentItemBreakdown {
  activities: number;
  content: number;
  simulations: number;
  questionnaires: number;
  recommendedLessons: number;
}

/**
 * API response data for student profile
 */
export interface TimeChartStudentData {
  labels: string[];
  hoursByPeriod: TimeChartStudentPeriodItem[];
  hoursByItem: TimeChartStudentItemBreakdown;
}

/**
 * A single period entry for non-student profile response
 */
export interface TimeChartDefaultPeriodItem {
  label: string;
  activities: number;
  recommendedLessons: number;
}

/**
 * Hours by item breakdown for non-student profiles (percentages 0-100)
 */
export interface TimeChartDefaultItemBreakdown {
  activities: number;
  recommendedLessons: number;
}

/**
 * API response data for non-student profiles
 */
export interface TimeChartDefaultData {
  labels: string[];
  hoursByPeriod: TimeChartDefaultPeriodItem[];
  hoursByItem: TimeChartDefaultItemBreakdown;
}

/**
 * Full API response wrapper
 */
export interface TimeChartResponse<
  T extends TimeChartStudentData | TimeChartDefaultData,
> {
  message: string;
  data: T;
}

// ─── Utilities ───────────────────────────────────────────────

/**
 * Calculate Y-axis tick values formatted for hours display.
 * Rounds up to the nearest multiple of 4 so that dividing into 4 equal
 * intervals always produces integer ticks with uniform spacing.
 */
export const calculateHourTicks = (maxHours: number): number[] => {
  if (maxHours <= 0) return [0];

  const niceMax = Math.ceil(maxHours / 4) * 4;
  const step = niceMax / 4;

  return [niceMax, step * 3, step * 2, step, 0];
};

/**
 * Safely reads a numeric value from a day data entry by category key
 */
const getDayValue = (day: TimeChartDayData, key: string): number =>
  Number(day[key]) || 0;

// ─── Sub-components ──────────────────────────────────────────

const LegendItem = ({ color, label }: { color: string; label: string }) => (
  <div className="flex flex-row items-center gap-2">
    <div className={cn('w-2 h-2 rounded-full', color)} aria-hidden="true" />
    <Text size="sm" weight="medium" className="text-text-600">
      {label}
    </Text>
  </div>
);

const ChartCard = ({
  title,
  categories,
  children,
  className,
  contentGapClassName = 'gap-4',
  ...props
}: {
  title: string;
  categories: TimeChartCategory[];
  children: ReactNode;
  className?: string;
  /** Vertical gap between the header block and the chart area */
  contentGapClassName?: string;
} & HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'flex flex-col min-w-0 p-5 bg-background border border-border-50 rounded-xl',
      contentGapClassName,
      className
    )}
    {...props}
  >
    {/* Header: title + legends */}
    <div className="flex flex-col gap-4">
      <Text
        as="h3"
        size="lg"
        weight="bold"
        className="text-text-950 tracking-[0.2px]"
      >
        {title}
      </Text>
      <div className="flex flex-row flex-wrap justify-between gap-x-6 gap-y-2">
        {categories.map((cat) => (
          <LegendItem key={cat.key} color={cat.colorClass} label={cat.label} />
        ))}
      </div>
    </div>
    {children}
  </div>
);

const YAxis = ({
  ticks,
  chartHeight,
  unitSuffix,
}: {
  ticks: number[];
  chartHeight: number;
  unitSuffix: string;
}) => (
  // `shrink-0` keeps the scale readable while the plot area absorbs the
  // shrinking; the smaller type/padding below `sm` buys room for the bars.
  <div
    className="flex flex-col justify-between items-end shrink-0 pr-2 sm:pr-3"
    style={{ height: chartHeight }}
    aria-hidden="true"
  >
    {ticks.map((tick, index) => (
      <Text
        key={`${tick}-${index}`}
        size="2xs"
        weight="normal"
        className="text-text-700 whitespace-nowrap sm:text-md"
      >
        {tick === 0 ? '0' : `${tick}${unitSuffix}`}
      </Text>
    ))}
  </div>
);

const GridLines = ({
  ticks,
  chartHeight,
}: {
  ticks: number[];
  chartHeight: number;
}) => (
  <div
    className="absolute inset-0 flex flex-col justify-between pointer-events-none"
    style={{ height: chartHeight }}
  >
    {ticks.map((tick, index) => (
      <div
        key={`grid-${tick}-${index}`}
        className="w-full border-t border-dashed border-border-200"
      />
    ))}
  </div>
);

const StackedBar = ({
  day,
  categories,
  maxValue,
  chartHeight,
  unitSuffix,
}: {
  day: TimeChartDayData;
  categories: TimeChartCategory[];
  maxValue: number;
  chartHeight: number;
  unitSuffix: string;
}) => {
  const nonZeroCategories = categories.filter(
    (cat) => getDayValue(day, cat.key) > 0
  );

  const tooltipContent =
    nonZeroCategories.length > 0 ? (
      <div className="flex flex-col gap-1">
        {nonZeroCategories.map((cat) => (
          <div key={cat.key} className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: bgClassToCssVar(cat.colorClass) }}
            />
            <Text as="span" size="xs" weight="medium" color="text-white">
              {cat.label}: {getDayValue(day, cat.key)}
              {unitSuffix}
            </Text>
          </div>
        ))}
      </div>
    ) : null;

  return (
    <Tooltip
      content={tooltipContent ?? ''}
      disabled={!tooltipContent}
      position="top"
      className="flex-1 min-w-0"
      contentClassName="whitespace-normal"
    >
      <div className="flex flex-col items-center gap-2 w-full min-w-0 cursor-pointer group/bar">
        <div
          className="w-full flex flex-col-reverse items-center justify-start relative"
          style={{ height: chartHeight }}
        >
          {categories.map((cat) => {
            const value = getDayValue(day, cat.key);
            const segmentHeight =
              maxValue === 0 ? 0 : (value / maxValue) * chartHeight;
            if (segmentHeight === 0) return null;

            const isFirst = cat === nonZeroCategories[0];
            // Index access instead of .at() for old-browser support
            // (Chrome < 92 / Android 7), see FRONTEND-LOGIN-WEB-20.
            const isLast =
              cat === nonZeroCategories[nonZeroCategories.length - 1];

            return (
              <div
                key={cat.key}
                data-testid={`bar-segment-${day.label}-${cat.key}`}
                className={cn(
                  // Fluid width capped at the original 36px: the bar shrinks
                  // with its column on narrow screens instead of forcing the
                  // chart wider than the card.
                  'w-full max-w-9',
                  cat.colorClass,
                  isFirst && 'rounded-b',
                  isLast && 'rounded-t',
                  isFirst && isLast && 'rounded'
                )}
                style={{ height: `${segmentHeight}px` }}
              />
            );
          })}
          {nonZeroCategories.length > 0 && (
            <div className="absolute inset-0 bg-white/50 opacity-0 group-hover/bar:opacity-100 transition-opacity duration-200 rounded-md pointer-events-none z-20" />
          )}
        </div>
        <Text
          size="2xs"
          weight="normal"
          // By the chart's own width, so the 12 months fit on one line
          className="w-full text-text-700 text-center leading-tight break-words @md:text-xs @xl:text-md"
          data-testid={`day-label-${day.label}`}
        >
          {day.label}
        </Text>
      </div>
    </Tooltip>
  );
};

const PieChart = ({
  categories,
  totals,
  size,
  onSliceClick,
}: {
  categories: TimeChartCategory[];
  totals: Record<string, number>;
  size: number;
  onSliceClick?: (key: TIME_CHART_CATEGORY_KEY) => void;
}) => {
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const grandTotal = categories.reduce(
    // istanbul ignore next -- defensive: parent always provides all keys
    (sum, cat) => sum + (totals[cat.key] ?? 0),
    0
  );

  if (grandTotal === 0) {
    const radius = size * 0.4;
    const center = size / 2;
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        data-testid="pie-chart"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          className="fill-background-300"
        />
      </svg>
    );
  }

  const radius = size * 0.4;
  const center = size / 2;
  let cumulativeAngle = 0;

  const slices = categories
    .map((cat) => {
      // istanbul ignore next -- defensive: parent always provides all keys
      const value = totals[cat.key] ?? 0;
      const percentage = (value / grandTotal) * 100;
      const angle = (percentage / 100) * 360;
      const startAngle = cumulativeAngle;
      const endAngle = cumulativeAngle + angle;
      const midAngle = startAngle + angle / 2;

      cumulativeAngle = endAngle;

      return { cat, percentage, startAngle, endAngle, midAngle };
    })
    .filter((s) => s.percentage > 0);

  const hoveredData = hoveredSlice
    ? slices.find((s) => s.cat.key === hoveredSlice)
    : null;

  const tooltipPos = hoveredData
    ? polarToCartesian(center, center, radius * 0.6, hoveredData.midAngle)
    : { x: 0, y: 0 };

  return (
    <div className="relative inline-block">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden={onSliceClick ? undefined : 'true'}
        data-testid="pie-chart"
        onMouseLeave={() => setHoveredSlice(null)}
      >
        {slices.map((slice) => {
          const path =
            slice.percentage >= 99.99
              ? undefined
              : describeArc(
                  center,
                  center,
                  radius,
                  slice.startAngle,
                  slice.endAngle
                );

          const labelPos = polarToCartesian(
            center,
            center,
            radius * 0.6,
            slice.midAngle
          );

          return (
            <g
              key={slice.cat.key}
              data-testid={`pie-slice-${slice.cat.key}`}
              onMouseEnter={() => setHoveredSlice(slice.cat.key)}
              className="cursor-pointer outline-none focus-visible:opacity-80"
              {...(onSliceClick && {
                role: 'button',
                tabIndex: 0,
                'aria-label': `${slice.cat.label}: ${Math.round(slice.percentage)}%`,
                onClick: () => onSliceClick(slice.cat.key),
                onFocus: () => setHoveredSlice(slice.cat.key),
                onBlur: () => setHoveredSlice(null),
                onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSliceClick(slice.cat.key);
                  }
                },
              })}
            >
              {slice.percentage >= 99.99 ? (
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  style={{ fill: bgClassToCssVar(slice.cat.colorClass) }}
                />
              ) : (
                <path
                  d={path}
                  style={{ fill: bgClassToCssVar(slice.cat.colorClass) }}
                />
              )}
              {hoveredSlice === slice.cat.key &&
                (slice.percentage >= 99.99 ? (
                  <circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="white"
                    opacity={0.5}
                    style={{ pointerEvents: 'none' }}
                  />
                ) : (
                  <path
                    d={path}
                    fill="white"
                    opacity={0.5}
                    style={{ pointerEvents: 'none' }}
                  />
                ))}
              {slice.percentage >= 5 && (
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-white text-xs font-bold"
                  style={{ fontSize: '12px', pointerEvents: 'none' }}
                >
                  {`${Math.round(slice.percentage)}%`}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hoveredData && (
        <div
          className="absolute bg-background-900 text-white px-4 py-2 rounded-lg shadow-[0px_3px_10px_0px_rgba(38,38,38,0.2)] pointer-events-none z-10"
          style={{
            left: tooltipPos.x,
            top: tooltipPos.y,
            transform: 'translate(-50%, calc(-100% - 8px))',
          }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: bgClassToCssVar(hoveredData.cat.colorClass),
              }}
            />
            <Text
              as="span"
              size="xs"
              weight="bold"
              color="text-white"
              className="whitespace-nowrap"
            >
              {hoveredData.cat.label}: {Math.round(hoveredData.percentage)}%
            </Text>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main component ──────────────────────────────────────────

/**
 * TimeChart component - displays time data as a stacked bar chart (hours per period)
 * and a pie chart (hours by category) side by side.
 *
 * Data can be passed directly from the API response without transformation:
 *
 * @example
 * ```tsx
 * // Student profile - pass API data directly
 * <TimeChart
 *   data={{
 *     categories: STUDENT_CATEGORIES,
 *     hoursByPeriod: apiResponse.data.hoursByPeriod,
 *     hoursByItem: apiResponse.data.hoursByItem,
 *   }}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Teacher/Manager profile
 * <TimeChart
 *   data={{
 *     categories: DEFAULT_CATEGORIES,
 *     hoursByPeriod: apiResponse.data.hoursByPeriod,
 *     hoursByItem: apiResponse.data.hoursByItem,
 *   }}
 * />
 * ```
 */
export const TimeChart = ({
  data,
  barChartTitle = 'Dados de horas por semana',
  pieChartTitle = 'Dados de horas por item',
  chartHeight = 180,
  pieSize = 200,
  unitSuffix = 'h',
  onPieSliceClick,
  className,
  ...props
}: TimeChartProps) => {
  const { categories, hoursByPeriod, hoursByItem } = data;

  // Calculate max stacked value across all periods for Y-axis scale
  const periodTotals = hoursByPeriod.map((day) =>
    categories.reduce((sum, cat) => sum + getDayValue(day, cat.key), 0)
  );
  const maxPeriodTotal = Math.max(...periodTotals, 0);
  const yAxisTicks = calculateHourTicks(maxPeriodTotal);
  const adjustedMax = yAxisTicks[0];

  // Use pre-calculated percentages from API hoursByItem or compute from period totals
  const categoryTotals: Record<string, number> = {};
  if (hoursByItem) {
    for (const cat of categories) {
      categoryTotals[cat.key] = hoursByItem[cat.key] ?? 0;
    }
  } else {
    for (const cat of categories) {
      categoryTotals[cat.key] = hoursByPeriod.reduce(
        (sum, day) => sum + getDayValue(day, cat.key),
        0
      );
    }
  }

  const barTableId = useId();
  const pieTableId = useId();
  const grandTotal = categories.reduce(
    (sum, cat) => sum + categoryTotals[cat.key],
    0
  );
  /**
   * Formats a bar value with the unit suffix (e.g. "1,5h").
   *
   * @param value - Raw value
   * @returns The formatted value
   */
  const formatValue = (value: number) =>
    `${value.toLocaleString('pt-BR')}${unitSuffix}`;

  return (
    // By the room the block has, not by the window: the AI assistant docked
    // beside the page narrows it, and the cards then stack (AE-3418).
    <div className={cn('@container w-full', className)} {...props}>
      <div className="grid grid-cols-1 @5xl:grid-cols-2 gap-4">
        {/* Stacked Bar Chart */}
        <ChartCard
          title={barChartTitle}
          categories={categories}
          contentGapClassName="gap-8"
        >
          {/* Barras empilhadas são divs sem semântica: a área do gráfico vira
            uma imagem nomeada pelo título e descrita pela tabela sr-only. */}
          <div
            role="img"
            aria-label={barChartTitle}
            aria-describedby={barTableId}
            className="@container flex flex-row w-full min-w-0"
          >
            <YAxis
              ticks={yAxisTicks}
              chartHeight={chartHeight}
              unitSuffix={unitSuffix}
            />
            <div className="w-2 shrink-0 sm:w-4" />
            <div className="flex-1 min-w-0 relative">
              <GridLines ticks={yAxisTicks} chartHeight={chartHeight} />
              <div className="flex flex-row flex-1 gap-1 sm:gap-2 relative z-10">
                {hoursByPeriod.map((day, index) => (
                  // Equal-width column wrapper: keeps every bucket the same width
                  // even when a bar has no data (its Tooltip is disabled and would
                  // otherwise drop the flex-1 class, collapsing the column).
                  // `min-w-0` lets the columns shrink so 12 monthly buckets fit a
                  // phone screen instead of overflowing the card.
                  <div
                    key={`${day.label}-${index}`}
                    className="flex-1 flex min-w-0"
                  >
                    <StackedBar
                      day={day}
                      categories={categories}
                      maxValue={adjustedMax}
                      chartHeight={chartHeight}
                      unitSuffix={unitSuffix}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <ChartDataTable
            id={barTableId}
            caption={`Dados do gráfico: ${barChartTitle}`}
            columns={['Período', ...categories.map((cat) => cat.label)]}
            rows={hoursByPeriod.map((day) => [
              day.label,
              ...categories.map((cat) =>
                formatValue(getDayValue(day, cat.key))
              ),
            ])}
          />
        </ChartCard>

        {/* Pie Chart */}
        <ChartCard title={pieChartTitle} categories={categories}>
          {/* O SVG da pizza é aria-hidden: o leitor de tela recebe o nome do
            gráfico aqui e os percentuais pela tabela sr-only. */}
          {/* Clicável, as fatias viram botões: dentro de role="img" eles
            sumiriam para o leitor de tela, então o grupo leva o nome. */}
          <div
            role={onPieSliceClick ? 'group' : 'img'}
            aria-label={pieChartTitle}
            aria-describedby={pieTableId}
            className="flex items-center justify-center py-4"
          >
            <PieChart
              categories={categories}
              totals={categoryTotals}
              size={pieSize}
              onSliceClick={onPieSliceClick}
            />
          </div>
          <ChartDataTable
            id={pieTableId}
            caption={`Dados do gráfico: ${pieChartTitle}`}
            columns={['Categoria', 'Percentual']}
            rows={categories.map((cat) => [
              cat.label,
              `${grandTotal === 0 ? 0 : Math.round((categoryTotals[cat.key] / grandTotal) * 100)}%`,
            ])}
          />
        </ChartCard>
      </div>
    </div>
  );
};

export {
  TimeChartItemModal,
  type TimeChartItemModalProps,
  type TimeChartItemBreakdownRow,
} from './TimeChartItemModal';

export default TimeChart;
