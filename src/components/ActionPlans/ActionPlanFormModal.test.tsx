import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ActionPlanFormModal } from './ActionPlanFormModal';
import { addDays, todayInSaoPaulo } from './actionPlans.utils';
import useToastStore from '../Toast/utils/ToastStore';
import { useAppStore } from '../../store/appStore';
import { apiError, fakeApi, fullPlan } from '../../testing/actionPlanDoubles';

const ORIGIN = fullPlan().origin;

const ASSIGNEES = [
  {
    userInstitutionId: 'ui-director',
    name: 'Ana Souza',
    profile: 'UNIT_MANAGER',
    school: { id: 'school-a', name: 'Escola Estadual João da Silva' },
  },
];

const NRE_MANAGERS = [
  {
    userInstitutionId: 'ui-general',
    name: 'Bruno Costa',
    profile: 'GENERAL_MANAGER',
    school: null,
  },
  {
    userInstitutionId: 'ui-regional',
    name: 'Carla Dias',
    profile: 'REGIONAL_MANAGER',
    school: null,
  },
];

describe('ActionPlanFormModal (create)', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = jest.fn();
  });

  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
    useAppStore.setState({ institutionId: null });
  });

  const fill = async (deadline: string) => {
    await userEvent.type(
      screen.getByTestId('action-plan-title-input'),
      'Reforçar frações'
    );
    await userEvent.type(
      screen.getByPlaceholderText('Insira a descrição do plano'),
      'Com o 6º ano'
    );
    fireEvent.change(screen.getByTestId('action-plan-deadline-input'), {
      target: { value: deadline },
    });
  };

  it('creates a teacher plan with its origin, the teacher as responsible', async () => {
    const api = fakeApi({});
    const onSaved = jest.fn();
    const deadline = addDays(todayInSaoPaulo(), 10);
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager={false}
        origin={ORIGIN}
        onClose={jest.fn()}
        onSaved={onSaved}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Criar plano de ação' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Responsável' })
    ).not.toBeInTheDocument();
    await fill(deadline);
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ORIGIN,
    });
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(useToastStore.getState().toasts[0]).toEqual(
      expect.objectContaining({
        title: 'Plano de ação criado!',
        description: 'Acesse a área de planos de ação para visualizar',
        position: 'top-center',
      })
    );
  });

  it("creates a manager's plan for the school, with the responsible picked", async () => {
    const api = fakeApi({ '/action-plans/assignees': ASSIGNEES });
    const deadline = todayInSaoPaulo();
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager
        origin={ORIGIN}
        schoolId="school-a"
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    await fill(deadline);
    fireEvent.click(screen.getByRole('button', { name: 'Responsável' }));
    fireEvent.click(
      await screen.findByRole('option', {
        name: 'Ana Souza · Gestor de Unidade',
      })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ORIGIN,
      responsibleUserInstitutionId: 'ui-director',
      schoolId: 'school-a',
    });
  });

  it("creates a manager's plan for an NRE, offering the managers who see it", async () => {
    const api = fakeApi({ '/action-plans/assignees': NRE_MANAGERS });
    const deadline = todayInSaoPaulo();
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager
        origin={ORIGIN}
        schoolGroupId="group-a"
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    await fill(deadline);
    fireEvent.click(screen.getByRole('button', { name: 'Responsável' }));
    expect(
      await screen.findByRole('option', { name: 'Bruno Costa · Gestor Geral' })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('option', { name: 'Carla Dias · Gestor Regional' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
      params: { schoolGroupId: 'group-a' },
    });
    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ORIGIN,
      responsibleUserInstitutionId: 'ui-regional',
      schoolGroupId: 'group-a',
    });
  });

  it("names each profile with the institution's nomenclatura", async () => {
    useAppStore.setState({ institutionId: 'inst-1' });
    const api = fakeApi({
      '/action-plans/assignees': ASSIGNEES,
      '/featureFlags/institution/inst-1/page/PROFILE_LABELS': {
        featureFlags: { version: { UNIT_MANAGER: 'Diretor(a)' } },
      },
    });
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager
        origin={ORIGIN}
        schoolId="school-a"
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith(
        '/featureFlags/institution/inst-1/page/PROFILE_LABELS'
      )
    );
    // The picker opens once the first people arrive
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Responsável' })).toBeEnabled()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Responsável' }));
    expect(
      await screen.findByRole('option', { name: 'Ana Souza · Diretor(a)' })
    ).toBeInTheDocument();
  });

  it("creates a manager's plan for their whole scope with no school or NRE, as its responsible when no one is picked", async () => {
    const api = fakeApi({ '/action-plans/assignees': NRE_MANAGERS });
    const deadline = todayInSaoPaulo();
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager
        origin={ORIGIN}
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    await fill(deadline);
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
      params: {},
    });
    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ORIGIN,
    });
  });

  it('starts with the suggested title, which the person may change', async () => {
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={fakeApi({})}
        isManager={false}
        origin={ORIGIN}
        suggestedTitle="Apoiar os estudantes com maior dificuldade"
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    const input = screen.getByTestId('action-plan-title-input');
    expect(input).toHaveValue('Apoiar os estudantes com maior dificuldade');
    await userEvent.clear(input);
    await userEvent.type(input, 'Reforço de frações');
    expect(input).toHaveValue('Reforço de frações');
  });

  it('hides "Ver origem" for a link the app does not have', () => {
    const onOpenOrigin = jest.fn();
    const { rerender } = render(
      <ActionPlanFormModal
        mode="create"
        apiClient={fakeApi({})}
        isManager={false}
        origin={ORIGIN}
        onOpenOrigin={onOpenOrigin}
        canOpenOrigin={() => false}
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );
    expect(
      screen.queryByRole('button', { name: 'Ver origem' })
    ).not.toBeInTheDocument();

    rerender(
      <ActionPlanFormModal
        mode="create"
        apiClient={fakeApi({})}
        isManager={false}
        origin={ORIGIN}
        onOpenOrigin={onOpenOrigin}
        canOpenOrigin={(link) => link === ORIGIN.link}
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ver origem' }));
    expect(onOpenOrigin).toHaveBeenCalledWith(ORIGIN.link);
  });

  it('searches the responsible by name', async () => {
    const api = fakeApi({ '/action-plans/assignees': ASSIGNEES });
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager
        origin={ORIGIN}
        schoolId="school-a"
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    // The picker opens once the first people arrive
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Responsável' })).toBeEnabled()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Responsável' }));
    fireEvent.change(await screen.findByRole('combobox'), {
      target: { value: 'ana' },
    });

    await waitFor(
      () =>
        expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
          params: { schoolId: 'school-a', search: 'ana' },
        }),
      { timeout: 2000 }
    );
  });

  it('asks for a deadline and keeps the form when the backend refuses', async () => {
    const api = fakeApi({});
    api.post.mockRejectedValueOnce(
      apiError(400, 'O responsável não pode receber planos desta escola')
    );
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager={false}
        origin={ORIGIN}
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    await userEvent.type(
      screen.getByTestId('action-plan-title-input'),
      'Reforçar frações'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));
    expect(screen.getByText('Informe o prazo')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId('action-plan-deadline-input'), {
      target: { value: todayInSaoPaulo() },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    await waitFor(() =>
      expect(useToastStore.getState().toasts[0]).toEqual(
        expect.objectContaining({
          title: 'Não foi possível criar o plano',
          description: 'O responsável não pode receber planos desta escola',
          position: 'top-center',
        })
      )
    );
    expect(screen.getByTestId('action-plan-title-input')).toHaveValue(
      'Reforçar frações'
    );
  });
});
