import { useMemo, useState } from 'react';
import Modal from '../Modal/Modal';
import Button from '../Button/Button';
import Input from '../Input/Input';
import TextArea from '../TextArea/TextArea';
import Text from '../Text/Text';
import DateTimeInput from '../DateTimeInput/DateTimeInput';
import SearchSelect, {
  type SearchSelectOption,
} from '../SearchSelect/SearchSelect';
import useToastStore from '../Toast/utils/ToastStore';
import { getApiErrorMessage } from '../../utils/apiErrorMessage';
import { useProfileLabels } from '../../hooks/useProfileLabels';
import type { BaseApiClient } from '../../types/api';
import {
  ACTION_PLAN_LIMITS,
  ACTION_PLAN_ORIGIN_TYPE,
  type ActionPlan,
  type ActionPlanOrigin,
  type ActionPlanPerson,
  type ActionPlanReachOptions,
  type UpdateActionPlanData,
} from '../../types/actionPlans';
import {
  ACTION_PLAN_TOAST_POSITION,
  todayInSaoPaulo,
} from './actionPlans.utils';
import { ActionPlanOriginBox } from './ActionPlanOriginBox';
import {
  changeActionPlanResponsible,
  createActionPlan,
  updateActionPlan,
  useActionPlanAssignees,
  useActionPlanReachOptions,
} from './useActionPlans';

interface ActionPlanFormModalBaseProps {
  apiClient: BaseApiClient;
  /**
   * A manager picks the responsible among the managers who see the plan's
   * data, or leaves it to themself; a teacher is always the responsible, so
   * the field is not shown. Neither is it for a plan drafted by the AI
   * assistant, which stays with its creator (AE-3387).
   */
  isManager: boolean;
  onClose: () => void;
  /** The plan as it was created or saved */
  onSaved: (plan: ActionPlan) => void;
  /** Opens the screen the plan came from ("Ver origem") */
  onOpenOrigin?: (link: string) => void;
  /** Whether this app has the screen of an origin link (AE-3367) */
  canOpenOrigin?: (link: string) => boolean;
}

/** Editing a plan: its fields start filled; the origin never changes. */
interface EditProps extends ActionPlanFormModalBaseProps {
  mode: 'edit';
  plan: ActionPlan;
}

/**
 * Creating a plan from a report or the assistant (AE-3367): the origin is
 * the snapshot of that screen. `schoolId` or `schoolGroupId`, never both,
 * say how far the origin's data goes (AE-3387); with neither, a manager's
 * plan covers their whole scope and a teacher's goes to their school. A
 * manager whose scope is several schools or NREs then picks one.
 */
interface CreateProps extends ActionPlanFormModalBaseProps {
  mode: 'create';
  origin: ActionPlanOrigin;
  /** The school the origin's data covers */
  schoolId?: string;
  /** The NRE the origin's data covers, when it covers a whole NRE */
  schoolGroupId?: string;
  /** The title the form starts with, which the person may change */
  suggestedTitle?: string;
  /** The description the form starts with (an assistant draft, AE-3362) */
  suggestedDescription?: string;
  /** The deadline the form starts with, YYYY-MM-DD */
  suggestedDeadline?: string | null;
}

export type ActionPlanFormModalProps = EditProps | CreateProps;

interface FormErrors {
  title?: string;
  deadline?: string;
  reach?: string;
}

/**
 * The creator holds the plan: no responsible is sent. The first option of
 * a new plan, so the person can take back a pick.
 */
const SELF_OPTION: SearchSelectOption = {
  value: '',
  label: 'Você (quem cria o plano)',
};

interface ResponsibleFieldProps {
  apiClient: BaseApiClient;
  schoolId?: string;
  schoolGroupId?: string;
  /** Off until the plan's school or NRE is known */
  enabled: boolean;
  /** Placeholder while off */
  disabledPlaceholder?: string;
  /** A new plan: the creator may keep it (`SELF_OPTION`) */
  allowSelf: boolean;
  /** The plan's responsible today, kept selectable */
  current: ActionPlanPerson | null;
  value: string;
  onChange: (userInstitutionId: string) => void;
}

/**
 * A manager's "Responsável": the managers who see the plan's data, each
 * with their profile in the institution's nomenclatura (AE-3387).
 */
