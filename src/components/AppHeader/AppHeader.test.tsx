import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AppHeader, AppHeaderProps, backButtonText } from './AppHeader';
import { DeviceType, useMobile } from '../../hooks/useMobile';
import {
  NotificationEntityStatus,
  NotificationEntityType,
} from '../../types/notifications';

jest.mock(
  '../../assets/img/no-notification-result.png',
  () => 'test-file-stub'
);
jest.mock('../../hooks/useMobile');
jest.mock('../../hooks/useBrandingLogo', () => ({
  useBrandingLogo: () => 'data:image/png;base64,stub',
  BrandingLogoVariant: { main: 'main', internal: 'internal' },
}));

const mockUseMobile = useMobile as jest.MockedFunction<typeof useMobile>;

/**
 * Factory helper to create useMobile mock with consistent shape
 */
const makeUseMobileMock = (
  overrides?: Partial<ReturnType<typeof useMobile>>
) => ({
  isMobile: false,
  isTablet: false,
  isLargeTablet: false,
  isSmallMobile: false,
  isExtraSmallMobile: false,
  isUltraSmallMobile: false,
  isTinyMobile: false,
  getFormContainerClasses: jest.fn(() => 'w-full max-w-[992px] mx-auto px-0'),
  getHeaderClasses: jest.fn(
    () => 'flex flex-row justify-between items-center gap-6 mb-8'
  ),
  getMobileHeaderClasses: jest.fn(() => 'flex flex-col items-start gap-4 mb-6'),
  getDesktopHeaderClasses: jest.fn(
    () => 'flex flex-row justify-between items-center gap-6 mb-8'
  ),
  getVideoContainerClasses: jest.fn(() => 'aspect-video'),
  getDeviceType: jest.fn((): DeviceType => 'desktop'),
  ...overrides,
});

const makeNotifications = (): AppHeaderProps['notifications'] => ({
  unreadCount: 0,
  loading: false,
  error: null,
  groupedNotifications: [],
  refreshNotifications: jest.fn(),
  markAsRead: jest.fn(),
  deleteNotification: jest.fn(),
  fetchNotifications: jest.fn(),
  getActionLabel: jest.fn(() => undefined),
});

const baseProps = (overrides?: Partial<AppHeaderProps>): AppHeaderProps => ({
  user: { name: 'Maria', email: 'maria@example.com' },
  sessionInfo: {
    userName: 'Maria Session',
    email: 'maria.session@example.com',
    schoolName: 'Escola X',
    className: '3A',
    schoolYearName: '2026',
  },
  notifications: makeNotifications(),
  onLogout: jest.fn(),
  onNavigateToMyData: jest.fn(),
  onNavigateByNotification: jest.fn(),
  ...overrides,
});

