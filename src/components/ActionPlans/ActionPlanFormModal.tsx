import { useMemo, useState } from 'react';
import Modal from '../Modal/Modal';
import Button from '../Button/Button';
import Input from '../Input/Input';
import TextArea from '../TextArea/TextArea';
import Text from '../Text/Text';
import DateTimeInput from '../DateTimeInput/DateTimeInput';
import SearchSelect from '../SearchSelect/SearchSelect';
import useToastStore from '../Toast/utils/ToastStore';
import { getApiErrorMessage } from '../../utils/apiErrorMessage';
import { useProfileLabels } from '../../hooks/useProfileLabels';
import type { BaseApiClient } from '../../types/api';
import {
  ACTION_PLAN_LIMITS,
  type ActionPlan,
  type ActionPlanOrigin,
  type ActionPlanPerson,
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
} from './useActionPlans';

interface ActionPlanFormModalBaseProps {
  apiClient: BaseApiClient;
  /**
   * A manager picks the responsible among the managers who see the plan's
   * data, or leaves it to themself; a teacher is always the responsible, so
   * the field is not shown.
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
 * plan covers their whole scope and a teacher's goes to their school.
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
}

interface ResponsibleFieldProps {
  apiClient: BaseApiClient;
  schoolId?: string;
  schoolGroupId?: string;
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
  current,
  value,
  onChange,
}: Readonly<ResponsibleFieldProps>) => {
  const assignees = useActionPlanAssignees(apiClient, {
    enabled: true,
    schoolId,
    schoolGroupId,
  });
  const { getProfileLabel } = useProfileLabels({ apiClient });

  // The current responsible stays selectable even outside the first page
  const options = useMemo(() => {
    const people = assignees.assignees.map((person) => ({
      value: person.userInstitutionId,
      label: `${person.name} · ${getProfileLabel(person.profile)}`,
    }));
    if (current && !people.some((o) => o.value === current.userInstitutionId)) {
      people.unshift({
        value: current.userInstitutionId,
        label: current.name,
      });
    }
    return people;
  }, [assignees.assignees, current, getProfileLabel]);

  return (
    <SearchSelect
      label="Responsável"
      placeholder="Selecione o responsável"
      searchPlaceholder="Buscar pelo nome"
      options={options}
      value={value}
      onValueChange={onChange}
      onSearch={assignees.search}
      loading={assignees.loading}
      filterLocally={false}
      variant="rounded"
      emptyText="Ninguém encontrado"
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
  const schoolId =
    props.mode === 'edit' ? props.plan.school?.id : props.schoolId;
  const schoolGroupId =
    props.mode === 'edit' ? props.plan.schoolGroup?.id : props.schoolGroupId;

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
      isManager &&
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
          ...(isManager &&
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
          <Button size="small" onClick={handleSubmit} disabled={saving}>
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
        {isManager && (
          <ResponsibleField
            apiClient={apiClient}
            schoolId={schoolId}
            schoolGroupId={schoolGroupId}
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