const ResponsibleField = ({
  apiClient,
  schoolId,
  schoolGroupId,
  enabled,
  disabledPlaceholder,
  allowSelf,
  current,
  value,
  onChange,
}: Readonly<ResponsibleFieldProps>) => {
  const assignees = useActionPlanAssignees(apiClient, {
    enabled,
    schoolId,
    schoolGroupId,
  });
  const { getProfileLabel } = useProfileLabels({ apiClient });
  // Picking from a search clears it, and the first page may not hold the
  // person: their option is kept so the field still shows them
  const [picked, setPicked] = useState<SearchSelectOption | null>(null);

  const options = useMemo(() => {
    const people: SearchSelectOption[] = assignees.assignees.map((person) => ({
      value: person.userInstitutionId,
      label: `${person.name} · ${getProfileLabel(person.profile)}`,
    }));
    const kept = [
      picked,
      current && { value: current.userInstitutionId, label: current.name },
    ];
    for (const option of kept) {
      if (option && !people.some((o) => o.value === option.value)) {
        people.unshift(option);
      }
    }
    // Off, the field says what it waits for instead
    return allowSelf && enabled ? [SELF_OPTION, ...people] : people;
  }, [
    assignees.assignees,
    current,
    picked,
    allowSelf,
    enabled,
    getProfileLabel,
  ]);

  const handleChange = (userInstitutionId: string) => {
    const option = options.find((o) => o.value === userInstitutionId);
    setPicked(option && option !== SELF_OPTION ? option : null);
    onChange(userInstitutionId);
  };

  return (
    <SearchSelect
      label="Responsável"
      placeholder={enabled ? 'Selecione o responsável' : disabledPlaceholder}
      searchPlaceholder="Buscar pelo nome"
      options={options}
      value={value}
      onValueChange={handleChange}
      onSearch={assignees.search}
      loading={assignees.loading}
      disabled={!enabled}
      filterLocally={false}
      variant="rounded"
      emptyText="Ninguém encontrado"
    />
  );
};

/** Which of the reach options a manager picks from: NREs or schools. */
const isSchoolGroupPick = (options: ActionPlanReachOptions) =>
  options.schoolGroups.length > 0;

interface ReachFieldProps {
  options: ActionPlanReachOptions;
  value: string;
  onChange: (id: string) => void;
  errorMessage?: string;
}

/**
 * The school or the NRE of a new plan, for a manager of several when nothing
 * on screen narrows the plan (AE-3387). Who may be the responsible follows
 * from it.
 */
const ReachField = ({
  options,
  value,
  onChange,
  errorMessage,
}: Readonly<ReachFieldProps>) => {
  const bySchoolGroup = isSchoolGroupPick(options);
  const places = bySchoolGroup ? options.schoolGroups : options.schools;
  return (
    <SearchSelect
      label={bySchoolGroup ? 'NRE' : 'Escola'}
      placeholder={bySchoolGroup ? 'Selecione o NRE' : 'Selecione a escola'}
      searchPlaceholder="Buscar pelo nome"
      options={places.map((place) => ({ value: place.id, label: place.name }))}
      value={value}
      onValueChange={onChange}
      variant="rounded"
      emptyText="Nada encontrado"
      errorMessage={errorMessage}
    />
  );
};

/**
 * The plan form, for "Criar plano de ação" and "Editar plano de ação":
 * title, description, responsible (managers), deadline and the read-only
 * origin.
 */
