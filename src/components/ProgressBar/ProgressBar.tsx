import { ReactNode } from 'react';
import Text from '../Text/Text';
import { cn } from '../../utils/utils';

/**
 * Progress bar size variants
 */
type ProgressBarSize = 'small' | 'medium';

/**
 * Progress bar color variants
 */
type ProgressBarVariant = 'blue' | 'green' | 'orange' | 'red';

/**
 * Progress bar layout variants
 */
type ProgressBarLayout = 'default' | 'stacked' | 'compact';

/**
 * Size configurations using Tailwind classes
 */
const SIZE_CLASSES = {
  small: {
    container: 'h-1', // 4px height (h-1 = 4px in Tailwind)
    bar: 'h-1', // 4px height for the fill bar
    spacing: 'gap-2', // 8px gap between label and progress bar
    layout: 'flex-col', // vertical layout for small
    borderRadius: 'rounded-full', // 9999px border radius
  },
  medium: {
    container: 'h-2', // 8px height (h-2 = 8px in Tailwind)
    bar: 'h-2', // 8px height for the fill bar
    spacing: 'gap-2', // 8px gap between progress bar and label
    layout: 'flex-row items-center', // horizontal layout for medium
    borderRadius: 'rounded-lg', // 8px border radius
  },
} as const;

/**
 * Color configurations using design system colors
 */
const VARIANT_CLASSES = {
  blue: {
    background: 'bg-background-300', // Background track color (#D5D4D4)
    fill: 'bg-primary-700', // Blue for activity progress (#2271C4)
  },
  green: {
    background: 'bg-background-300', // Background track color (#D5D4D4)
    fill: 'bg-success-200', // Green for performance (#84D3A2)
  },
  orange: {
    background: 'bg-background-300',
    fill: 'bg-warning-500', // Usage halfway through its limit
  },
  red: {
    background: 'bg-background-300',
    fill: 'bg-error-500', // Usage at its limit
  },
} as const;

/**
 * Type for size classes
 */
type SizeClassType = (typeof SIZE_CLASSES)[keyof typeof SIZE_CLASSES];

/**
 * Type for variant classes
 */
type VariantClassType = (typeof VARIANT_CLASSES)[keyof typeof VARIANT_CLASSES];

/**
 * Common props shared across all layout components
 */
interface BaseLayoutProps {
  className: string;
  label: ReactNode;
  accessibleLabel?: string;
  showPercentage: boolean;
  showHitCount: boolean;
  labelClassName: string;
  percentageClassName: string;
  clampedValue: number;
  max: number;
  percentage: number;
  variantClasses: VariantClassType;
  decorative: boolean;
}

/**
 * Dimensions configuration for layouts
 */
interface LayoutDimensions {
  width: string;
  height: string;
}

/**
 * Props for StackedLayout component
 */
interface StackedLayoutProps extends BaseLayoutProps {
  dimensions: LayoutDimensions;
}

/**
 * Props for CompactLayout component
 */
interface CompactLayoutProps extends BaseLayoutProps {
  dimensions: LayoutDimensions;
}

/**
 * Props for DefaultLayout component
 */
interface DefaultLayoutProps {
  className: string;
  size: ProgressBarSize;
  sizeClasses: SizeClassType;
  variantClasses: VariantClassType;
  label: ReactNode;
  accessibleLabel?: string;
  showPercentage: boolean;
  labelClassName: string;
  percentageClassName: string;
  clampedValue: number;
  max: number;
  percentage: number;
  decorative: boolean;
}

/**
 * ProgressBar component props interface
 */
