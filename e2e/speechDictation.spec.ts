import { expect, test, type Page } from '@playwright/test';

/**
 * Voice dictation in the AI assistant's prompt (AE-3411), in the Ladle story
 * `AiAssistant > Com Ditado`. The browser's speech recognition is replaced by
 * a fake the test drives (`window.__speech.say(...)`); the microphone is
 * Chrome's fake device, accepted without a prompt, and the audio is muted.
 */

// The fake media flags are Chrome's
test.skip(({ browserName }) => browserName !== 'chromium');
test.use({
  permissions: ['microphone'],
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--mute-audio',
    ],
  },
});

type FakeSpeech = EventTarget & {
  aborted: boolean;
  stopped: boolean;
  /** Words delivered only after stop(), as Chrome may */
  lastWords: string;
  /** Keeps the session open after stop() until `finish()` */
  holdEnd: boolean;
  finish: () => void;
  say: (transcript: string) => void;
  fail: (error: string) => void;
};

declare global {
  interface Window {
    __speech?: FakeSpeech;
    __streams: MediaStream[];
  }
}

/** A fake `SpeechRecognition`, and a record of the microphone streams */
const installFakeSpeech = () => {
  class FakeSpeechRecognition extends EventTarget {
    lang = '';
    continuous = false;
    interimResults = false;
    aborted = false;
    stopped = false;
    lastWords = '';
    holdEnd = false;

    start() {
      window.__speech = this as unknown as FakeSpeech;
    }

    // Like the browser: the last result and `end` come a moment after
    stop() {
      this.stopped = true;
      if (!this.holdEnd) setTimeout(() => this.finish(), 200);
    }

    finish() {
      if (this.lastWords) this.say(this.lastWords);
      this.dispatchEvent(new Event('end'));
    }

    abort() {
      this.aborted = true;
    }

    say(transcript: string) {
      const event = new Event('result');
      const result = Object.assign([{ transcript, confidence: 1 }], {
        isFinal: true,
      });
      Object.defineProperty(event, 'results', { value: [result] });
      Object.defineProperty(event, 'resultIndex', { value: 0 });
      this.dispatchEvent(event);
    }

    fail(error: string) {
      const event = new Event('error');
      Object.defineProperty(event, 'error', { value: error });
      this.dispatchEvent(event);
    }
  }
  const speechWindow = window as unknown as Record<string, unknown>;
  speechWindow.SpeechRecognition = FakeSpeechRecognition;
  speechWindow.webkitSpeechRecognition = FakeSpeechRecognition;

  window.__streams = [];
  const getUserMedia = navigator.mediaDevices.getUserMedia.bind(
    navigator.mediaDevices
  );
  navigator.mediaDevices.getUserMedia = async (constraints) => {
    const stream = await getUserMedia(constraints);
    window.__streams.push(stream);
    return stream;
  };
};

const openPanel = async (page: Page, story = 'com-ditado') => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`?story=ai-assistant--${story}&mode=preview`);
  await page.getByRole('button', { name: 'Assistente', exact: true }).click();
};

const field = (page: Page) => page.getByLabel('Mensagem para o assistente');
const microphone = (page: Page) =>
  page.getByRole('button', { name: 'Ditar mensagem' });

/** Taps the microphone and waits for the recording bar */
const record = async (page: Page) => {
  await microphone(page).click();
  await expect(page.getByTestId('dictation-recording-bar')).toBeVisible();
  await page.waitForFunction(() => window.__speech !== undefined);
};

const say = (page: Page, transcript: string) =>
  page.evaluate((text) => window.__speech?.say(text), transcript);

/** Taps send while the browser still holds the last words, until `finish()` */
const sendHeld = async (page: Page, lastWords: string) => {
  await page.evaluate((text) => {
    if (window.__speech) {
      window.__speech.holdEnd = true;
      window.__speech.lastWords = text;
    }
  }, lastWords);
  await page
    .getByRole('button', { name: 'Enviar mensagem', exact: true })
    .click();
};

/** Whether every microphone track was stopped */
const microphoneReleased = (page: Page) =>
  page.evaluate(
    () =>
      window.__streams.length > 0 &&
      window.__streams.every((stream) =>
        stream.getTracks().every((track) => track.readyState === 'ended')
      )
  );