export const ActionPlanFormModal = (
  props: Readonly<ActionPlanFormModalProps>
) => {
  const {
    apiClient,
    isManager,
    onClose,
    onSaved,
    onOpenOrigin,
    canOpenOrigin,
  } = props;
  const plan = props.mode === 'edit' ? props.plan : null;
  const origin = props.mode === 'edit' ? props.plan.origin : props.origin;
  const givenSchoolId =
    props.mode === 'edit' ? props.plan.school?.id : props.schoolId;
  const givenSchoolGroupId =
    props.mode === 'edit' ? props.plan.schoolGroup?.id : props.schoolGroupId;
  // An assistant draft comes from its creator's private conversation, which
  // nobody else opens, so it stays with them (AE-3387)
  const picksResponsible =
    isManager && origin.type !== ACTION_PLAN_ORIGIN_TYPE.ASSISTANT;

  // Nothing on screen narrows a new plan: a manager of several schools or
  // NREs picks one
  const reachOptions = useActionPlanReachOptions(
    apiClient,
    !plan && isManager && !givenSchoolId && !givenSchoolGroupId
  );
  const [pickedReachId, setPickedReachId] = useState('');
  const pickedReach = reachOptions.required && pickedReachId;
  const pickedSchoolGroup = isSchoolGroupPick(reachOptions);
  const schoolId =
    givenSchoolId ??
    (pickedReach && !pickedSchoolGroup ? pickedReachId : undefined);
  const schoolGroupId =
    givenSchoolGroupId ??
    (pickedReach && pickedSchoolGroup ? pickedReachId : undefined);
  const reachKnown =
    !reachOptions.loading && (!reachOptions.required || Boolean(pickedReach));
  const reachPlaceholder = (() => {
    if (!reachOptions.required) return 'Selecione o responsável';
    return pickedSchoolGroup
      ? 'Escolha o NRE primeiro'
      : 'Escolha a escola primeiro';
  })();

  const addToast = useToastStore((state) => state.addToast);
  const [title, setTitle] = useState(
    props.mode === 'edit' ? props.plan.title : (props.suggestedTitle ?? '')
  );
  const [description, setDescription] = useState(
    props.mode === 'edit'
      ? (props.plan.description ?? '')
      : (props.suggestedDescription ?? '')
  );
  const [deadline, setDeadline] = useState(
    props.mode === 'edit'
      ? props.plan.deadline
      : (props.suggestedDeadline ?? '')
  );
  const [responsibleId, setResponsibleId] = useState(
    plan?.responsible?.userInstitutionId ?? ''
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const validate = (): FormErrors => {
    const found: FormErrors = {};
    if (!title.trim()) found.title = 'Informe o título do plano';
    if (reachOptions.required && !pickedReachId) {
      found.reach = pickedSchoolGroup
        ? 'Escolha o NRE do plano'
        : 'Escolha a escola do plano';
    }
    if (!deadline) {
      found.deadline = 'Informe o prazo';
    } else if (deadline !== plan?.deadline && deadline < todayInSaoPaulo()) {
      // A late plan keeps its past deadline while other fields change
      found.deadline = 'O prazo não pode ser antes de hoje';
    }
    return found;
  };

  const saveEdit = async (current: ActionPlan): Promise<ActionPlan> => {
    const changes: UpdateActionPlanData = {};
    if (title.trim() !== current.title) changes.title = title.trim();
    if ((description.trim() || null) !== (current.description ?? null)) {
      changes.description = description.trim() || null;
    }
    if (deadline !== current.deadline) changes.deadline = deadline;

    let saved = current;
    if (Object.keys(changes).length > 0) {
      saved = await updateActionPlan(apiClient, current.id, changes);
    }
    if (
      picksResponsible &&
      responsibleId &&
      responsibleId !== current.responsible?.userInstitutionId
    ) {
      saved = await changeActionPlanResponsible(
        apiClient,
        current.id,
        responsibleId
      );
    }
    return saved;
  };

  const handleSubmit = async () => {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      if (plan) {
        const saved = await saveEdit(plan);
        addToast({
          title: 'Plano de ação atualizado',
          action: 'success',
          position: ACTION_PLAN_TOAST_POSITION,
        });
        onSaved(saved);
      } else {
        const created = await createActionPlan(apiClient, {
          title: title.trim(),
          description: description.trim() || null,
          deadline,
          origin,
          ...(picksResponsible &&
            responsibleId && { responsibleUserInstitutionId: responsibleId }),
          ...(schoolId && { schoolId }),
          ...(schoolGroupId && { schoolGroupId }),
        });
        addToast({
          title: 'Plano de ação criado!',
          description: 'Acesse a área de planos de ação para visualizar',
          action: 'success',
          position: ACTION_PLAN_TOAST_POSITION,
        });
        onSaved(created);
      }
    } catch (error) {
      addToast({
        title: plan
          ? 'Não foi possível salvar o plano'
          : 'Não foi possível criar o plano',
        description: getApiErrorMessage(error),
        action: 'warning',
        position: ACTION_PLAN_TOAST_POSITION,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="lg"
      title={plan ? 'Editar plano de ação' : 'Criar plano de ação'}
      footer={
        <>
          <Button
            variant="link"
            size="small"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            size="small"
            onClick={handleSubmit}
            disabled={saving || reachOptions.loading}
          >
            {plan ? 'Salvar' : 'Criar plano'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label="Título"
          variant="rounded"
          placeholder="Insira o título do plano"
          maxLength={ACTION_PLAN_LIMITS.TITLE}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          errorMessage={errors.title}
          data-testid="action-plan-title-input"
        />
        <TextArea
          label="Descrição"
          rows={4}
          placeholder="Insira a descrição do plano"
          maxLength={ACTION_PLAN_LIMITS.DESCRIPTION}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        {reachOptions.required && (
          <ReachField
            options={reachOptions}
            value={pickedReachId}
            onChange={(id) => {
              // Who may hold the plan changes with its school or NRE
              setPickedReachId(id);
              setResponsibleId('');
            }}
            errorMessage={errors.reach}
          />
        )}
        {picksResponsible && (
          <ResponsibleField
            key={`${schoolId ?? ''}:${schoolGroupId ?? ''}`}
            apiClient={apiClient}
            schoolId={schoolId}
            schoolGroupId={schoolGroupId}
            enabled={reachKnown}
            disabledPlaceholder={reachPlaceholder}
            allowSelf={!plan}
            current={plan?.responsible ?? null}
            value={responsibleId}
            onChange={setResponsibleId}
          />
        )}
        <DateTimeInput
          label="Prazo"
          showTime={false}
          date={deadline}
          onDateChange={setDeadline}
          errorMessage={errors.deadline}
          testId="action-plan-deadline"
        />
        <div className="flex flex-col gap-2">
          <Text size="sm" weight="bold" className="text-text-950">
            Origem
          </Text>
          <ActionPlanOriginBox
            origin={origin}
            onOpenOrigin={onOpenOrigin}
            canOpenOrigin={canOpenOrigin}
            layout="row"
          />
        </div>
      </div>
    </Modal>
  );
};