export type ProgressBarProps = {
  /** Progress value between 0 and 100 */
  value: number;
  /** Maximum value (defaults to 100) */
  max?: number;
  /** Size variant of the progress bar */
  size?: ProgressBarSize;
  /** Color variant of the progress bar */
  variant?: ProgressBarVariant;
  /** Layout variant of the progress bar */
  layout?: ProgressBarLayout;
  /** Optional label to display */
  label?: ReactNode;
  /**
   * Nome acessível da barra. Por padrão ele é montado a partir do `label`
   * visível mais o percentual (`"Fáceis: 45%"`), ou `"Progresso: 45%"` sem
   * label. Passe este quando o label visível JÁ contém o percentual — senão o
   * leitor de tela anuncia o número duas vezes.
   */
  accessibleLabel?: string;
  /**
   * Marks the bar as purely decorative, hiding the `<progress>` from assistive
   * technologies (`aria-hidden="true"`). Use it when the same value is already
   * rendered as text right next to the bar (e.g. a table cell showing "45%"),
   * so screen readers don't announce it twice. Do not use it when the bar is
   * the only source of the information.
   * @default false
   */
  decorative?: boolean;
  /** Show percentage text */
  showPercentage?: boolean;
  /**
   * Show hit count (e.g., "28 de 30") instead of percentage
   *
   * PRIORITY: When both showHitCount and showPercentage are true,
   * showHitCount takes precedence (stacked and compact layouts only).
   * Default layout does not support showHitCount.
   */
  showHitCount?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Label CSS classes */
  labelClassName?: string;
  /** Percentage text CSS classes */
  percentageClassName?: string;
  /** Custom width for stacked layout (defaults to w-[380px]) */
  stackedWidth?: string;
  /** Custom height for stacked layout (defaults to h-[35px]) */
  stackedHeight?: string;
  /** Custom width for compact layout (defaults to w-[131px]) */
  compactWidth?: string;
  /** Custom height for compact layout (defaults to h-[24px]) */
  compactHeight?: string;
};

/**
 * Helper function to calculate safe progress values
 */
const calculateProgressValues = (value: number, max: number) => {
  const safeValue = isNaN(value) ? 0 : value;
  const clampedValue = Math.max(0, Math.min(safeValue, max));
  const percentage = max === 0 ? 0 : (clampedValue / max) * 100;

  return { clampedValue, percentage };
};

/**
 * Helper function to determine if header content should be shown
 */
const shouldShowHeader = (
  label: ReactNode,
  showPercentage: boolean,
  showHitCount: boolean
): boolean => {
  return !!(label || showPercentage || showHitCount);
};

/**
 * Centralized function to determine display priority and content
 *
 * PRIORITY ORDER (consistent across all layouts):
 * 1. showHitCount (highest priority) - displays "X de Y" format
 * 2. showPercentage - displays "X%" format
 * 3. label (lowest priority) - displays custom label
 *
 * @param showHitCount - Whether to show hit count format
 * @param showPercentage - Whether to show percentage format
 * @param label - Custom label to display
 * @param clampedValue - Current progress value
 * @param max - Maximum progress value
 * @param percentage - Calculated percentage value
 * @returns Object with content type and formatted content
 */
const getDisplayPriority = (
  showHitCount: boolean,
  showPercentage: boolean,
  label: ReactNode,
  clampedValue: number,
  max: number,
  percentage: number
) => {
  if (showHitCount) {
    return {
      type: 'hitCount' as const,
      content: `${Math.round(clampedValue)} de ${max}`,
      hasMetrics: true,
    };
  }

  if (showPercentage) {
    return {
      type: 'percentage' as const,
      content: `${Math.round(percentage)}%`,
      hasMetrics: true,
    };
  }

  return {
    type: 'label' as const,
    content: label,
    hasMetrics: false,
  };
};

/**
 * Parameters for compact layout configuration
 */
interface CompactLayoutConfigParams {
  showPercentage: boolean;
  showHitCount: boolean;
  percentage: number;
  clampedValue: number;
  max: number;
  label: ReactNode;
  percentageClassName: string;
  labelClassName: string;
}

/**
 * Helper function to get compact layout configuration
 *
 * PRIORITY ORDER (consistent across all layouts):
 * 1. showHitCount (highest priority) - displays "X de Y" format
 * 2. showPercentage - displays "X%" format
 * 3. label (lowest priority) - displays custom label
 *
 * When both showHitCount and showPercentage are true, showHitCount takes precedence.
 */
const getCompactLayoutConfig = ({
  showPercentage,
  showHitCount,
  percentage,
  clampedValue,
  max,
  label,
  percentageClassName,
  labelClassName,
}: CompactLayoutConfigParams) => {
  // Use centralized priority logic for consistency
  const displayPriority = getDisplayPriority(
    showHitCount,
    showPercentage,
    label,
    clampedValue,
    max,
    percentage
  );

  return {
    color: displayPriority.hasMetrics ? 'text-primary-600' : 'text-primary-700',
    className: displayPriority.hasMetrics
      ? percentageClassName
      : labelClassName,
    content: displayPriority.content,
  };
};

/**
 * Helper function to get default layout display configuration
 *
 * PRIORITY ORDER for default layout (showHitCount is not supported):
 * 1. showPercentage (when enabled, takes precedence over label)
 * 2. label (shown only when showPercentage is false)
 *
 * Note: Default layout does not support showHitCount feature.
 */