test.describe('dictation in the AI assistant', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(installFakeSpeech);
  });

  test('puts the transcript in the field and sends nothing', async ({
    page,
  }) => {
    await openPanel(page);
    await record(page);
    await expect(page.getByTestId('dictation-wave')).toHaveCount(17);
    await expect(field(page)).toHaveCount(0);

    await say(page, 'Crie uma atividade sobre seleção natural');
    await page.getByRole('button', { name: 'Parar gravação' }).click();

    await expect(field(page)).toHaveValue(
      'Crie uma atividade sobre seleção natural'
    );
    await expect(field(page)).toBeEditable();
    await expect(field(page)).toBeFocused();
    await expect(
      page.getByRole('button', { name: 'Enviar mensagem', exact: true })
    ).toBeVisible();
    // Still the welcome: no question went out
    await expect(page.getByText('Olá, Ana! Como posso ajudar?')).toBeVisible();
    await expect(page.getByTestId('dictation-recording-bar')).toHaveCount(0);
    expect(await microphoneReleased(page)).toBe(true);

    // The person edits it before sending
    await field(page).press('End');
    await field(page).pressSequentially(', com 10 questões');
    await expect(field(page)).toHaveValue(
      'Crie uma atividade sobre seleção natural, com 10 questões'
    );
  });

  test('keeps the last words the browser delivers after stop', async ({
    page,
  }) => {
    await openPanel(page);
    await record(page);
    // Nothing arrived while speaking: it all comes after stop()
    await page.evaluate(() => {
      if (window.__speech) window.__speech.lastWords = 'Crie uma atividade';
    });
    await page.getByRole('button', { name: 'Parar gravação' }).click();

    await expect(field(page)).toHaveValue('Crie uma atividade');
    expect(
      await page.evaluate(() => [
        window.__speech?.stopped,
        window.__speech?.aborted,
      ])
    ).toEqual([true, false]);
    await expect(page.getByText('Olá, Ana! Como posso ajudar?')).toBeVisible();
  });

  test('sends what was heard when send is tapped while recording', async ({
    page,
  }) => {
    await openPanel(page);
    await record(page);
    // As in the Figma: send stays active beside the bar
    const send = page.getByRole('button', {
      name: 'Enviar mensagem',
      exact: true,
    });
    await expect(send).toHaveAttribute('data-disabled', 'false');

    await say(page, 'Quais turmas foram pior');
    await page.evaluate(() => {
      if (window.__speech) {
        window.__speech.lastWords = 'Quais turmas foram pior no simulado?';
      }
    });
    await send.click();

    await expect(
      page.getByText('Quais turmas foram pior no simulado?')
    ).toBeVisible();
    await expect(field(page)).toHaveValue('');
    expect(await microphoneReleased(page)).toBe(true);
  });

  test('drops a voice send when the person opens another conversation meanwhile', async ({
    page,
  }) => {
    await openPanel(page);
    await page.getByRole('button', { name: 'Mostrar histórico' }).click();
    await page.getByRole('button', { name: /^Desempenho do 3º A/ }).click();
    await expect(
      page.getByText('Como está o desempenho do 3º A?')
    ).toBeVisible();

    await record(page);
    await sendHeld(page, 'Pergunta da conversa antiga');
    // The browser is still finishing when the person starts a new one
    await page.getByRole('button', { name: 'Nova conversa' }).click();
    await page.evaluate(() => window.__speech?.finish());

    await expect(page.getByText('Olá, Ana! Como posso ajudar?')).toBeVisible();
    await expect(page.getByText('Pergunta da conversa antiga')).toHaveCount(0);
    await expect(page.getByTestId('dictation-recording-bar')).toHaveCount(0);
    expect(await page.evaluate(() => window.__speech?.aborted)).toBe(true);
    expect(await microphoneReleased(page)).toBe(true);
  });

  test('drops a voice send when the person starts over before the first question', async ({
    page,
  }) => {
    await openPanel(page);
    await page.getByRole('button', { name: 'Mostrar histórico' }).click();
    await record(page);
    await sendHeld(page, 'Pergunta descartada');
    // Neither conversation has an id yet
    await page.getByRole('button', { name: 'Nova conversa' }).click();
    await page.evaluate(() => window.__speech?.finish());

    await expect(page.getByTestId('dictation-recording-bar')).toHaveCount(0);
    await expect(page.getByText('Olá, Ana! Como posso ajudar?')).toBeVisible();
    await expect(page.getByText('Pergunta descartada')).toHaveCount(0);
    await expect(field(page)).toHaveValue('');
    expect(await page.evaluate(() => window.__speech?.aborted)).toBe(true);
    expect(await microphoneReleased(page)).toBe(true);
  });

  test('throws the recording away on cancel', async ({ page }) => {
    await openPanel(page);
    await record(page);
    await say(page, 'Uma frase que não serve');
    await page.getByRole('button', { name: 'Cancelar gravação' }).click();

    await expect(field(page)).toHaveValue('');
    await expect(microphone(page)).toBeVisible();
    expect(await microphoneReleased(page)).toBe(true);
    expect(await page.evaluate(() => window.__speech?.aborted)).toBe(true);
  });

  test('explains how to allow a blocked microphone', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
    });
    await openPanel(page);
    await microphone(page).click();

    const message = page.getByTestId('dictation-denied');
    await expect(message).toBeVisible();
    await expect(message).toContainText('configurações do site');
    await expect(page.getByTestId('dictation-recording-bar')).toHaveCount(0);
    // The field still works by typing
    await field(page).fill('Digitando mesmo assim');
    await expect(field(page)).toHaveValue('Digitando mesmo assim');
  });

  test('hides the microphone for good where the browser cannot transcribe', async ({
    page,
  }) => {
    await openPanel(page);
    await record(page);
    // As Brave does: it has the API, but its speech service is blocked
    await page.evaluate(() => window.__speech?.fail('network'));

    await expect(page.getByTestId('dictation-unavailable')).toContainText(
      'Este navegador não consegue transcrever'
    );
    await expect(microphone(page)).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Enviar mensagem, desabilitado' })
    ).toBeVisible();
    expect(await microphoneReleased(page)).toBe(true);

    // The next time, the microphone is not even offered
    await page.reload();
    await page.getByRole('button', { name: 'Assistente', exact: true }).click();
    await expect(field(page)).toBeVisible();
    await expect(microphone(page)).toHaveCount(0);
    await expect(page.getByTestId('dictation-unavailable')).toHaveCount(0);
  });

  test('releases the microphone when the panel closes', async ({ page }) => {
    await openPanel(page);
    await record(page);
    expect(await microphoneReleased(page)).toBe(false);

    await page.getByRole('button', { name: 'Fechar assistente' }).click();
    await expect(page.getByTestId('ai-assistant-panel')).toHaveCount(0);
    await expect.poll(() => microphoneReleased(page)).toBe(true);
    expect(await page.evaluate(() => window.__speech?.aborted)).toBe(true);
  });

  test("keeps the reports' assistant as it was without the prop", async ({
    page,
  }) => {
    await openPanel(page, 'gestor');
    await expect(field(page)).toBeVisible();
    await expect(microphone(page)).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Enviar mensagem, desabilitado' })
    ).toBeVisible();
  });
});

