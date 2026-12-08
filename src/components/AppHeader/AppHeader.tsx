import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { UserIcon as UserPhosphorIcon } from '@phosphor-icons/react/dist/csr/User';

import { BrandingLogo } from '../BrandingLogo/BrandingLogo';
import CalendarCard from '../CalendarCard/CalendarCard';
import IconButton from '../IconButton/IconButton';
import DropdownMenu, {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  ProfileMenuFooter,
  ProfileMenuHeader,
  ProfileMenuInfo,
  ProfileMenuSection,
  ProfileToggleTheme,
} from '../DropdownMenu/DropdownMenu';
import NotificationCard, {
  type NotificationGroup,
} from '../NotificationCard/NotificationCard';
import { PageContainer } from '../PageContainer/PageContainer';
import Text from '../Text/Text';
import { Tooltip } from '../Tooltip/Tooltip';
import { UserIcon } from '../UserIcon/UserIcon';
import { useIsTruncated } from '../../hooks/useIsTruncated';
import { useMobile } from '../../hooks/useMobile';
import { syncDropdownState } from '../../utils/dropdown';
import {
  NotificationEntityType,
  NotificationEntityStatus,
} from '../../types/notifications';

/**
 * Subset of session info consumed by the application header.
 * Each property is optional so the consumer can pass whatever it has.
 */
export interface AppHeaderSessionInfo {
  userName?: string;
  email?: string;
  urlProfilePicture?: string;
  schoolName?: string;
  className?: string;
  schoolYearName?: string;
}

/**
 * Minimal user shape needed to fill the profile dropdown header.
 */
export interface AppHeaderUser {
  name?: string;
  email?: string;
}

/**
 * Tutorial action rendered as a pill button in the header (left of the
 * notifications bell). The consumer owns the click behavior (usually opening
 * the configured tutorial URL in a new tab).
 */
export interface AppHeaderTutorial {
  /** Show the tutorial button. */
  visible?: boolean;
  /** Button label. Defaults to "Tutoriais". */
  label?: string;
  /** Fired when the tutorial button is clicked. */
  onClick: () => void;
}

/**
 * A way back to the screen the person came from, shown in place of the logo:
 * e.g. the action plan whose origin report they opened (AE-3386). The
 * consumer decides when it shows and where it goes.
 */
export interface AppHeaderBackButton {
  /** What the button goes back to, e.g. the plan's title. Cut to 15 characters. */
  label: string;
  onClick: () => void;
}

/** The most characters the back button shows, as in the Figma. */
export const APP_HEADER_BACK_LABEL_MAX = 15;

/**
 * The back button's text: cut to {@link APP_HEADER_BACK_LABEL_MAX}
 * characters, with an ellipsis when cut.
 *
 * @param label - The full label
 * @returns e.g. "Reforço de fraç…"
 */
export const backButtonText = (label: string): string => {
  const trimmed = label.trim();
  return trimmed.length > APP_HEADER_BACK_LABEL_MAX
    ? `${trimmed.slice(0, APP_HEADER_BACK_LABEL_MAX).trimEnd()}…`
    : trimmed;
};

/**
 * Notifications data + callbacks the AppHeader forwards to NotificationCard.
 * Built by the consumer (usually via `createNotificationsHook(api)`).
 */
export interface AppHeaderNotifications {
  unreadCount: number;
  loading: boolean;
  error: string | null;
  groupedNotifications: NotificationGroup[];
  refreshNotifications: () => void;
  markAsRead: (id: string) => void;
  deleteNotification: (id: string) => void;
  fetchNotifications: () => void;
  fetchUnreadCount?: () => void;
  /**
   * Optional bulk action. When provided, the "Marcar todas como lidas" button
   * renders in the notification center; when omitted, it stays hidden, which is
   * the behaviour every consumer had before this prop existed.
   */
  markAllAsRead?: () => void;
  getActionLabel: (entityType?: NotificationEntityType) => string | undefined;
}

