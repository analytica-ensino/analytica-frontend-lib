import type { BaseApiClient } from '../../types/api';
import {
  AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE,
  AI_ASSISTANT_FAILED_MESSAGE,
  getAiAssistantWeakTopicInsight,
  listAiAssistantConversations,
  sendAiAssistantQuestion,
  toAiAssistantMessage,
  toAiAssistantSendError,
} from './aiAssistantApi';

const makeApi = (data: unknown) => {
  const api = {
    get: jest.fn(async () => ({ data: { data } })),
    post: jest.fn(async () => ({ data: { data } })),
    patch: jest.fn(),
    delete: jest.fn(),
  };
  return api as unknown as BaseApiClient & typeof api;
};

const EXCHANGE = {
  conversationId: 'c-1',
  question: { id: 'q-1', content: 'Crie', createdAt: '2026-12-11T12:00:00Z' },
  answer: {
    id: 'a-1',
    content: 'Pronto',
    createdAt: '2026-12-11T12:00:01Z',
    activityProposal: { add: ['q-9'], replace: [] },
    themeSuggestions: null,
  },
  usage: {
    questionsUsed: 1,
    questionsLimit: 100,
    questionsRemaining: 99,
    renewsAt: '2027-01-01T03:00:00Z',
  },
};

describe('aiAssistantApi in "Criar atividade" (AE-3409)', () => {
  it('asks the reports as before when no context is given', async () => {
    const api = makeApi(EXCHANGE);
    await sendAiAssistantQuestion(api, 'Como vai?', null);
    expect(api.post).toHaveBeenCalledWith('/ai-assistant/messages', {
      question: 'Como vai?',
    });
  });

  it('sends the context and the activity on screen, and keeps the proposal', async () => {
    const api = makeApi(EXCHANGE);
    const activityState = {
      activityType: 'ATIVIDADE' as const,
      questionIds: ['q-1'],
      filters: { subjectId: ['s-1'] },
    };
    const exchange = await sendAiAssistantQuestion(api, 'Crie', 'c-1', {
      context: 'ACTIVITY_CREATE',
      activityState,
    });
    expect(api.post).toHaveBeenCalledWith('/ai-assistant/messages', {
      question: 'Crie',
      conversationId: 'c-1',
      context: 'ACTIVITY_CREATE',
      activityState,
    });
    expect(exchange.answer.activityProposal).toEqual({
      add: ['q-9'],
      replace: [],
    });
    expect(exchange.answer).not.toHaveProperty('themeSuggestions');
  });

  it('keeps the suggested topics of a saved message', () => {
    const themeSuggestions = {
      themeOptions: [{ id: 't-1', level: 'TOPIC', text: 'Frações' }],
      sources: [],
    };
    expect(
      toAiAssistantMessage({
        id: 'a-1',
        role: 'model',
        content: 'Sem dados',
        createdAt: '2026-12-11T12:00:00Z',
        themeSuggestions,
      }).themeSuggestions
    ).toEqual(themeSuggestions);
  });

  it('lists the conversations of a context', async () => {
    const api = makeApi({ conversations: [] });
    await listAiAssistantConversations(api, ' fra ', 'ACTIVITY_CREATE');
    expect(api.get).toHaveBeenCalledWith('/ai-assistant/conversations', {
      params: { page: 1, limit: 50, search: 'fra', context: 'ACTIVITY_CREATE' },
    });
  });

  it('falls back to the given message when the backend gives no reason', () => {
    expect(
      toAiAssistantSendError(
        { response: { status: 502, data: {} } },
        AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE
      ).message
    ).toBe(AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE);
    expect(
      toAiAssistantSendError(
        { response: { status: 500 } },
        AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE
      ).message
    ).toBe(AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE);
    expect(toAiAssistantSendError(new Error('x')).message).toBe(
      AI_ASSISTANT_FAILED_MESSAGE
    );
  });

  it('builds the insight card from the topic the students get most wrong (AE-3408)', async () => {
    const api = makeApi({
      topics: [
        {
          name: 'Frações',
          class: { name: 'A' },
          schoolYear: { name: '3º ano' },
        },
        {
          name: 'Razão',
          class: { name: 'B' },
          schoolYear: { name: '3º ano' },
        },
      ],
    });
    await expect(
      getAiAssistantWeakTopicInsight(api, ['s-1', 's-2'])
    ).resolves.toEqual({
      text: 'A turma A do 3º ano está com mais dificuldade em Frações.',
      topicName: 'Frações',
    });
    expect(api.get).toHaveBeenCalledWith('/performance/weak-topics', {
      params: { subjectIds: 's-1,s-2' },
    });
  });

  it('has no insight without a topic', async () => {
    const api = makeApi({ topics: [] });
    await expect(getAiAssistantWeakTopicInsight(api)).resolves.toBeNull();
    expect(api.get).toHaveBeenCalledWith('/performance/weak-topics', {
      params: {},
    });
    await expect(
      getAiAssistantWeakTopicInsight(makeApi(undefined))
    ).resolves.toBeNull();
  });
});
