import { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import Button from '../Button/Button';
import ChatbotInput from './ChatbotInput';

describe('ChatbotInput', () => {
  it('announces the disabled state only through the label when input is empty', () => {
    render(<ChatbotInput onSend={() => undefined} />);
    const sendButton = screen.getByRole('button', { name: /enviar mensagem/i });
    expect(sendButton).toHaveAttribute('data-disabled', 'true');
    // O estado desabilitado precisa ir só no rótulo: tanto o `disabled` nativo
    // quanto `aria-disabled` fazem o VoiceOver dizer "escurecido" (AE-2667).
    expect(sendButton).toHaveAccessibleName('Enviar mensagem, desabilitado');
    expect(sendButton).not.toHaveAttribute('disabled');
    expect(sendButton).not.toHaveAttribute('aria-disabled');
  });

  it('keeps the send button focusable while disabled', async () => {
    render(<ChatbotInput onSend={() => undefined} />);
    const sendButton = screen.getByRole('button', { name: /enviar mensagem/i });
    await userEvent.tab();
    await userEvent.tab();
    expect(sendButton).toHaveFocus();
  });

  it('enables the send button after typing non-whitespace', async () => {
    render(<ChatbotInput onSend={() => undefined} />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /mensagem para o assistente/i }),
      'hello'
    );
    const sendButton = screen.getByRole('button', { name: /enviar mensagem/i });
    expect(sendButton).toHaveAttribute('data-disabled', 'false');
    expect(sendButton).toHaveAccessibleName('Enviar mensagem');
  });

  it('hides the decorative send icon from screen readers', () => {
    render(<ChatbotInput onSend={() => undefined} />);
    expect(screen.getByTestId('phosphor-paper-plane-tilt')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
  });

  it('sends the trimmed text when Enter is pressed without Shift', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} />);
    const textarea = screen.getByRole('textbox', {
      name: /mensagem para o assistente/i,
    });
    await userEvent.type(textarea, '  olá  {Enter}');
    expect(onSend).toHaveBeenCalledWith('olá');
    expect(textarea).toHaveValue('');
  });

  it('does not send when Shift+Enter is pressed', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} />);
    const textarea = screen.getByRole('textbox', {
      name: /mensagem para o assistente/i,
    });
    await userEvent.type(textarea, 'linha 1{Shift>}{Enter}{/Shift}');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('sends when clicking the send button', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /mensagem para o assistente/i }),
      'oi'
    );
    await userEvent.click(
      screen.getByRole('button', { name: /enviar mensagem/i })
    );
    expect(onSend).toHaveBeenCalledWith('oi');
  });

  // O botão deixou de ser `disabled` nativo, então precisa continuar
  // acionável pelo teclado nos dois gatilhos padrão de um `<button>`.
  it.each([
    ['Enter', '{Enter}'],
    ['Espaço', ' '],
  ])('sends with %s while the send button is focused', async (_name, key) => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} />);
    await userEvent.type(
      screen.getByRole('textbox', { name: /mensagem para o assistente/i }),
      'oi'
    );
    screen.getByRole('button', { name: /enviar mensagem/i }).focus();
    await userEvent.keyboard(key);
    expect(onSend).toHaveBeenCalledWith('oi');
  });

  it('blocks submissions while disabled', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} disabled />);
    const textarea = screen.getByRole('textbox', {
      name: /mensagem para o assistente/i,
    });
    const sendButton = screen.getByRole('button', {
      name: /enviar mensagem/i,
    });
    expect(textarea).toBeDisabled();
    expect(sendButton).toHaveAttribute('data-disabled', 'true');
    expect(sendButton).toHaveAccessibleName('Enviar mensagem, desabilitado');

    // O botão desabilitado continua clicável e focável, então o clique
    // e as teclas de ativação chegam ao handler — a guarda do `submit` é o
    // que impede o envio.
    await userEvent.click(sendButton);
    sendButton.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    // userEvent.type on a disabled textarea is a no-op, but we still fire
    // the Enter key against it to exercise the handler's disabled guard.
    await userEvent.type(textarea, '{Enter}', { skipClick: true });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('renders the provided placeholder', () => {
    render(
      <ChatbotInput onSend={() => undefined} placeholder="placeholder custom" />
    );
    expect(
      screen.getByPlaceholderText('placeholder custom')
    ).toBeInTheDocument();
  });

  describe('filled by the host (AE-3409)', () => {
    it('shows the text it is given and reports every change, sending included', async () => {
      const onValueChange = jest.fn();
      const onSend = jest.fn();
      const { rerender } = render(
        <ChatbotInput
          onSend={onSend}
          value="Crie uma atividade"
          onValueChange={onValueChange}
        />
      );
      const field = screen.getByLabelText('Mensagem para o assistente');
      expect(field).toHaveValue('Crie uma atividade');

      await userEvent.type(field, '!');
      expect(onValueChange).toHaveBeenLastCalledWith('Crie uma atividade!');

      rerender(
        <ChatbotInput
          onSend={onSend}
          value="Crie uma prova"
          onValueChange={onValueChange}
        />
      );
      expect(field).toHaveValue('Crie uma prova');
      await userEvent.click(
        screen.getByRole('button', { name: 'Enviar mensagem' })
      );
      expect(onSend).toHaveBeenCalledWith('Crie uma prova');
      expect(onValueChange).toHaveBeenLastCalledWith('');
    });

    it('shows the idle action instead of sending while the field is empty', async () => {
      render(
        <ChatbotInput
          onSend={() => undefined}
          idleAction={<button type="button">Falar</button>}
        />
      );
      expect(screen.getByRole('button', { name: 'Falar' })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /enviar mensagem/i })
      ).not.toBeInTheDocument();

      await userEvent.type(
        screen.getByLabelText('Mensagem para o assistente'),
        'Oi'
      );
      expect(
        screen.queryByRole('button', { name: 'Falar' })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Enviar mensagem' })
      ).toBeInTheDocument();
    });

    it('keeps the disabled send button while blocked, even when empty', () => {
      render(
        <ChatbotInput
          onSend={() => undefined}
          disabled
          idleAction={<button type="button">Falar</button>}
        />
      );
      expect(
        screen.queryByRole('button', { name: 'Falar' })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Enviar mensagem, desabilitado' })
      ).toBeInTheDocument();
    });
  });
});