export interface AppHeaderProps {
  /** Authenticated user (fallback when sessionInfo doesn't carry name/email). */
  user?: AppHeaderUser;
  /** Session metadata used to render profile name, email, photo and school info. */
  sessionInfo?: AppHeaderSessionInfo;
  /** Notifications wiring (state + callbacks). */
  notifications: AppHeaderNotifications;
  /** Tutorial pill button shown before the notifications bell. */
  tutorial?: AppHeaderTutorial;
  /** Back button shown in place of the logo while given. */
  backButton?: AppHeaderBackButton;
  /** Show the calendar widget in the header. */
  showCalendar?: boolean;
  /** Content rendered inside the calendar (dropdown on tablet/desktop, modal on mobile). */
  calendarContent?: ReactNode;
  /**
   * Optional controlled open state for the calendar.
   * When provided, the consumer is the source of truth; useful for closing
   * the calendar programmatically (e.g. on route change).
   */
  calendarOpen?: boolean;
  /** Fired whenever the calendar open state changes. */
  onCalendarOpenChange?: (open: boolean) => void;
  /** Show school/class/year inside the profile dropdown. */
  showProfileInfo?: boolean;
  /** Optional fallback image for the notifications empty state. */
  emptyNotificationsImage?: string;
  /** Empty-state title for notifications dropdown. */
  emptyNotificationsTitle?: string;
  /** Empty-state description for notifications dropdown. */
  emptyNotificationsDescription?: string;
  /** Callback fired when the user activates logout. */
  onLogout: () => void;
  /** Callback fired when the user activates the "My data" menu item. */
  onNavigateToMyData: () => void;
  /** Callback fired when the user clicks on a notification with entity info. */
  onNavigateByNotification?: (
    entityType?: NotificationEntityType,
    entityId?: string,
    entityStatus?: NotificationEntityStatus | null,
    questionId?: string | null
  ) => void;
  /**
   * Tailwind class overriding the default `max-w-[1000px]` of the header
   * content (forwarded to the internal `PageContainer`'s `innerClassName`).
   * Pass e.g. `max-w-[1350px]` to align the header with a widened page
   * content. When omitted, the default `max-w-[1000px]` is kept, so other
   * consumers are unaffected.
   */
  contentMaxWidth?: string;
}

const DEFAULT_EMPTY_TITLE = 'Nenhuma notificação no momento';
const DEFAULT_EMPTY_DESCRIPTION =
  'Você está em dia com todas as novidades. Volte depois para conferir atualizações!';

/**
 * Application header shared across the analytica frontends.
 *
 * Renders the institution logo (or a back button in its place), optional
 * calendar dropdown (mobile/tablet), notifications center and a profile menu. Width is constrained by
 * `<PageContainer>` so it always aligns with the rest of the page content.
 */