describe('AppHeader', () => {
  beforeEach(() => {
    mockUseMobile.mockReturnValue(makeUseMobileMock());
  });

  it('renders branding logo and at least notification + profile triggers', () => {
    render(<AppHeader {...baseProps()} />);
    expect(screen.getByAltText('Logo')).toBeInTheDocument();
    // notification trigger + profile trigger (no calendar by default)
    expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(2);
  });

  it('names the profile trigger instead of leaving the IconButton default', () => {
    // Sem rótulo próprio o IconButton cai no genérico "Botão de ação", que não
    // diz o que o botão abre para quem navega só pelo leitor de tela.
    render(<AppHeader {...baseProps()} />);
    expect(
      screen.getByRole('button', { name: 'Perfil do usuário' })
    ).toBeInTheDocument();
  });

  // "Reduzido / Expandido" é exigido junto com o rótulo: sem isso o leitor de
  // tela não diz se o menu já está aberto.
  it('reports the collapsed state of the profile trigger', () => {
    render(<AppHeader {...baseProps()} />);

    expect(
      screen.getByRole('button', { name: 'Perfil do usuário' })
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('reports the expanded state after opening the profile menu', () => {
    render(<AppHeader {...baseProps()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Perfil do usuário' }));

    expect(
      screen.getByRole('button', { name: 'Perfil do usuário' })
    ).toHaveAttribute('aria-expanded', 'true');
  });

  it('does not render calendar trigger when showCalendar is false', () => {
    render(<AppHeader {...baseProps()} />);
    // Each icon trigger renders a single button (asChild merges the trigger
    // into its IconButton — no nested <button>).
    // Without calendar: notification + profile = 2 buttons total.
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('renders calendar trigger when showCalendar is true', () => {
    render(
      <AppHeader
        {...baseProps({
          showCalendar: true,
          calendarContent: <div data-testid="calendar-body">cal</div>,
        })}
      />
    );
    // One button per icon trigger (asChild — no nested <button>).
    // Calendar + notification + profile = 3 buttons total.
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('wraps the calendar in an lg:hidden container (visible only below 1024px)', () => {
    const { container } = render(
      <AppHeader
        {...baseProps({
          showCalendar: true,
          calendarContent: <div data-testid="calendar-body">cal</div>,
        })}
      />
    );
    const wrapper = container.querySelector('.lg\\:hidden');
    expect(wrapper).toBeInTheDocument();
    // The wrapper holds the calendar trigger button
    expect(wrapper?.querySelector('button')).toBeTruthy();
  });

  it('opens profile dropdown and displays user information', () => {
    render(<AppHeader {...baseProps()} />);
    const triggers = screen.getAllByRole('button');
    fireEvent.click(triggers.at(-1)!);
    expect(screen.getByText('Maria Session')).toBeInTheDocument();
    expect(screen.getByText('maria.session@example.com')).toBeInTheDocument();
  });

  it('falls back to user.name/email when sessionInfo lacks them', () => {
    render(
      <AppHeader
        {...baseProps({
          sessionInfo: { schoolName: '', className: '', schoolYearName: '' },
        })}
      />
    );
    const triggers = screen.getAllByRole('button');
    fireEvent.click(triggers.at(-1)!);
    expect(screen.getByText('Maria')).toBeInTheDocument();
    expect(screen.getByText('maria@example.com')).toBeInTheDocument();
  });

  it('renders ProfileMenuInfo when showProfileInfo is true', () => {
    render(<AppHeader {...baseProps({ showProfileInfo: true })} />);
    const triggers = screen.getAllByRole('button');
    fireEvent.click(triggers.at(-1)!);
    expect(screen.getByText('Escola X')).toBeInTheDocument();
    expect(screen.getByText('3A')).toBeInTheDocument();
    expect(screen.getByText('2026')).toBeInTheDocument();
  });

  it('does not render ProfileMenuInfo when showProfileInfo is false', () => {
    render(<AppHeader {...baseProps()} />);
    const triggers = screen.getAllByRole('button');
    fireEvent.click(triggers.at(-1)!);
    expect(screen.queryByText('Escola X')).not.toBeInTheDocument();
  });

  it('triggers onNavigateToMyData when "Meus dados" is clicked', () => {
    const onNavigateToMyData = jest.fn();
    render(<AppHeader {...baseProps({ onNavigateToMyData })} />);
    const triggers = screen.getAllByRole('button');
    fireEvent.click(triggers.at(-1)!);
    fireEvent.click(screen.getByText('Meus dados'));
    expect(onNavigateToMyData).toHaveBeenCalledTimes(1);
  });

  it('registers and removes a keydown listener for Escape', () => {
    const addSpy = jest.spyOn(document, 'addEventListener');
    const removeSpy = jest.spyOn(document, 'removeEventListener');
    const { unmount } = render(<AppHeader {...baseProps()} />);
    expect(addSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    unmount();
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });

  it('Escape key handler does not throw when invoked', () => {
    render(<AppHeader {...baseProps()} />);
    expect(() => fireEvent.keyDown(document, { key: 'Escape' })).not.toThrow();
  });

  it('applies compact spacing and smaller logo when isMobile', () => {
    mockUseMobile.mockReturnValue(
      makeUseMobileMock({ isMobile: true, isTablet: true })
    );
    render(<AppHeader {...baseProps()} />);
    const logo = screen.getByAltText('Logo');
    expect(logo).toHaveClass('h-8');
    const section = logo.parentElement?.querySelector('section');
    expect(section).toHaveClass('gap-2');
  });

  // Regression: at 320px the profile menu (min-width + p-6, anchored to the
  // right of the trigger) overflowed the left edge of the viewport.
  it('caps the profile menu to the viewport width when isMobile', () => {
    mockUseMobile.mockReturnValue(
      makeUseMobileMock({
        isMobile: true,
        isTablet: true,
        isExtraSmallMobile: true,
      })
    );
    const { container } = render(<AppHeader {...baseProps()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Perfil do usuário' }));

    const profileHeader = container.querySelector(
      '[data-component="ProfileMenuHeader"]'
    );
    expect(profileHeader).toHaveClass('min-w-0');
    expect(profileHeader).not.toHaveClass('min-w-[280px]');

    const menu = profileHeader?.closest('[data-dropdown-content="true"]');
    expect(menu).toHaveClass('w-[calc(100vw-2rem)]', 'max-w-[320px]');
    expect(menu).not.toHaveClass('min-w-[320px]');
  });

  it('keeps the desktop profile menu width when not mobile', () => {
    const { container } = render(<AppHeader {...baseProps()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Perfil do usuário' }));

    const profileHeader = container.querySelector(
      '[data-component="ProfileMenuHeader"]'
    );
    expect(profileHeader).toHaveClass('min-w-[280px]');

    const menu = profileHeader?.closest('[data-dropdown-content="true"]');
    expect(menu).toHaveClass('min-w-[320px]');
    expect(menu).not.toHaveClass('w-[calc(100vw-2rem)]');
  });

  it('applies desktop spacing and larger logo when not mobile', () => {
    render(<AppHeader {...baseProps()} />);
    const logo = screen.getByAltText('Logo');
    expect(logo).toHaveClass('h-10');
    const section = logo.parentElement?.querySelector('section');
    expect(section).toHaveClass('gap-3');
  });

  describe('notification action', () => {
    const notificacaoDeAtividadeConcluida = () => {
      const notifications = makeNotifications();
      notifications.groupedNotifications = [
        {
          label: 'Hoje',
          notifications: [
            {
              id: 'n-1',
              title: 'Atividade corrigida',
              message: 'O resultado já está disponível',
              type: 'ACTIVITY' as const,
              isRead: false,
              createdAt: new Date(),
              entityType: NotificationEntityType.ACTIVITY,
              entityId: 'act-1',
              entityStatus: NotificationEntityStatus.CONCLUIDA,
            },
          ],
        },
      ];
      notifications.getActionLabel = jest.fn(() => 'Ver resultado');
      return notifications;
    };

    it('fecha o painel ao acionar a navegação da notificação', async () => {
      // Sem fechar, quando o destino é a própria página em que o usuário já
      // está, o navigate não muda nada visível, o painel segue aberto e ele
      // clica de novo — rage click FRONTEND-ALUNO-WEB-F3 (36 usuários).
      const onNavigateByNotification = jest.fn();
      render(
        <AppHeader
          {...baseProps({
            notifications: notificacaoDeAtividadeConcluida(),
            onNavigateByNotification,
          })}
        />
      );

      fireEvent.click(screen.getAllByRole('button')[0]); // abre o sino
      const acao = screen.getByText('Ver resultado');
      expect(acao).toBeInTheDocument();

      fireEvent.click(acao);

      expect(onNavigateByNotification).toHaveBeenCalledWith(
        NotificationEntityType.ACTIVITY,
        'act-1',
        NotificationEntityStatus.CONCLUIDA,
        undefined
      );
      // O conteúdo do menu segue montado por 200ms para o fade-out.
      await waitFor(() =>
        expect(screen.queryByText('Ver resultado')).not.toBeInTheDocument()
      );
    });

    it('reabre o painel normalmente depois de fechado pela ação', async () => {
      // Garante que o fechamento não deixa o estado do toggle preso.
      render(
        <AppHeader
          {...baseProps({ notifications: notificacaoDeAtividadeConcluida() })}
        />
      );
      const sino = screen.getAllByRole('button')[0];

      fireEvent.click(sino);
      fireEvent.click(screen.getByText('Ver resultado'));
      await waitFor(() =>
        expect(screen.queryByText('Ver resultado')).not.toBeInTheDocument()
      );

      fireEvent.click(sino);
      expect(screen.getByText('Ver resultado')).toBeInTheDocument();
    });
  });

  it('uses default empty-state texts for notifications when not overridden', () => {
    // Smoke test: just ensure prop passes through without throwing
    render(
      <AppHeader
        {...baseProps({
          emptyNotificationsTitle: undefined,
          emptyNotificationsDescription: undefined,
        })}
      />
    );
    expect(screen.getByAltText('Logo')).toBeInTheDocument();
  });

  it('does not render the tutorial button by default', () => {
    render(<AppHeader {...baseProps()} />);
    expect(screen.queryByText('Tutoriais')).not.toBeInTheDocument();
  });

  it('does not render the tutorial button when tutorial.visible is false', () => {
    render(
      <AppHeader
        {...baseProps({ tutorial: { visible: false, onClick: jest.fn() } })}
      />
    );
    expect(screen.queryByText('Tutoriais')).not.toBeInTheDocument();
  });

  it('renders the tutorial button with the default label when visible', () => {
    render(
      <AppHeader
        {...baseProps({ tutorial: { visible: true, onClick: jest.fn() } })}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Tutoriais' })
    ).toBeInTheDocument();
  });

  it('renders a custom tutorial label when provided', () => {
    render(
      <AppHeader
        {...baseProps({
          tutorial: { visible: true, label: 'Tutorial', onClick: jest.fn() },
        })}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Tutorial' })
    ).toBeInTheDocument();
  });

  // Regression: `text-*` inverts with the color mode while the header
  // background (`bg-primary-800`) does not, which erased the button in dark
  // mode. `primary` is the designed foreground of `primary-800` in every theme.
  it('styles the tutorial button with the on-primary foreground token', () => {
    render(
      <AppHeader
        {...baseProps({ tutorial: { visible: true, onClick: jest.fn() } })}
      />
    );
    const button = screen.getByRole('button', { name: 'Tutoriais' });
    expect(button).toHaveClass('text-primary', 'border-primary');
    expect(button).not.toHaveClass('text-text', 'border-text');
  });

  it('calls tutorial.onClick when the tutorial button is clicked', () => {
    const onClick = jest.fn();
    render(
      <AppHeader {...baseProps({ tutorial: { visible: true, onClick } })} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tutoriais' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  // Regression: the tutorial pill widened the header enough to overflow narrow
  // viewports, because an <img> resolves `min-width:auto` to its intrinsic
  // width and refuses to shrink, pushing the actions off-screen.
  it('lets the logo shrink and keeps the actions from being squashed', () => {
    render(
      <AppHeader
        {...baseProps({ tutorial: { visible: true, onClick: jest.fn() } })}
      />
    );
    const logo = screen.getByAltText('Logo');
    expect(logo).toHaveClass('min-w-0', 'shrink');

    const section = logo.parentElement?.querySelector('section');
    expect(section).toHaveClass('shrink-0');
    // A gap on the row guarantees the logo never touches the tutorial pill.
    expect(logo.parentElement).toHaveClass('gap-3');
  });

  describe('back button (AE-3386)', () => {
    it('shows in place of the logo and goes back', () => {
      const onClick = jest.fn();
      render(
        <AppHeader
          {...baseProps({
            backButton: { label: 'Reforço de matemática', onClick },
          })}
        />
      );

      expect(screen.queryByAltText('Logo')).not.toBeInTheDocument();
      const button = screen.getByRole('button', {
        name: 'Voltar para Reforço de matemática',
      });
      expect(button).toHaveTextContent('Reforço de mate…');

      fireEvent.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('shows the whole cut label in the design-system tooltip, not the native one (AE-3394)', async () => {
      render(
        <AppHeader
          {...baseProps({
            backButton: { label: 'Reforço de matemática', onClick: jest.fn() },
          })}
        />
      );
      const button = screen.getByTestId('app-header-back');
      expect(button).not.toHaveAttribute('title');

      fireEvent.mouseEnter(button.parentElement as HTMLElement);
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveTextContent('Reforço de matemática');
      expect(tooltip.parentElement).toBe(document.body);
      expect(button.parentElement).toHaveAttribute(
        'aria-describedby',
        tooltip.id
      );

      fireEvent.mouseLeave(button.parentElement as HTMLElement);
      await waitFor(() =>
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
      );
      fireEvent.focus(button);
      fireEvent.focusIn(button);
      expect(screen.getByRole('tooltip')).toHaveTextContent(
        'Reforço de matemática'
      );
    });

    it('offers the tooltip when the header cuts a label of up to 15 characters', () => {
      // On a 320px screen the full header leaves "MATEMÁTICA AVA" 18px
      jest
        .spyOn(HTMLElement.prototype, 'scrollWidth', 'get')
        .mockReturnValue(105);
      jest
        .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
        .mockReturnValue(18);
      render(
        <AppHeader
          {...baseProps({
            backButton: { label: 'MATEMÁTICA AVA', onClick: jest.fn() },
          })}
        />
      );
      const button = screen.getByTestId('app-header-back');
      expect(button).toHaveTextContent('MATEMÁTICA AVA');

      fireEvent.focusIn(button);
      expect(screen.getByRole('tooltip')).toHaveTextContent('MATEMÁTICA AVA');
      jest.restoreAllMocks();
    });

    it('has no tooltip when the label fits', () => {
      render(
        <AppHeader
          {...baseProps({
            backButton: { label: 'Leitura', onClick: jest.fn() },
          })}
        />
      );
      const button = screen.getByTestId('app-header-back');

      expect(button).not.toHaveAttribute('title');
      fireEvent.mouseEnter(button);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('is not there by default', () => {
      render(<AppHeader {...baseProps()} />);
      expect(screen.queryByTestId('app-header-back')).not.toBeInTheDocument();
    });

    it('cuts the label to 15 characters', () => {
      expect(backButtonText('Leitura')).toBe('Leitura');
      expect(backButtonText('  Plano de leitura  ')).toBe('Plano de leitur…');
      expect(backButtonText('Exatamente 15ch')).toBe('Exatamente 15ch');
      // No space left before the ellipsis
      expect(backButtonText('Reforço de 1º ano')).toBe('Reforço de 1º a…');
      expect(backButtonText('Plano da turma B')).toBe('Plano da turma…');
    });
  });
});