describe('ChatbotInput with dictation (AE-3411)', () => {
  class FakeRecognition extends EventTarget {
    static last: FakeRecognition;
    /** Words the browser delivers only after stop(), as Chrome may */
    static lastWords = '';
    /** A browser that never ends the session after stop() */
    static holdEnd = false;
    lang = '';
    continuous = false;
    interimResults = false;
    start = jest.fn();
    stop = jest.fn(() => {
      if (FakeRecognition.holdEnd) return;
      setTimeout(() => {
        if (FakeRecognition.lastWords) say(FakeRecognition.lastWords);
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
  const getUserMedia = jest.fn();

  beforeEach(() => {
    localStorage.clear();
    FakeRecognition.lastWords = '';
    FakeRecognition.holdEnd = false;
    speechWindow.webkitSpeechRecognition = FakeRecognition;
    getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [] });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
  });

  afterEach(() => {
    delete speechWindow.webkitSpeechRecognition;
  });

  function say(transcript: string) {
    const event = new Event('result');
    Object.defineProperty(event, 'results', { value: [[{ transcript }]] });
    FakeRecognition.last.dispatchEvent(event);
  }

  const field = () =>
    screen.getByRole('textbox', { name: /mensagem para o assistente/i });

  const record = async () => {
    await userEvent.click(
      screen.getByRole('button', { name: 'Ditar mensagem' })
    );
    await screen.findByTestId('dictation-recording-bar');
  };

  it('puts the transcript in the field without sending it', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} dictation />);
    expect(
      screen.queryByRole('button', { name: /enviar mensagem/i })
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Ditar mensagem' })
    );
    expect(await screen.findByTestId('dictation-recording-bar')).toBeVisible();
    expect(
      screen.getByText('Gravando áudio', { selector: '[aria-live]' })
    ).toBeInTheDocument();

    say('Crie uma atividade');
    await userEvent.click(
      screen.getByRole('button', { name: 'Parar gravação' })
    );

    expect(await screen.findByRole('textbox')).toHaveValue(
      'Crie uma atividade'
    );
    expect(FakeRecognition.last.abort).not.toHaveBeenCalled();
    expect(onSend).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Enviar mensagem' })
    ).toBeInTheDocument();
  });

  it('sends what was heard when send is tapped while recording', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} dictation />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Ditar mensagem' })
    );
    await screen.findByTestId('dictation-recording-bar');
    // Active as in the Figma, even before anything was heard
    const send = screen.getByRole('button', { name: 'Enviar mensagem' });
    expect(send).toHaveAttribute('data-disabled', 'false');

    say('Crie uma atividade');
    FakeRecognition.lastWords = 'Crie uma atividade sobre ecologia';
    await userEvent.click(send);

    // Waits for the last words before sending
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledWith('Crie uma atividade sobre ecologia')
    );
    expect(FakeRecognition.last.stop).toHaveBeenCalled();
    expect(await screen.findByRole('textbox')).toHaveValue('');
  });

  it('keeps the last words the browser delivers after stop', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} dictation />);
    await record();
    // Nothing arrived while speaking
    FakeRecognition.lastWords = 'Crie uma atividade sobre ecologia';
    await userEvent.click(
      screen.getByRole('button', { name: 'Parar gravação' })
    );
    expect(await screen.findByRole('textbox')).toHaveValue(
      'Crie uma atividade sobre ecologia'
    );
    expect(onSend).not.toHaveBeenCalled();
  });

  it('shows the stop busy while the last words arrive, and cancel still discards', async () => {
    FakeRecognition.holdEnd = true;
    render(<ChatbotInput onSend={() => undefined} dictation />);
    await record();
    say('Não serve');
    await userEvent.click(
      screen.getByRole('button', { name: 'Parar gravação' })
    );

    const stop = screen.getByRole('button', { name: 'Parar gravação' });
    expect(stop).toBeDisabled();
    expect(stop).toHaveAttribute('aria-busy', 'true');
    expect(
      screen.getByText('Transcrevendo o áudio', { selector: '[aria-live]' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Enviar mensagem, desabilitado' })
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Cancelar gravação' })
    );
    expect(field()).toHaveValue('');
    expect(FakeRecognition.last.abort).toHaveBeenCalled();
  });

  it('drops a voice send when the conversation changes before the last words', async () => {
    FakeRecognition.holdEnd = true;
    const onSend = jest.fn();
    const { rerender } = render(
      <ChatbotInput onSend={onSend} dictation sessionKey="c-old" />
    );
    await record();
    say('Pergunta da conversa antiga');
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar mensagem' })
    );
    const recognition = FakeRecognition.last;

    // "Nova conversa" while the browser is still finishing
    rerender(<ChatbotInput onSend={onSend} dictation sessionKey="new" />);
    act(() => {
      say('Pergunta da conversa antiga');
      recognition.dispatchEvent(new Event('end'));
    });

    expect(await screen.findByRole('textbox')).toHaveValue('');
    expect(recognition.abort).toHaveBeenCalled();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('leaves the microphone alone when the conversation changes while idle', async () => {
    const { rerender } = render(
      <ChatbotInput onSend={() => undefined} dictation sessionKey="new" />
    );
    await record();
    act(() => {
      const event = new Event('error');
      Object.defineProperty(event, 'error', { value: 'network' });
      FakeRecognition.last.dispatchEvent(event);
    });
    // The first answer gives the new conversation its id
    rerender(
      <ChatbotInput onSend={() => undefined} dictation sessionKey="c-1" />
    );
    expect(screen.getByTestId('dictation-unavailable')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Ditar mensagem' })
    ).not.toBeInTheDocument();
  });

  it('adds the transcript after what the host wrote meanwhile (controlled)', async () => {
    const changes: string[] = [];
    const Host = () => {
      const [value, setValue] = useState('');
      return (
        <>
          <Button onClick={() => setValue('Crie uma atividade')}>Chip</Button>
          <ChatbotInput
            onSend={() => undefined}
            value={value}
            onValueChange={(next) => {
              changes.push(next);
              setValue(next);
            }}
            dictation
          />
        </>
      );
    };
    render(<Host />);
    await record();
    // A suggestion chip fills the prompt while recording
    await userEvent.click(screen.getByRole('button', { name: 'Chip' }));
    FakeRecognition.lastWords = 'sobre ecologia';
    await userEvent.click(
      screen.getByRole('button', { name: 'Parar gravação' })
    );
    expect(await screen.findByRole('textbox')).toHaveValue(
      'Crie uma atividade sobre ecologia'
    );
    expect(changes).toEqual(['Crie uma atividade sobre ecologia']);
  });

  it('only stops when send is tapped before anything was heard', async () => {
    const onSend = jest.fn();
    render(<ChatbotInput onSend={onSend} dictation />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Ditar mensagem' })
    );
    await screen.findByTestId('dictation-recording-bar');
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar mensagem' })
    );
    expect(await screen.findByRole('textbox')).toHaveValue('');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('explains a blocked microphone and keeps the field', async () => {
    getUserMedia.mockRejectedValue(new DOMException('x', 'NotAllowedError'));
    render(<ChatbotInput onSend={() => undefined} dictation />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Ditar mensagem' })
    );
    expect(await screen.findByTestId('dictation-denied')).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: /mensagem para o assistente/i })
    ).toBeEnabled();
  });

  it('says so and keeps only send when the browser cannot transcribe', async () => {
    render(<ChatbotInput onSend={() => undefined} dictation />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Ditar mensagem' })
    );
    await screen.findByTestId('dictation-recording-bar');
    act(() => {
      const event = new Event('error');
      Object.defineProperty(event, 'error', { value: 'network' });
      FakeRecognition.last.dispatchEvent(event);
    });
    expect(screen.getByTestId('dictation-unavailable')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Ditar mensagem' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Enviar mensagem, desabilitado' })
    ).toBeInTheDocument();
  });

  it('keeps the send button without the API', () => {
    delete speechWindow.webkitSpeechRecognition;
    render(<ChatbotInput onSend={() => undefined} dictation />);
    expect(
      screen.queryByRole('button', { name: 'Ditar mensagem' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Enviar mensagem, desabilitado' })
    ).toBeInTheDocument();
  });
});