export const AppHeader = ({
  user,
  sessionInfo,
  notifications,
  tutorial,
  backButton,
  showCalendar = false,
  calendarContent,
  calendarOpen,
  onCalendarOpenChange,
  showProfileInfo = false,
  emptyNotificationsImage,
  emptyNotificationsTitle = DEFAULT_EMPTY_TITLE,
  emptyNotificationsDescription = DEFAULT_EMPTY_DESCRIPTION,
  onLogout,
  onNavigateToMyData,
  onNavigateByNotification,
  contentMaxWidth,
}: AppHeaderProps) => {
  const { isMobile, isExtraSmallMobile } = useMobile();
  const [activeStates, setActiveStates] = useState<Record<string, boolean>>({});

  useEffect(() => {
    notifications.fetchUnreadCount?.();
  }, []);

  const toggleActive = (buttonId: string) => {
    setActiveStates((prev) => {
      if (prev[buttonId]) {
        return { ...prev, [buttonId]: false };
      }
      return {
        calendar: false,
        notifications: false,
        profile: false,
        [buttonId]: true,
      };
    });
  };

  // Stable callback so `DropdownMenu`'s `useEffect [open, onOpenChange]`
  // doesn't re-fire on every parent re-render, which would cascade into a
  // Maximum-update-depth loop (same root cause class as PR #435).
  const handleCalendarOpenChange = useCallback(
    (open: boolean) => {
      setActiveStates((prev) => {
        const current = prev.calendar ?? false;
        if (current === open) {
          return prev;
        }
        if (open) {
          return {
            calendar: true,
            notifications: false,
            profile: false,
          };
        }
        return { ...prev, calendar: false };
      });
      onCalendarOpenChange?.(open);
    },
    [onCalendarOpenChange]
  );

  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveStates({});
      }
    };
    document.addEventListener('keydown', handleEscapeKey);
    return () => document.removeEventListener('keydown', handleEscapeKey);
  }, []);

  const handleMyDataClick = () => {
    setActiveStates({});
    onNavigateToMyData();
  };

  const displayName = sessionInfo?.userName ?? user?.name ?? 'Usuário';
  const displayEmail = sessionInfo?.email ?? user?.email ?? '';

  const pickResponsiveClass = (
    extraSmall: string,
    mobile: string,
    desktop: string
  ): string => {
    if (isExtraSmallMobile) return extraSmall;
    if (isMobile) return mobile;
    return desktop;
  };
  // On mobile the menu is anchored to the right of the trigger, so a min-width
  // alone lets it overflow the left edge of narrow viewports. Cap it to the
  // viewport minus a 16px gutter on each side.
  const profileDropdownWidth = isMobile
    ? 'w-[calc(100vw-2rem)] max-w-[320px]'
    : 'min-w-[320px]';
  const sectionGap = pickResponsiveClass('gap-1', 'gap-2', 'gap-3');
  const logoHeight = pickResponsiveClass('h-6', 'h-8', 'h-10');
  const tutorialPadding = pickResponsiveClass(
    'px-3 py-1.5 text-xs',
    'px-3.5 py-2 text-sm',
    'px-4 py-2 text-sm'
  );

  // The back button's label is cut two ways: at 15 characters, and by the
  // header's width on a narrow screen, where even a shorter one may not fit.
  const backLabel = backButton?.label.trim() ?? '';
  const backText = backButtonText(backLabel);
  const { ref: backTextRef, isTruncated: backTextCut } =
    useIsTruncated(backText);
  const backLabelCut = backText !== backLabel || backTextCut;

  return (
    <header
      data-component="AppHeader"
      className="bg-primary-800 w-full h-[70px] shrink-0 flex justify-center items-center"
    >
      <PageContainer
        className="pb-0 justify-center"
        innerClassName={contentMaxWidth}
      >
        <div className="w-full flex flex-row justify-between items-center gap-3">
          {/* `min-w-0 shrink` lets the logo compress instead of overflowing:
              an <img> resolves `min-width:auto` to its intrinsic width, which
              would otherwise block flex-shrink and push the actions off-screen
              on narrow viewports. `object-left` keeps it left-aligned as it
              scales down. The actions never shrink. */}
          {backButton ? (
            // The design-system tooltip (AE-3394) shows the whole label only
            // when the button cuts it. Below the button: it sits at the top.
            <Tooltip
              content={backLabel}
              disabled={!backLabelCut}
              position="bottom"
              usePortal
              className="min-w-0"
            >
              <button
                type="button"
                data-testid="app-header-back"
                onClick={backButton.onClick}
                aria-label={`Voltar para ${backLabel}`}
                // Same colors as the tutorial button: `primary` is the
                // foreground of `primary-800` in every theme.
                className={`flex min-w-0 items-center gap-2 rounded-full border border-primary text-primary font-medium whitespace-nowrap cursor-pointer transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tutorialPadding}`}
              >
                <CaretLeftIcon
                  size={16}
                  aria-hidden="true"
                  className="shrink-0"
                />
                <span ref={backTextRef} className="truncate">
                  {backText}
                </span>
              </button>
            </Tooltip>
          ) : (
            <BrandingLogo
              variant="main"
              alt="Logo"
              className={`${logoHeight} object-contain object-left min-w-0 shrink`}
            />
          )}
          <section
            className={`flex flex-row items-center shrink-0 ${sectionGap}`}
          >
            {tutorial?.visible && (
              <button
                type="button"
                data-testid="app-header-tutorial"
                onClick={tutorial.onClick}
                /* `primary` (não `text`) é o foreground de `primary-800` em
                   todos os temas — os dois formam um par contrastante mesmo
                   onde o dark inverte o header (paraiba/analytica). Usar
                   `text-*` aqui inverteria com o modo enquanto o fundo do
                   header não inverte, apagando o botão no dark. */
                className={`rounded-full border border-primary text-primary font-medium whitespace-nowrap cursor-pointer transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tutorialPadding}`}
              >
                {tutorial.label ?? 'Tutoriais'}
              </button>
            )}

            {showCalendar && (
              <div className="lg:hidden">
                <CalendarCard
                  content={calendarContent}
                  isOpen={calendarOpen ?? activeStates.calendar ?? false}
                  onOpenChange={handleCalendarOpenChange}
                />
              </div>
            )}

            <NotificationCard
              mode="center"
              isActive={activeStates.notifications}
              onToggleActive={() => toggleActive('notifications')}
              onOpenChange={(open: boolean) => {
                syncDropdownState(
                  open,
                  activeStates.notifications,
                  setActiveStates,
                  'notifications'
                );
              }}
              unreadCount={notifications.unreadCount}
              groupedNotifications={notifications.groupedNotifications}
              loading={notifications.loading}
              error={notifications.error}
              onRetry={notifications.refreshNotifications}
              onMarkAsReadById={notifications.markAsRead}
              onMarkAllAsRead={notifications.markAllAsRead}
              onDeleteById={notifications.deleteNotification}
              onNavigateById={(
                entityType,
                entityId,
                entityStatus,
                questionId
              ) => {
                if (entityType && entityId) {
                  // Fecha o painel antes de navegar. Sem isso, quando o destino
                  // é a própria página em que o usuário já está (ex.: ele
                  // termina a atividade, cai no resultado, abre o sino e clica
                  // em "Ver resultado" da notificação dessa mesma atividade),
                  // o navigate para a rota atual não muda nada na tela, o
                  // painel segue aberto e ele clica de novo — rage click
                  // FRONTEND-ALUNO-WEB-F3, 91 ocorrências / 36 usuários em seis
                  // semanas. Fechar o painel é o feedback visível que faltava,
                  // e vale para qualquer destino.
                  //
                  // É um setState em handler de clique, não em render/efeito:
                  // não reabre o loop do PR #435. E o onOpenChange que o
                  // DropdownMenu dispara ao fechar vira no-op no
                  // syncDropdownState, porque isActive já estará false.
                  setActiveStates((prev) => ({
                    ...prev,
                    notifications: false,
                  }));
                  onNavigateByNotification?.(
                    entityType,
                    entityId,
                    entityStatus,
                    questionId
                  );
                }
              }}
              getActionLabel={notifications.getActionLabel}
              onFetchNotifications={notifications.fetchNotifications}
              emptyStateImage={emptyNotificationsImage}
              emptyStateTitle={emptyNotificationsTitle}
              emptyStateDescription={emptyNotificationsDescription}
            />

            <DropdownMenu
              onOpenChange={(open: boolean) => {
                syncDropdownState(
                  open,
                  activeStates.profile,
                  setActiveStates,
                  'profile'
                );
              }}
            >
              <DropdownMenuTrigger
                className="text-primary cursor-pointer"
                asChild
              >
                <IconButton
                  active={activeStates.profile}
                  // O IconButton só tem ícone: sem rótulo próprio ele cai no
                  // padrão "Botão de ação", que não diz o que abre.
                  aria-label="Perfil do usuário"
                  onClick={() => toggleActive('profile')}
                  icon={
                    <UserIcon
                      size={24}
                      className={activeStates.profile ? 'opacity-80' : ''}
                    />
                  }
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className={profileDropdownWidth}
                side="bottom"
                variant="profile"
                align="end"
              >
                <ProfileMenuHeader
                  className={isMobile ? 'min-w-0' : undefined}
                  name={displayName}
                  email={displayEmail}
                  photoUrl={sessionInfo?.urlProfilePicture}
                />

                {showProfileInfo && (
                  <ProfileMenuInfo
                    schoolName={sessionInfo?.schoolName ?? ''}
                    classYearName={sessionInfo?.className ?? ''}
                    schoolYearName={sessionInfo?.schoolYearName ?? ''}
                  />
                )}

                <ProfileMenuSection>
                  <DropdownMenuItem
                    variant="profile"
                    iconLeft={<UserPhosphorIcon />}
                    iconRight={<CaretRightIcon />}
                    onClick={handleMyDataClick}
                  >
                    <Text size="md" color="text-text-700">
                      Meus dados
                    </Text>
                  </DropdownMenuItem>

                  <ProfileToggleTheme />
                </ProfileMenuSection>

                <ProfileMenuFooter onClick={onLogout} />
              </DropdownMenuContent>
            </DropdownMenu>
          </section>
        </div>
      </PageContainer>
    </header>
  );
};

export default AppHeader;
