import { act, renderHook, waitFor } from '@testing-library/react';
import {
  useActionPlan,
  useActionPlanAssignees,
  useActionPlanFilterOptions,
} from './useActionPlans';
import { apiError, fakeApi, fullPlan } from '../../testing/actionPlanDoubles';

describe('action plan hooks', () => {
  it('keeps no filter options when they fail to load', async () => {
    const api = fakeApi({});
    api.get.mockRejectedValueOnce(apiError(500));

    const { result } = renderHook(() =>
      useActionPlanFilterOptions(api, 'created')
    );

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(result.current).toEqual({ schools: [], responsibles: [] });
  });

  it('shows the plan even when its history fails, and keeps it on a failed reload', async () => {
    const api = fakeApi({
      '/action-plans/plan-1': fullPlan(),
    });

    const { result } = renderHook(() => useActionPlan(api, 'plan-1'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.plan?.id).toBe('plan-1');
    expect(result.current.history).toEqual([]);

    await act(() => result.current.reloadHistory());
    expect(result.current.history).toEqual([]);
  });

  it('asks nothing until enabled, and lists no one when the request fails', async () => {
    const api = fakeApi({});
    api.get.mockRejectedValueOnce(apiError(400));

    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) =>
        useActionPlanAssignees(api, { enabled, schoolId: 'school-a' }),
      { initialProps: { enabled: false } }
    );
    expect(api.get).not.toHaveBeenCalled();

    rerender({ enabled: true });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
      params: { schoolId: 'school-a' },
    });
    expect(result.current.assignees).toEqual([]);
  });

  it("asks for the caller's whole scope without a school or an NRE", async () => {
    const people = [
      {
        userInstitutionId: 'ui-general',
        name: 'Carla Lima',
        profile: 'GENERAL_MANAGER',
        school: null,
      },
    ];
    const api = fakeApi({ '/action-plans/assignees': people });

    const { result } = renderHook(() =>
      useActionPlanAssignees(api, { enabled: true })
    );

    await waitFor(() => expect(result.current.assignees).toEqual(people));
    expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
      params: {},
    });
  });

  it("asks for the NRE's managers on a plan of an NRE", async () => {
    const api = fakeApi({ '/action-plans/assignees': [] });

    const { result } = renderHook(() =>
      useActionPlanAssignees(api, { enabled: true, schoolGroupId: 'group-a' })
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.get).toHaveBeenCalledWith('/action-plans/assignees', {
      params: { schoolGroupId: 'group-a' },
    });
  });
});