const getDefaultLayoutDisplayConfig = (
  size: ProgressBarSize,
  label: ReactNode,
  showPercentage: boolean
) => ({
  showHeader: size === 'small' && !!(label || showPercentage),
  showPercentage: size === 'medium' && showPercentage,
  showLabel: size === 'medium' && !!label && !showPercentage, // Only show label when percentage is not shown
});

/**
 * Helper function to render hit count or percentage display for stacked layout
 *
 * PRIORITY ORDER (consistent across all layouts):
 * 1. showHitCount (highest priority) - displays "X de Y" format
 * 2. showPercentage - displays "X%" format
 *
 * When both showHitCount and showPercentage are true, showHitCount takes precedence.
 */
const renderStackedHitCountDisplay = (
  showHitCount: boolean,
  showPercentage: boolean,
  clampedValue: number,
  max: number,
  percentage: number,
  percentageClassName: string
): ReactNode => {
  if (!showHitCount && !showPercentage) return null;

  // Use centralized priority logic for consistency
  const displayPriority = getDisplayPriority(
    showHitCount,
    showPercentage,
    null, // label is not relevant for stacked layout metrics display
    clampedValue,
    max,
    percentage
  );

  return (
    <div
      className={cn(
        'text-xs font-medium leading-[14px] text-right',
        percentageClassName
      )}
    >
      {displayPriority.type === 'hitCount' ? (
        <>
          <span className="text-success-200">{Math.round(clampedValue)}</span>
          <span className="text-text-600"> de {max}</span>
        </>
      ) : (
        <Text size="xs" weight="medium" className="text-success-200">
          {Math.round(percentage)}%
        </Text>
      )}
    </div>
  );
};

/**
 * Nome acessível da barra.
 *
 * Em português, como todo o resto da interface: o leitor de tela lia
 * "Progress: 0% of 100" na lista de aulas. O "of 100" também saiu — o percentual
 * já é relativo ao máximo, e o `max` do `<progress>` segue exposto pra quem
 * quiser o valor cru.
 *
 * `accessibleLabel` só vence quando tem conteúdo: com `??` um `''` (ou só
 * espaços) virava o nome da barra, deixando-a sem nome nenhum em vez de cair no
 * padrão. O valor passado é usado como veio, sem trim.
 *
 * Com `showHitCount` o nome padrão segue o que está na tela ("Fáceis: 2 de 5")
 * em vez do percentual: o cabeçalho visual do layout empilhado fica oculto do
 * leitor de tela, então o `<progress>` precisa carregar a mesma contagem.
 *
 * @param accessibleLabel - Nome pronto, vindo do consumidor
 * @param label - Texto visível da barra, usado como prefixo quando é string
 * @param percentage - Percentual já calculado
 * @param hitCount - Valor e máximo quando a barra exibe a contagem "X de Y"
 * @returns O nome a anunciar
 */
const resolveAccessibleLabel = (
  accessibleLabel: string | undefined,
  label: ReactNode,
  percentage: number,
  hitCount?: { value: number; max: number }
): string => {
  if (accessibleLabel?.trim()) {
    return accessibleLabel;
  }

  const prefix =
    typeof label === 'string' && label.trim() ? label.trim() : 'Progresso';

  if (hitCount) {
    return `${prefix}: ${Math.round(hitCount.value)} de ${hitCount.max}`;
  }

  return `${prefix}: ${Math.round(percentage)}%`;
};

/**
 * Base progress bar component with common rendering logic
 */
const ProgressBarBase = ({
  clampedValue,
  max,
  percentage,
  label,
  accessibleLabel,
  variantClasses,
  containerClassName,
  fillClassName,
  showHitCount,
  decorative,
}: {
  clampedValue: number;
  max: number;
  percentage: number;
  label: ReactNode;
  accessibleLabel?: string;
  variantClasses: VariantClassType;
  containerClassName: string;
  fillClassName: string;
  showHitCount: boolean;
  decorative: boolean;
}) => (
  <div
    className={cn(
      containerClassName,
      variantClasses.background,
      'overflow-hidden relative'
    )}
  >
    <progress
      value={clampedValue}
      max={max}
      aria-label={resolveAccessibleLabel(
        accessibleLabel,
        label,
        percentage,
        showHitCount ? { value: clampedValue, max } : undefined
      )}
      // Barra decorativa: o valor já está escrito ao lado, então ela sai da
      // árvore de acessibilidade para não ser anunciada duas vezes.
      aria-hidden={decorative ? true : undefined}
      className="absolute inset-0 w-full h-full opacity-0"
    />
    <div
      className={cn(
        fillClassName,
        variantClasses.fill,
        'transition-all duration-300 ease-out'
      )}
      style={{ width: `${percentage}%` }}
    />
  </div>
);

