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

const NO_REACH_PICK = { required: false, schools: [], schoolGroups: [] };

/** Someone beyond the first page of the picker, found by a search */
const FOUND_BY_SEARCH = {
  userInstitutionId: 'ui-found',
  name: 'Zélia Prado',
  profile: 'REGIONAL_MANAGER',
  school: null,
};

const ASSISTANT_ORIGIN = { ...ORIGIN, type: 'ASSISTANT' as const };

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
    const api = fakeApi({
      '/action-plans/reach-options': NO_REACH_PICK,
      '/action-plans/assignees': NRE_MANAGERS,
    });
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

  it('keeps the person picked from a search on screen and in the request', async () => {
    const api = fakeApi({
      '/action-plans/assignees': (config?: { params?: { search?: string } }) =>
        config?.params?.search ? [FOUND_BY_SEARCH] : ASSIGNEES,
    });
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
    const picker = screen.getByRole('button', { name: 'Responsável' });
    await waitFor(() => expect(picker).toBeEnabled());
    fireEvent.click(picker);
    fireEvent.change(await screen.findByRole('combobox'), {
      target: { value: 'zél' },
    });
    fireEvent.click(
      await screen.findByRole(
        'option',
        { name: 'Zélia Prado · Gestor Regional' },
        { timeout: 2000 }
      )
    );

    // The search is cleared and the first page comes back without her
    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith('/action-plans/assignees', {
        params: { schoolId: 'school-a' },
      })
    );
    expect(picker).toHaveTextContent('Zélia Prado · Gestor Regional');
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.post).toHaveBeenCalledWith(
      '/action-plans',
      expect.objectContaining({ responsibleUserInstitutionId: 'ui-found' })
    );
  });

  it('lets the creator take back a pick and keep the plan', async () => {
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
    const picker = screen.getByRole('button', { name: 'Responsável' });
    expect(picker).toHaveTextContent('Você (quem cria o plano)');
    await waitFor(() => expect(picker).toBeEnabled());
    fireEvent.click(picker);
    fireEvent.click(
      await screen.findByRole('option', {
        name: 'Ana Souza · Gestor de Unidade',
      })
    );
    fireEvent.click(picker);
    fireEvent.click(
      await screen.findByRole('option', { name: 'Você (quem cria o plano)' })
    );
    expect(picker).toHaveTextContent('Você (quem cria o plano)');
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ORIGIN,
      schoolId: 'school-a',
    });
  });

  it('asks a regional manager of several NREs for the NRE, then offers who sees it (AE-3387)', async () => {
    const api = fakeApi({
      '/action-plans/reach-options': {
        required: true,
        schools: [],
        schoolGroups: [
          { id: 'group-a', name: 'NRE Apucarana' },
          { id: 'group-b', name: 'NRE Curitiba' },
        ],
      },
      '/action-plans/assignees': NRE_MANAGERS,
    });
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
    const nre = await screen.findByRole('button', { name: 'NRE' });
    // Who may hold the plan waits for its NRE
    expect(screen.getByRole('button', { name: 'Responsável' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Responsável' })
    ).toHaveTextContent('Escolha o NRE primeiro');
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));
    expect(screen.getByText('Escolha o NRE do plano')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
    expect(api.get).not.toHaveBeenCalledWith(
      '/action-plans/assignees',
      expect.anything()
    );

    fireEvent.click(nre);
    fireEvent.click(
      await screen.findByRole('option', { name: 'NRE Curitiba' })
    );
    const picker = screen.getByRole('button', { name: 'Responsável' });
    await waitFor(() => expect(picker).toBeEnabled());
    fireEvent.click(picker);
    fireEvent.click(
      await screen.findByRole('option', {
        name: 'Carla Dias · Gestor Regional',
      })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
      params: { schoolGroupId: 'group-b' },
    });
    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ORIGIN,
      responsibleUserInstitutionId: 'ui-regional',
      schoolGroupId: 'group-b',
    });
  });

  it('asks a unit manager of several schools for the school (AE-3387)', async () => {
    const api = fakeApi({
      '/action-plans/reach-options': {
        required: true,
        schools: [
          { id: 'school-a', name: 'Escola Estadual João da Silva' },
          { id: 'school-b', name: 'Escola do Bairro' },
        ],
        schoolGroups: [],
      },
      '/action-plans/assignees': ASSIGNEES,
    });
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
    expect(screen.getByText('Escolha a escola do plano')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Escola' }));
    fireEvent.click(
      await screen.findByRole('option', {
        name: 'Escola Estadual João da Silva',
      })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ORIGIN,
      schoolId: 'school-a',
    });
  });

  it('leaves the reach to the API when its options cannot be read', async () => {
    const api = fakeApi({ '/action-plans/assignees': NRE_MANAGERS });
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

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
        params: {},
      })
    );
    expect(
      screen.queryByRole('button', { name: 'NRE' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Escola' })
    ).not.toBeInTheDocument();
  });

  it('keeps an assistant draft with its creator: no responsible to pick (AE-3387)', async () => {
    const api = fakeApi({ '/action-plans/reach-options': NO_REACH_PICK });
    const deadline = todayInSaoPaulo();
    render(
      <ActionPlanFormModal
        mode="create"
        apiClient={api}
        isManager
        origin={ASSISTANT_ORIGIN}
        schoolId="school-a"
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    expect(
      screen.queryByRole('button', { name: 'Responsável' })
    ).not.toBeInTheDocument();
    await fill(deadline);
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    expect(api.post).toHaveBeenCalledWith('/action-plans', {
      title: 'Reforçar frações',
      description: 'Com o 6º ano',
      deadline,
      origin: ASSISTANT_ORIGIN,
      schoolId: 'school-a',
    });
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

describe('ActionPlanFormModal (edit)', () => {
  it('offers no responsible on an assistant draft, which stays with its creator (AE-3387)', () => {
    const api = fakeApi({});
    render(
      <ActionPlanFormModal
        mode="edit"
        apiClient={api}
        isManager
        plan={fullPlan({ origin: ASSISTANT_ORIGIN })}
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Editar plano de ação' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Responsável' })
    ).not.toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });
});
