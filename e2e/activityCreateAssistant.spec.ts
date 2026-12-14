import { expect, test, type Page } from '@playwright/test';

/**
 * "Criar atividade" with the AI assistant, in the Ladle stories
 * `ActivityCreateAssistant > *`: the panel (AE-3409) and the answers applied
 * to the preview (AE-3410). The stories' fake backend logs every request in
 * `window.__activityAssistantLog`.
 */

interface AssistantLog {
  messages: {
    question: string;
    context?: string;
    activityState?: {
      activityType: string;
      draftId?: string;
      questionIds: string[];
      filters: Record<string, string[]>;
    };
  }[];
  conversationQueries: Record<string, unknown>[];
  drafts: { method: string; questionIds?: string[] }[];
  activities: string[];
  feedback: { url: string; body: unknown }[];
  bankSearches: string[][];
}

const STATEMENTS = {
  q1: 'Seleção natural: por que as bactérias ficam resistentes?',
  q2: 'Darwin e as aves de Galápagos: o que os bicos mostram?',
  q3: 'Mariposas de Manchester: o que mudou na população?',
  q4: 'Camuflagem: vantagem individual ou da população?',
};

const openStory = async (
  page: Page,
  story: string,
  viewport = { width: 1440, height: 900 }
) => {
  await page.setViewportSize(viewport);
  await page.goto(`?story=activity-create-assistant--${story}&mode=preview`);
};

const openPanel = async (page: Page, story = 'assistente') => {
  await openStory(page, story);
  await page.getByRole('button', { name: 'Criar com IA' }).click();
  await expect(page.getByLabel('Assistente de IA')).toBeVisible();
};

const prompt = (page: Page) => page.getByLabel('Mensagem para o assistente');

const ask = async (page: Page, question: string) => {
  await prompt(page).fill(question);
  await prompt(page).press('Enter');
};

const readLog = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __activityAssistantLog: AssistantLog })
        .__activityAssistantLog
  );

const previewList = (page: Page) => page.getByTestId('questions-list');

/** How the fake `/questions/by-ids` of the story answers */
interface BankControl {
  hold?: Promise<unknown>;
  fail?: boolean;
  missing?: string[];
}

type BankWindow = {
  __activityAssistantBank?: BankControl;
  __releaseBank?: () => void;
};

/** Holds the search of the proposed questions until `releaseBank` */
const holdBank = (page: Page) =>
  page.evaluate(() => {
    const win = window as unknown as BankWindow;
    win.__activityAssistantBank = {
      hold: new Promise<void>((resolve) => {
        win.__releaseBank = resolve;
      }),
    };
  });

const releaseBank = (page: Page) =>
  page.evaluate(() => (window as unknown as BankWindow).__releaseBank?.());

const setBank = (page: Page, control: Omit<BankControl, 'hold'>) =>
  page.evaluate((value) => {
    (window as unknown as BankWindow).__activityAssistantBank = value;
  }, control);

/** Ticks a subject in the filter popover (its checkbox is visually hidden) */
const pickSubject = async (page: Page, subject: string) => {
  await page.getByText(subject, { exact: true }).click();
  await expect(page.getByRole('checkbox', { name: subject })).toBeChecked();
};