/**
 * Stacked layout component
 */
const StackedLayout = ({
  className,
  label,
  accessibleLabel,
  showPercentage,
  showHitCount,
  labelClassName,
  percentageClassName,
  clampedValue,
  max,
  percentage,
  variantClasses,
  dimensions,
  decorative,
}: StackedLayoutProps) => (
  <div
    className={cn(
      'flex flex-col items-start gap-2',
      dimensions.width,
      dimensions.height,
      className
    )}
  >
    {/* Cabeçalho só visual: o <progress> é a única fonte da leitura (o nome
        dele já traz label + valor), evitando que o leitor repita tudo. */}
    {shouldShowHeader(label, showPercentage, showHitCount) && (
      <div
        className="flex flex-row justify-between items-center w-full h-[19px]"
        aria-hidden="true"
      >
        {label && (
          <Text
            as="div"
            size="md"
            weight="medium"
            className={cn('text-text-600 leading-[19px]', labelClassName)}
          >
            {label}
          </Text>
        )}

        {renderStackedHitCountDisplay(
          showHitCount,
          showPercentage,
          clampedValue,
          max,
          percentage,
          percentageClassName
        )}
      </div>
    )}

    <ProgressBarBase
      clampedValue={clampedValue}
      max={max}
      percentage={percentage}
      label={label}
      accessibleLabel={accessibleLabel}
      variantClasses={variantClasses}
      containerClassName="w-full h-2 rounded-lg"
      fillClassName="h-2 rounded-lg shadow-hard-shadow-3"
      showHitCount={showHitCount}
      decorative={decorative}
    />
  </div>
);

/**
 * Compact layout component
 */
const CompactLayout = ({
  className,
  label,
  accessibleLabel,
  showPercentage,
  showHitCount,
  labelClassName,
  percentageClassName,
  clampedValue,
  max,
  percentage,
  variantClasses,
  dimensions,
  decorative,
}: CompactLayoutProps) => {
  const {
    color,
    className: compactClassName,
    content,
  } = getCompactLayoutConfig({
    showPercentage,
    showHitCount,
    percentage,
    clampedValue,
    max,
    label,
    percentageClassName,
    labelClassName,
  });

  return (
    <div
      className={cn(
        'flex flex-col items-start gap-1',
        dimensions.width,
        dimensions.height,
        className
      )}
    >
      {shouldShowHeader(label, showPercentage, showHitCount) && (
        <Text
          as="div"
          size="sm"
          weight="medium"
          color={color}
          className={cn('leading-4 w-full', compactClassName)}
        >
          {content}
        </Text>
      )}

      <ProgressBarBase
        clampedValue={clampedValue}
        max={max}
        percentage={percentage}
        label={label}
        accessibleLabel={accessibleLabel}
        variantClasses={variantClasses}
        containerClassName="w-full h-1 rounded-full"
        fillClassName="h-1 rounded-full"
        showHitCount={showHitCount}
        decorative={decorative}
      />
    </div>
  );
};

/**
 * Default layout component
 */
const DefaultLayout = ({
  className,
  size,
  sizeClasses,
  variantClasses,
  label,
  accessibleLabel,
  showPercentage,
  labelClassName,
  percentageClassName,
  clampedValue,
  max,
  percentage,
  decorative,
}: DefaultLayoutProps) => {
  const gapClass = size === 'medium' ? 'gap-2' : sizeClasses.spacing;
  const progressBarClass = size === 'medium' ? 'flex-grow' : 'w-full';
  const displayConfig = getDefaultLayoutDisplayConfig(
    size,
    label,
    showPercentage
  );

  return (
    <div className={cn('flex', sizeClasses.layout, gapClass, className)}>
      {displayConfig.showHeader && (
        <div className="flex flex-row items-center justify-between w-full">
          {label && (
            <Text
              as="div"
              size="xs"
              weight="medium"
              className={cn(
                'text-text-950 leading-none tracking-normal text-center',
                labelClassName
              )}
            >
              {label}
            </Text>
          )}

          {showPercentage && (
            <Text
              size="xs"
              weight="medium"
              className={cn(
                'text-text-950 leading-none tracking-normal text-center',
                percentageClassName
              )}
            >
              {Math.round(percentage)}%
            </Text>
          )}
        </div>
      )}

      <ProgressBarBase
        clampedValue={clampedValue}
        max={max}
        percentage={percentage}
        label={label}
        accessibleLabel={accessibleLabel}
        variantClasses={variantClasses}
        containerClassName={cn(
          progressBarClass,
          sizeClasses.container,
          sizeClasses.borderRadius
        )}
        fillClassName={cn(
          sizeClasses.bar,
          sizeClasses.borderRadius,
          'shadow-hard-shadow-3'
        )}
        showHitCount={false}
        decorative={decorative}
      />

      {displayConfig.showPercentage && (
        <Text
          size="xs"
          weight="medium"
          className={cn(
            'text-text-950 leading-none tracking-normal text-center flex-none',
            percentageClassName
          )}
        >
          {Math.round(percentage)}%
        </Text>
      )}

      {displayConfig.showLabel && (
        <Text
          as="div"
          size="xs"
          weight="medium"
          className={cn(
            'text-text-950 leading-none tracking-normal text-center flex-none',
            labelClassName
          )}
        >
          {label}
        </Text>
      )}
    </div>
  );
};

