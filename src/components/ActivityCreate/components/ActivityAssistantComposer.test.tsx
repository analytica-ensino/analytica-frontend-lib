import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import type { BaseApiClient } from '../../../types/api';
import type { ActivityFiltersLabels } from '../../../types/activityFilters';
import type { AiAssistantComposerState } from '../../AiAssistant/AiAssistantPanel';
import { ActivityAssistantComposer } from './ActivityAssistantComposer';

const TOPIC = {
  name: 'Frações',
  class: { name: 'A' },
  schoolYear: { name: '3º ano' },
};

const makeApi = (get: jest.Mock = jest.fn()) =>
  ({
    get,
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  }) as unknown as BaseApiClient;

const withTopics = (topics: unknown[]) =>
  jest.fn(async () => ({ data: { data: { topics } } }));

const labels = (
  overrides: Partial<ActivityFiltersLabels> = {}
): ActivityFiltersLabels => ({
  types: [],
  banks: [],
  years: [],
  subjects: [],
  topics: [],
  subtopics: [],
  contents: [],
  ...overrides,
});

const state = (
  overrides: Partial<AiAssistantComposerState> = {}
): AiAssistantComposerState => ({
  disabled: false,
  isNewConversation: true,
  send: jest.fn(),
  ...overrides,
});

const field = () => screen.getByLabelText('Mensagem para o assistente');