test.describe('the assistant panel in "Criar atividade" (AE-3409)', () => {
  test('hides "Criar com IA" with the flag off', async ({ page }) => {
    await openStory(page, 'desligado');
    await expect(page.getByText('Prévia da atividade')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Criar com IA' })
    ).toHaveCount(0);
    await expect(
      page.getByText(
        'Crie uma atividade customizada adicionando questões manualmente ou automaticamente.'
      )
    ).toBeVisible();
    await expect(
      page.getByText(
        'Utilize a coluna ao lado para adicionar questões à atividade.'
      )
    ).toBeVisible();
  });

  test('turns the page into tabs while the panel is open and back once closed', async ({
    page,
  }) => {
    await openStory(page, 'assistente');
    await expect(
      page.getByText(
        'Crie uma atividade customizada adicionando questões manualmente, automaticamente, ou com IA.'
      )
    ).toBeVisible();
    await expect(
      page.getByText(
        'Utilize o filtro de questões ou o assistente de IA para adicionar questões à atividade.'
      )
    ).toBeVisible();
    const filterColumn = page.getByRole('button', { name: 'Filtrar' });
    const filterButton = page.getByRole('button', {
      name: 'Filtro de questões',
    });
    await expect(filterColumn).toBeVisible();
    await expect(filterButton).toHaveCount(0);

    await page.getByRole('button', { name: 'Criar com IA' }).click();
    await expect(page.getByLabel('Assistente de IA')).toBeVisible();
    await expect(filterButton).toBeVisible();
    await expect(filterColumn).toHaveCount(0);
    await expect(page.getByText('Banco de questões').first()).toBeVisible();
    await expect(page.getByText('Prévia da atividade').first()).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Criar com IA' })
    ).toHaveCount(0);

    await page.getByRole('button', { name: 'Fechar assistente' }).click();
    await expect(page.getByLabel('Assistente de IA')).toHaveCount(0);
    await expect(filterColumn).toBeVisible();
    await expect(filterButton).toHaveCount(0);
  });

  test('greets the teacher with the questions left and the activity text', async ({
    page,
  }) => {
    await openPanel(page);
    await expect(page.getByText('Olá, Ana! Como posso ajudar?')).toBeVisible();
    await expect(page.getByText('Você tem 97 perguntas')).toBeVisible();
    await expect(
      page.getByText(
        'Crie atividades para os estudantes. Especifique que tipo de atividade quer e o assistente irá criar a atividade para você.'
      )
    ).toBeVisible();
  });

  test('fills the prompt from the chips and from the filter, and keeps what was typed', async ({
    page,
  }) => {
    await openPanel(page);
    await page.getByRole('button', { name: '10 questões' }).click();
    await expect(prompt(page)).toHaveValue(
      'Crie uma atividade com 10 questões.'
    );
    await expect(
      page.getByRole('button', { name: '10 questões' })
    ).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Filtro de questões' }).click();
    await pickSubject(page, 'Biologia');
    await expect(prompt(page)).toHaveValue(
      'Crie uma atividade sobre Biologia, com 10 questões.'
    );
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Enem' }).click();
    await expect(prompt(page)).toHaveValue(
      'Crie uma atividade sobre Biologia, com 10 questões da banca ENEM.'
    );

    // Typed by hand: the chips no longer overwrite it
    await prompt(page).fill('Crie uma atividade sobre fotossíntese.');
    await page.getByRole('button', { name: 'Enem' }).click();
    await expect(prompt(page)).toHaveValue(
      'Crie uma atividade sobre fotossíntese.'
    );
  });

  test('fills the prompt with the topic of the insight card', async ({
    page,
  }) => {
    await openPanel(page);
    const insight = page.getByTestId('activity-assistant-insight');
    await expect(insight).toContainText(
      'A turma A do 3º ano está com mais dificuldade em adaptação individual e evolução populacional.'
    );
    await insight.click();
    await expect(prompt(page)).toHaveValue(
      'Crie uma atividade sobre adaptação individual e evolução populacional.'
    );
    await expect(insight).toHaveCount(0);
    // Filled, not sent
    expect((await readLog(page)).messages).toHaveLength(0);
  });

  test('swaps the microphone for the send button while there is text', async ({
    page,
  }) => {
    await openStory(page, 'caixa-com-microfone', { width: 900, height: 500 });
    const microphone = page.getByRole('button', { name: 'Falar o pedido' });
    const send = page.getByRole('button', { name: 'Enviar mensagem' });
    await expect(microphone).toBeVisible();
    await expect(send).toHaveCount(0);

    await prompt(page).fill('Crie uma atividade sobre ecologia.');
    await expect(send).toBeVisible();
    await expect(microphone).toHaveCount(0);

    await prompt(page).fill('');
    await expect(microphone).toBeVisible();
    await expect(send).toHaveCount(0);
  });

  test('sends the context and the activity on screen with every question', async ({
    page,
  }) => {
    await openPanel(page);
    await page.getByRole('button', { name: 'Filtro de questões' }).click();
    await pickSubject(page, 'Biologia');
    await page.keyboard.press('Escape');

    await ask(page, 'Crie uma atividade sobre seleção natural.');
    await expect(page.getByTestId('ai-assistant-activity-added')).toBeVisible();
    const [first] = (await readLog(page)).messages;
    expect(first).toEqual({
      question: 'Crie uma atividade sobre seleção natural.',
      context: 'ACTIVITY_CREATE',
      activityState: {
        activityType: 'ATIVIDADE',
        questionIds: [],
        filters: { subjectId: ['biologia'] },
      },
    });

    // Once saved, the next question carries the draft and the preview
    await expect(page.getByText(/Rascunho salvo às/)).toBeVisible();
    await page
      .getByRole('button', { name: 'Questões com mais contexto' })
      .click();
    await expect(page.getByTestId('ai-assistant-activity-added')).toHaveCount(
      2
    );
    const second = (await readLog(page)).messages[1];
    expect(second.activityState).toEqual({
      activityType: 'ATIVIDADE',
      draftId: 'draft-1',
      questionIds: ['q-1', 'q-2', 'q-3'],
      filters: { subjectId: ['biologia'] },
    });
  });

  test('lists only the conversations of "Criar atividade" in the history', async ({
    page,
  }) => {
    await openPanel(page);
    await page.getByRole('button', { name: 'Mostrar histórico' }).click();
    await expect(
      page.getByText('Atividade sobre seleção natural')
    ).toBeVisible();
    await expect(page.getByText('Desempenho do 3º A')).toHaveCount(0);
    const { conversationQueries } = await readLog(page);
    expect(conversationQueries.at(-1)).toMatchObject({
      context: 'ACTIVITY_CREATE',
    });
  });

  test('shows the activity loading messages while the answer is on its way', async ({
    page,
  }) => {
    await openPanel(page);
    await ask(page, 'Crie uma atividade sobre seleção natural.');
    await expect(page.getByText('Procurando questões...')).toBeVisible();
  });
});