/**
 * ProgressBar component for Analytica Ensino platforms
 *
 * A progress bar component with size and color variants designed for tracking
 * activity progress (blue) and performance metrics (green).
 * Uses the Analytica Ensino Design System colors from styles.css with automatic
 * light/dark mode support. Includes Text component integration for consistent typography.
 *
 * CONTENT DISPLAY PRIORITY (Consistent across all layouts):
 * 1. showHitCount (highest) - "X de Y" format (stacked/compact only)
 * 2. showPercentage - "X%" format
 * 3. label (lowest) - Custom label text
 *
 * When multiple display options are enabled, higher priority options take precedence.
 *
 * @example
 * ```tsx
 * // Basic progress bar
 * <ProgressBar value={65} />
 *
 * // Activity progress (blue)
 * <ProgressBar variant="blue" value={45} label="Progress" showPercentage />
 *
 * // Performance metrics (green)
 * <ProgressBar variant="green" size="medium" value={85} label="Performance" />
 *
 * // Small size with custom max value
 * <ProgressBar size="small" value={3} max={5} showPercentage />
 *
 * // Stacked layout with fixed width and hit count
 * <ProgressBar layout="stacked" variant="green" value={28} max={30} label="Fáceis" showHitCount />
 *
 * // Compact layout for small cards
 * <ProgressBar layout="compact" variant="blue" value={70} label="Questão 08" />
 * ```
 */
const ProgressBar = ({
  value,
  max = 100,
  size = 'medium',
  variant = 'blue',
  layout = 'default',
  label,
  accessibleLabel,
  decorative = false,
  showPercentage = false,
  showHitCount = false,
  className = '',
  labelClassName = '',
  percentageClassName = '',
  stackedWidth,
  stackedHeight,
  compactWidth,
  compactHeight,
}: ProgressBarProps) => {
  const { clampedValue, percentage } = calculateProgressValues(value, max);
  const sizeClasses = SIZE_CLASSES[size];
  const variantClasses = VARIANT_CLASSES[variant];

  if (layout === 'stacked') {
    return (
      <StackedLayout
        className={className}
        label={label}
        accessibleLabel={accessibleLabel}
        showPercentage={showPercentage}
        showHitCount={showHitCount}
        labelClassName={labelClassName}
        percentageClassName={percentageClassName}
        clampedValue={clampedValue}
        max={max}
        percentage={percentage}
        variantClasses={variantClasses}
        decorative={decorative}
        dimensions={{
          width: stackedWidth ?? 'w-[380px]',
          height: stackedHeight ?? 'h-[35px]',
        }}
      />
    );
  }

  if (layout === 'compact') {
    return (
      <CompactLayout
        className={className}
        label={label}
        accessibleLabel={accessibleLabel}
        showPercentage={showPercentage}
        showHitCount={showHitCount}
        labelClassName={labelClassName}
        percentageClassName={percentageClassName}
        clampedValue={clampedValue}
        max={max}
        percentage={percentage}
        variantClasses={variantClasses}
        decorative={decorative}
        dimensions={{
          width: compactWidth ?? 'w-[131px]',
          height: compactHeight ?? 'h-[24px]',
        }}
      />
    );
  }

  return (
    <DefaultLayout
      className={className}
      size={size}
      sizeClasses={sizeClasses}
      variantClasses={variantClasses}
      label={label}
      accessibleLabel={accessibleLabel}
      showPercentage={showPercentage}
      labelClassName={labelClassName}
      percentageClassName={percentageClassName}
      clampedValue={clampedValue}
      max={max}
      percentage={percentage}
      decorative={decorative}
    />
  );
};

export default ProgressBar;