describe('ActivityAssistantComposer (AE-3409)', () => {
  it('writes the prompt from the chips and sends it as edited', async () => {
    const send = jest.fn();
    render(
      <ActivityAssistantComposer
        apiClient={makeApi(withTopics([]))}
        state={state({ send })}
        isExam
        filterLabels={null}
        subjectIds={[]}
      />
    );
    expect(field()).toHaveAttribute(
      'placeholder',
      expect.stringMatching(/^Descreva a prova que quer criar/)
    );
    const count = screen.getByRole('button', { name: '10 questões' });
    await userEvent.click(count);
    expect(count).toHaveAttribute('aria-pressed', 'true');
    expect(field()).toHaveValue('Crie uma prova com 10 questões.');

    await userEvent.click(count);
    expect(count).toHaveAttribute('aria-pressed', 'false');
    expect(field()).toHaveValue('');

    await userEvent.click(screen.getByRole('button', { name: 'Enem' }));
    await userEvent.type(field(), ' Fáceis.{Enter}');
    expect(send).toHaveBeenCalledWith(
      'Crie uma prova com questões da banca ENEM. Fáceis.'
    );
  });

  it('writes what is picked in the filter from then on, never over typed text', async () => {
    const api = makeApi(withTopics([]));
    const { rerender } = render(
      <ActivityAssistantComposer
        apiClient={api}
        state={state()}
        isExam={false}
        filterLabels={labels({ subjects: ['Biologia'] })}
        subjectIds={['s-1']}
      />
    );
    // Already selected when the panel opened: not news
    expect(field()).toHaveValue('');

    rerender(
      <ActivityAssistantComposer
        apiClient={api}
        state={state()}
        isExam={false}
        filterLabels={labels({ subjects: ['Biologia'], topics: ['Evolução'] })}
        subjectIds={['s-1']}
      />
    );
    expect(field()).toHaveValue('Crie uma atividade sobre Evolução.');

    await userEvent.clear(field());
    await userEvent.type(field(), 'Minha atividade');
    rerender(
      <ActivityAssistantComposer
        apiClient={api}
        state={state()}
        isExam={false}
        filterLabels={labels({ subjects: ['Biologia'], topics: ['Genética'] })}
        subjectIds={['s-1']}
      />
    );
    expect(field()).toHaveValue('Minha atividade');
  });

  it('fills the prompt with the insight topic and hides the card', async () => {
    const get = withTopics([TOPIC]);
    render(
      <ActivityAssistantComposer
        apiClient={makeApi(get)}
        state={state()}
        isExam={false}
        filterLabels={null}
        subjectIds={['s-1', 's-2']}
      />
    );
    const insight = await screen.findByTestId('activity-assistant-insight');
    expect(insight).toHaveTextContent(
      'A turma A do 3º ano está com mais dificuldade em Frações.'
    );
    expect(get).toHaveBeenCalledWith('/performance/weak-topics', {
      params: { subjectIds: 's-1,s-2' },
    });

    await userEvent.click(insight);
    expect(field()).toHaveValue('Crie uma atividade sobre Frações.');
    expect(
      screen.queryByTestId('activity-assistant-insight')
    ).not.toBeInTheDocument();
  });

  it('shows no insight when it cannot be read', async () => {
    const get = jest.fn(async () => {
      throw new Error('offline');
    });
    render(
      <ActivityAssistantComposer
        apiClient={makeApi(get)}
        state={state()}
        isExam={false}
        filterLabels={null}
        subjectIds={[]}
      />
    );
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(
      screen.queryByTestId('activity-assistant-insight')
    ).not.toBeInTheDocument();
  });

  it('swaps the microphone for the send button while there is text', async () => {
    render(
      <ActivityAssistantComposer
        apiClient={makeApi(withTopics([]))}
        state={state()}
        isExam={false}
        filterLabels={null}
        subjectIds={[]}
        voiceButton={<button type="button">Falar o pedido</button>}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Falar o pedido' })
    ).toBeInTheDocument();
    await userEvent.type(field(), 'Oi');
    expect(
      screen.queryByRole('button', { name: 'Falar o pedido' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Enviar mensagem' })
    ).toBeInTheDocument();
  });

  it('leaves the chips, the insight and the filter out of a conversation under way', async () => {
    const get = withTopics([TOPIC]);
    const api = makeApi(get);
    const { rerender } = render(
      <ActivityAssistantComposer
        apiClient={api}
        state={state({ isNewConversation: false })}
        isExam={false}
        filterLabels={labels()}
        subjectIds={[]}
      />
    );
    rerender(
      <ActivityAssistantComposer
        apiClient={api}
        state={state({ isNewConversation: false })}
        isExam={false}
        filterLabels={labels({ subjects: ['Biologia'] })}
        subjectIds={[]}
      />
    );
    expect(field()).toHaveValue('');
    expect(
      screen.queryByRole('button', { name: '10 questões' })
    ).not.toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
  });
});

describe('ActivityAssistantComposer with dictation (AE-3411)', () => {
  class FakeRecognition extends EventTarget {
    static last: FakeRecognition;
    lang = '';
    continuous = false;
    interimResults = false;
    start = jest.fn();
    stop = jest.fn(() => {
      setTimeout(() => {
        const event = new Event('result');
        Object.defineProperty(event, 'results', {
          value: [[{ transcript: 'sobre ecologia' }]],
        });
        this.dispatchEvent(event);
        this.dispatchEvent(new Event('end'));
      }, 0);
    });
    abort = jest.fn();

    constructor() {
      super();
      FakeRecognition.last = this;
    }
  }

  const speechWindow = window as unknown as Record<string, unknown>;

  beforeEach(() => {
    localStorage.clear();
    speechWindow.webkitSpeechRecognition = FakeRecognition;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: jest.fn(async () => ({ getTracks: () => [] })) },
    });
  });

  afterEach(() => {
    delete speechWindow.webkitSpeechRecognition;
  });

  it('dictates into the prompt, after a chip picked meanwhile, without sending', async () => {
    const send = jest.fn();
    render(
      <ActivityAssistantComposer
        apiClient={makeApi(withTopics([]))}
        state={state({ send })}
        isExam={false}
        filterLabels={null}
        subjectIds={[]}
        dictation
      />
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Ditar mensagem' })
    );
    await screen.findByTestId('dictation-recording-bar');
    // A chip writes the prompt while recording
    await userEvent.click(screen.getByRole('button', { name: '10 questões' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Parar gravação' })
    );

    await waitFor(() =>
      expect(field()).toHaveValue(
        'Crie uma atividade com 10 questões. sobre ecologia'
      )
    );
    expect(send).not.toHaveBeenCalled();
  });
});
