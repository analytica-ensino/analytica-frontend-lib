import { type HTMLAttributes, type ReactNode } from 'react';
import { TrophyIcon } from '@phosphor-icons/react/dist/csr/Trophy';
import { WarningIcon } from '@phosphor-icons/react/dist/csr/Warning';
import Text from '../Text/Text';
import { cn } from '../../utils/utils';

/**
 * Shared ranking variant type
 */
export type RankingVariant = 'highlight' | 'attention';

/**
 * Card background colors by position (1 = most intense, 3+ = lightest)
 */
export const CARD_BACKGROUND_CLASSES = {
  highlight: {
    1: 'bg-success-200',
    2: 'bg-success-100',
    3: 'bg-success-background',
  },
  attention: {
    1: 'bg-error-200',
    2: 'bg-error-100',
    3: 'bg-error-background',
  },
} as const;

/**
 * Position badge background colors
 */
export const BADGE_BACKGROUND_CLASSES = {
  highlight: 'bg-indicator-positive',
  attention: 'bg-indicator-negative',
} as const;

/**
 * Percentage badge background colors
 */
export const PERCENTAGE_BADGE_CLASSES = {
  highlight: 'bg-success-700',
  attention: 'bg-indicator-negative',
} as const;

/** Header icon badge uses the same palette as position badges */
export const HEADER_BADGE_CLASSES = BADGE_BACKGROUND_CLASSES;

/**
 * Get background class based on position (1, 2, or 3+)
 */
export const getPositionBackgroundClass = (
  variant: RankingVariant,
  position: number
): string => {
  const positionKey = Math.max(1, Math.min(position, 3)) as 1 | 2 | 3;
  return CARD_BACKGROUND_CLASSES[variant][positionKey];
};

/**
 * Generic ranking card wrapper — renders a header (title + icon badge)
 * followed by a list of items using the provided render function.
 */
export interface BaseRankingCardProps<
  T,
> extends HTMLAttributes<HTMLDivElement> {
  title: string;
  variant: RankingVariant;
  items: T[];
  renderItem: (item: T, variant: RankingVariant, index: number) => ReactNode;
  /** Override the default header icon (Trophy/Warning) */
  headerIcon?: ReactNode;
  /** Shown in place of the list when there is no item. */
  emptyText?: ReactNode;
  /** Under the list — a "download the whole ranking" button, say. */
  footer?: ReactNode;
  /**
   * Beside the icon badge — "Criar plano", say (AE-3367). Left out (or null),
   * the header is as it always was.
   */
  headerAction?: ReactNode;
}

export function BaseRankingCard<T>({
  title,
  variant,
  items,
  renderItem,
  headerIcon,
  emptyText,
  footer,
  headerAction,
  className,
  ...props
}: Readonly<BaseRankingCardProps<T>>) {
  const DefaultIcon = variant === 'highlight' ? TrophyIcon : WarningIcon;
  const badge = (
    <span
      className={cn(
        'w-6 h-6 rounded-full flex items-center justify-center',
        HEADER_BADGE_CLASSES[variant]
      )}
    >
      {headerIcon ?? (
        <DefaultIcon
          size={14}
          weight="fill"
          className={variant === 'highlight' ? 'text-text-950' : 'text-text'}
        />
      )}
    </span>
  );

  return (
    <div
      className={cn(
        'flex flex-col flex-1 min-h-[254px] p-5 gap-4 bg-background border border-border-50 rounded-xl',
        className
      )}
      {...props}
    >
      {/* Header. With an action, the badge stays beside the title and the
          action sits between them; a title too long for the line wraps, and
          the header grows with it. Without one, it is as it always was. */}
      {headerAction ? (
        <div className="flex flex-row justify-between items-center min-h-6 gap-4">
          <Text
            as="h3"
            size="lg"
            weight="bold"
            className="min-w-0 text-text-950 tracking-[0.2px]"
          >
            {title}
          </Text>
          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
            {badge}
          </div>
        </div>
      ) : (
        <div className="flex flex-row justify-between items-center h-6 gap-4">
          <Text
            as="h3"
            size="lg"
            weight="bold"
            className="text-text-950 tracking-[0.2px]"
          >
            {title}
          </Text>
          {badge}
        </div>
      )}

      {/* Items list */}
      {items.length === 0 && emptyText ? (
        <Text size="sm" className="text-text-500 text-center py-4">
          {emptyText}
        </Text>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item, index) => renderItem(item, variant, index))}
        </div>
      )}

      {footer}
    </div>
  );
}

/**
 * Two-card side-by-side responsive layout for ranking components
 */
export interface RankingLayoutProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function RankingLayout({
  children,
  className,
  ...props
}: Readonly<RankingLayoutProps>) {
  return (
    // By the room the block has, not by the window: the AI assistant docked
    // beside the page narrows it, and the cards then stack (AE-3418).
    <div className="@container w-full">
      <div
        className={cn(
          'grid grid-cols-1 @5xl:grid-cols-2 print:grid-cols-2 w-full gap-4',
          className
        )}
        {...props}
      >
        {children}
      </div>
    </div>
  );
}