test.describe('dictation in "Criar atividade"', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(installFakeSpeech);
  });

  test('dictates the request into the prompt without sending it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      '?story=activity-create-assistant--assistente&mode=preview'
    );
    await page.getByRole('button', { name: 'Criar com IA' }).click();
    await expect(page.getByLabel('Assistente de IA')).toBeVisible();

    await record(page);
    // A suggestion chip writes the prompt while recording
    await page.getByRole('button', { name: '10 questões' }).click();
    await page.evaluate(() => {
      if (window.__speech) window.__speech.lastWords = 'sobre ecologia';
    });
    await page.getByRole('button', { name: 'Parar gravação' }).click();

    await expect(field(page)).toHaveValue(/10 questões.*sobre ecologia$/);
    await expect(field(page)).toBeEditable();
    expect(await microphoneReleased(page)).toBe(true);
    const sent = await page.evaluate(
      () =>
        (
          window as unknown as {
            __activityAssistantLog: { messages: unknown[] };
          }
        ).__activityAssistantLog.messages.length
    );
    expect(sent).toBe(0);

    // Closing the panel mid-recording lets the microphone go
    await field(page).fill('');
    await record(page);
    await page.getByRole('button', { name: 'Fechar assistente' }).click();
    await expect.poll(() => microphoneReleased(page)).toBe(true);
  });
});

test('drops a voice request in "Criar atividade" when the person starts over', async ({
  page,
}) => {
  await page.addInitScript(installFakeSpeech);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('?story=activity-create-assistant--assistente&mode=preview');
  await page.getByRole('button', { name: 'Criar com IA' }).click();
  await page.getByRole('button', { name: 'Mostrar histórico' }).click();
  await record(page);
  await sendHeld(page, 'Pedido descartado');
  await page.getByRole('button', { name: 'Nova conversa' }).click();
  await page.evaluate(() => window.__speech?.finish());

  await expect(page.getByTestId('dictation-recording-bar')).toHaveCount(0);
  await expect(page.getByText('Pedido descartado')).toHaveCount(0);
  expect(await page.evaluate(() => window.__speech?.aborted)).toBe(true);
  expect(await microphoneReleased(page)).toBe(true);
});

test('hides the microphone where the browser has no speech recognition', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const speechWindow = window as unknown as Record<string, unknown>;
    delete speechWindow.SpeechRecognition;
    delete speechWindow.webkitSpeechRecognition;
  });
  await openPanel(page);
  await expect(field(page)).toBeVisible();
  await expect(microphone(page)).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Enviar mensagem, desabilitado' })
  ).toBeVisible();
});