test.describe('answers applied to the preview (AE-3410)', () => {
  test('puts the questions in the preview and the saved draft, and sends nothing', async ({
    page,
  }) => {
    await openPanel(page);
    await ask(page, 'Crie uma atividade sobre seleção natural.');

    const added = page.getByTestId('ai-assistant-activity-added');
    await expect(added).toContainText(
      'As questões foram adicionadas à atividade!'
    );
    await expect(added).toContainText(
      'Gostaria de fazer algum ajuste nas questões?'
    );
    // The preview tab takes the page
    await expect(page.getByText('3 questões adicionadas')).toBeVisible();
    await expect(previewList(page)).toContainText(STATEMENTS.q1);
    await expect(previewList(page)).toContainText(STATEMENTS.q3);

    await expect(page.getByText(/Rascunho salvo às/)).toBeVisible();
    const log = await readLog(page);
    expect(log.drafts.at(-1)?.questionIds).toEqual(['q-1', 'q-2', 'q-3']);
    expect(log.activities).toEqual([]);
  });

  test('swaps question 3 in its place and keeps the others', async ({
    page,
  }) => {
    await openPanel(page);
    await ask(page, 'Crie uma atividade sobre seleção natural.');
    await expect(page.getByText('3 questões adicionadas')).toBeVisible();

    const swap = page.getByRole('button', { name: 'Trocar questão' });
    await swap.click();
    await expect(
      page.getByText('Qual questão gostaria de trocar?')
    ).toBeVisible();
    // Spent: picked and no longer clickable
    await expect(swap).toHaveAttribute('aria-pressed', 'true');
    await expect(swap).toBeDisabled();

    await ask(page, 'Questão 3');
    await expect(
      page.getByTestId('ai-assistant-activity-replaced')
    ).toContainText('A questão foi alterada na atividade!');
    const cards = previewList(page).locator(':scope > *');
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0)).toContainText(STATEMENTS.q1);
    await expect(cards.nth(1)).toContainText(STATEMENTS.q2);
    await expect(cards.nth(2)).toContainText(STATEMENTS.q4);
    await expect(previewList(page)).not.toContainText(STATEMENTS.q3);

    await expect
      .poll(async () => (await readLog(page)).drafts.at(-1)?.questionIds)
      .toEqual(['q-1', 'q-2', 'q-4']);
  });

  test('takes the alternative of an answer without enough data with "Sim"', async ({
    page,
  }) => {
    await openPanel(page);
    await ask(page, 'Crie uma atividade sobre fungos do ENEM.');
    const notice = page.getByTestId('ai-assistant-insufficient-data');
    await expect(notice).toContainText('Não encontrei dados suficientes');
    await expect(notice).toContainText('Gostaria de trocar a banca?');

    await notice.getByRole('button', { name: 'Sim', exact: true }).click();
    await expect(
      page.getByText('Certo, criei a atividade com questões da Analytica.')
    ).toBeVisible();
    await expect(page.getByText('3 questões adicionadas')).toBeVisible();
    expect((await readLog(page)).messages.at(-1)?.question).toBe('Sim');
  });

  test('sends the topics picked together, with their sources and the rating', async ({
    page,
  }) => {
    await openPanel(page);
    // The screen's own filters: the topics replace the subject, not the type
    await page.getByRole('button', { name: 'Filtro de questões' }).click();
    await pickSubject(page, 'Biologia');
    await page.getByRole('button', { name: 'Alternativa' }).click();
    await page.keyboard.press('Escape');
    await ask(page, 'Crie uma atividade sobre evolução.');
    const themes = page.getByTestId('ai-assistant-themes');
    await expect(themes).toBeVisible();
    await expect(
      page.getByText(
        'Resposta gerada por IA. Revise as informações antes de usar.'
      )
    ).toBeVisible();

    const sources = page.getByRole('button', { name: 'Fontes usadas' });
    await expect(sources).toHaveAttribute('aria-expanded', 'false');
    await sources.click();
    const table = page.getByRole('table');
    await expect(table.getByRole('columnheader')).toHaveText([
      'Dado',
      'Atividade',
      'Dados consultados em',
    ]);
    await expect(table).toContainText(
      '20 estudantes erraram questões sobre Seleção natural'
    );
    await expect(table).toContainText(
      'Atividade de evolução, Simulado de dezembro'
    );

    await page.getByRole('button', { name: 'Resposta útil' }).click();
    await expect(
      page.getByRole('button', { name: 'Resposta útil' })
    ).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(async () => (await readLog(page)).feedback)
      .toEqual([
        {
          url: '/ai-assistant/messages/a-msg-1/feedback',
          body: { feedback: 'helpful' },
        },
      ]);

    await themes.getByRole('button', { name: 'Seleção natural' }).click();
    await themes.getByRole('button', { name: 'Frações', exact: true }).click();
    // A content inside "Frações" adds nothing: the whole topic is picked
    await themes.getByRole('button', { name: 'Soma de frações' }).click();
    await themes
      .getByRole('button', { name: 'Crie com temas selecionados' })
      .click();
    await expect(page.getByText('3 questões adicionadas')).toBeVisible();

    // The filters of the topics (#1073) take the place of the subject and
    // topic levels; the question type picked on screen stays
    const [first, second] = (await readLog(page)).messages;
    expect(second.question).toBe(
      'Crie com temas selecionados: Seleção natural, Frações e Soma de frações.'
    );
    const { subjectId, ...screenRest } = first.activityState?.filters ?? {};
    expect(subjectId).toEqual(['biologia']);
    expect(screenRest.questionType).toEqual(['ALTERNATIVA']);
    expect(second.activityState?.filters).toEqual({
      ...screenRest,
      subjectId: ['biologia', 'matematica'],
      topicId: ['tema-selecao', 'tema-fracoes'],
    });
    // Answered: the topics sent stay selected
    await expect(
      themes.getByRole('button', { name: 'Frações', exact: true })
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      themes.getByRole('button', { name: 'Genética de populações' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  test('asks the same question again from the error card', async ({ page }) => {
    await openPanel(page, 'falha-na-primeira-pergunta');
    await ask(page, 'Crie uma atividade sobre seleção natural.');

    const card = page.getByTestId('ai-assistant-answer-error');
    await expect(card).toContainText('Não foi possível gerar a atividade');
    await expect(card).toContainText(
      'Houve uma instabilidade ao consultar o banco de questões. Nenhuma pergunta foi descontada.'
    );
    await card.getByRole('button', { name: 'Tentar novamente' }).click();

    await expect(page.getByTestId('ai-assistant-activity-added')).toBeVisible();
    await expect(card).toHaveCount(0);
    const questions = (await readLog(page)).messages.map((m) => m.question);
    expect(questions).toEqual([
      'Crie uma atividade sobre seleção natural.',
      'Crie uma atividade sobre seleção natural.',
    ]);
  });

  test('asks for an adjustment over the preview edited by hand', async ({
    page,
  }) => {
    await openPanel(page);
    await ask(page, 'Crie uma atividade sobre seleção natural.');
    await expect(page.getByText('3 questões adicionadas')).toBeVisible();

    await page
      .getByRole('button', { name: 'Remover questão 2', exact: true })
      .click();
    await expect(page.getByText('2 questões adicionadas')).toBeVisible();

    await page.getByRole('button', { name: 'Questões mais difíceis' }).click();
    await expect(page.getByTestId('ai-assistant-activity-added')).toHaveCount(
      2
    );
    const last = (await readLog(page)).messages.at(-1);
    expect(last?.question).toBe('Questões mais difíceis');
    expect(last?.activityState?.questionIds).toEqual(['q-1', 'q-3']);
  });
});

test.describe('a slow or failing search of the proposed questions (AE-3410)', () => {
  test('waits for the questions before showing the result and taking another question', async ({
    page,
  }) => {
    await openPanel(page);
    await holdBank(page);
    await ask(page, 'Crie uma atividade sobre seleção natural.');

    // The answer came, but its questions are still on their way
    await expect
      .poll(async () => (await readLog(page)).bankSearches)
      .toEqual([['q-1', 'q-2', 'q-3']]);
    await expect(page.getByTestId('ai-assistant-loading')).toBeVisible();
    await expect(prompt(page)).toBeDisabled();
    await expect(page.getByTestId('ai-assistant-activity-added')).toHaveCount(
      0
    );
    await expect(
      page.getByRole('button', { name: 'Questões com mais contexto' })
    ).toHaveCount(0);

    await releaseBank(page);
    await expect(page.getByTestId('ai-assistant-activity-added')).toBeVisible();
    await expect(page.getByText('3 questões adicionadas')).toBeVisible();

    await page
      .getByRole('button', { name: 'Questões com mais contexto' })
      .click();
    await expect(page.getByTestId('ai-assistant-activity-added')).toHaveCount(
      2
    );
    const adjustment = (await readLog(page)).messages.at(-1);
    expect(adjustment?.question).toBe('Questões com mais contexto');
    expect(adjustment?.activityState?.questionIds).toEqual([
      'q-1',
      'q-2',
      'q-3',
    ]);
  });

  test('announces no result when the questions cannot be loaded', async ({
    page,
  }) => {
    await openPanel(page);
    await setBank(page, { fail: true });
    await ask(page, 'Crie uma atividade sobre seleção natural.');

    await expect(
      page.getByText('Não foi possível colocar as questões na atividade')
    ).toBeVisible();
    await expect(
      page.getByText('Montei a atividade com 3 questões sobre o tema pedido.')
    ).toBeVisible();
    await expect(page.getByTestId('ai-assistant-activity-added')).toHaveCount(
      0
    );
    await expect(prompt(page)).toBeEnabled();
    expect((await readLog(page)).drafts).toEqual([]);
  });

  test('tells only the questions that entered the preview', async ({
    page,
  }) => {
    await openPanel(page);
    await setBank(page, { missing: ['q-2', 'q-3'] });
    await ask(page, 'Crie uma atividade sobre seleção natural.');

    await expect(page.getByTestId('ai-assistant-activity-added')).toContainText(
      'A questão foi adicionada à atividade!'
    );
    await expect(page.getByText('1 questão adicionada')).toBeVisible();
    await expect(previewList(page)).toContainText(STATEMENTS.q1);
    await expect(previewList(page)).not.toContainText(STATEMENTS.q2);
  });

  test('tells the proposal of a reopened conversation as a suggestion', async ({
    page,
  }) => {
    await openPanel(page);
    await setBank(page, { missing: ['q-1', 'q-2', 'q-3'] });
    await ask(page, 'Crie uma atividade sobre seleção natural.');
    await expect(
      page.getByText('Não foi possível colocar as questões na atividade')
    ).toBeVisible();
    await expect(page.getByTestId('ai-assistant-activity-added')).toHaveCount(
      0
    );

    // The backend kept the proposal as the model made it
    await page.getByRole('button', { name: 'Mostrar histórico' }).click();
    await page
      .getByRole('listitem')
      .filter({ hasText: 'Conversa desta prévia' })
      .getByRole('button')
      .first()
      .click();

    await expect(
      page.getByTestId('ai-assistant-activity-suggested')
    ).toContainText('O assistente sugeriu 3 questões para a atividade.');
    await expect(page.getByTestId('ai-assistant-activity-added')).toHaveCount(
      0
    );
  });
});

test.describe('on a phone', () => {
  test('opens the panel over the page and leaves the questions in the preview', async ({
    page,
  }) => {
    await openStory(page, 'assistente', { width: 390, height: 844 });
    await page.getByRole('button', { name: 'Criar com IA' }).click();
    const panel = page.getByLabel('Assistente de IA');
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS('position', 'fixed');

    await page.getByRole('button', { name: '10 questões' }).click();
    await prompt(page).press('Enter');
    await expect(page.getByTestId('ai-assistant-activity-added')).toBeVisible();

    await page.getByRole('button', { name: 'Fechar assistente' }).click();
    await expect(page.getByText('3 questões adicionadas')).toBeVisible();
    await expect(previewList(page)).toContainText(STATEMENTS.q1);
    await expect(
      page.getByRole('button', { name: 'Criar com IA' })
    ).toBeVisible();
  });
});
