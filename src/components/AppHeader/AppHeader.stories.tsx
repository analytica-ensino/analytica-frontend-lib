import type { Story } from '@ladle/react';
import { AppHeader, type AppHeaderProps } from './AppHeader';

const noop = () => undefined;

const sampleNotifications: AppHeaderProps['notifications'] = {
  unreadCount: 0,
  loading: false,
  error: null,
  groupedNotifications: [],
  refreshNotifications: noop,
  markAsRead: noop,
  deleteNotification: noop,
  fetchNotifications: noop,
  getActionLabel: () => undefined,
};

const baseSession: AppHeaderProps['sessionInfo'] = {
  userName: 'Maria Souza',
  email: 'maria.souza@example.com',
  schoolName: 'Escola Modelo',
  className: '3º ano A',
  schoolYearName: '2026',
};

/**
 * Aluno: header with calendar, no profile-info section.
 */
export const Student: Story = () => (
  <AppHeader
    user={{ name: 'Maria', email: 'maria@example.com' }}
    sessionInfo={baseSession}
    notifications={sampleNotifications}
    showCalendar
    calendarContent={
      <div className="p-4 text-text-700">Calendário do aluno</div>
    }
    onLogout={noop}
    onNavigateToMyData={noop}
    onNavigateByNotification={noop}
  />
);

/**
 * Professor: header with calendar and school/class/year info in profile.
 */
export const Teacher: Story = () => (
  <AppHeader
    user={{ name: 'João', email: 'joao@example.com' }}
    sessionInfo={baseSession}
    notifications={sampleNotifications}
    showCalendar
    showProfileInfo
    calendarContent={
      <div className="p-4 text-text-700">Calendário do professor</div>
    }
    onLogout={noop}
    onNavigateToMyData={noop}
    onNavigateByNotification={noop}
  />
);

/**
 * Gestor: header without calendar, with school/class/year info in profile.
 */
export const Manager: Story = () => (
  <AppHeader
    user={{ name: 'Ana', email: 'ana@example.com' }}
    sessionInfo={baseSession}
    notifications={sampleNotifications}
    showProfileInfo
    onLogout={noop}
    onNavigateToMyData={noop}
    onNavigateByNotification={noop}
  />
);

/**
 * Header with the "Tutoriais" pill button (opens the tutorial link).
 */
export const WithTutorial: Story = () => (
  <AppHeader
    user={{ name: 'Maria', email: 'maria@example.com' }}
    sessionInfo={baseSession}
    notifications={sampleNotifications}
    tutorial={{ visible: true, onClick: noop }}
    showCalendar
    calendarContent={
      <div className="p-4 text-text-700">Calendário do aluno</div>
    }
    onLogout={noop}
    onNavigateToMyData={noop}
    onNavigateByNotification={noop}
  />
);

/**
 * Header with the way back to an action plan, after "Ver origem" (AE-3386):
 * the button takes the logo's place and cuts the title to 15 characters.
 */
export const WithBackButton: Story = () => (
  <AppHeader
    user={{ name: 'Maria', email: 'maria@example.com' }}
    sessionInfo={baseSession}
    notifications={sampleNotifications}
    tutorial={{ visible: true, onClick: noop }}
    backButton={{ label: 'Reforço de matemática', onClick: noop }}
    showProfileInfo
    onLogout={noop}
    onNavigateToMyData={noop}
    onNavigateByNotification={noop}
  />
);

/**
 * The teacher's full header with a short way back (AE-3394): on a narrow
 * screen it cuts even a title of up to 15 characters, which then shows whole
 * in the tooltip.
 */
export const WithShortBackButtonTeacher: Story = () => (
  <AppHeader
    user={{ name: 'João', email: 'joao@example.com' }}
    sessionInfo={baseSession}
    notifications={sampleNotifications}
    showCalendar
    calendarContent={
      <div className="p-4 text-text-700">Calendário do professor</div>
    }
    tutorial={{ visible: true, onClick: noop }}
    backButton={{ label: 'MATEMÁTICA AVA', onClick: noop }}
    showProfileInfo
    onLogout={noop}
    onNavigateToMyData={noop}
    onNavigateByNotification={noop}
  />
);
