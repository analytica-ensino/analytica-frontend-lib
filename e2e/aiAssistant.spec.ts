import { expect, test, type Page } from '@playwright/test';

/**
 * The AI assistant panel in the Ladle stories `AiAssistant > *`, after the
 * design fixes of AE-3398 (failed answer card), AE-3399 (not enough data),
 * AE-3401 (design-system search) and AE-3402 (trash on hover).
 */

const openPanel = async (page: Page, story: string) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`?story=ai-assistant--${story}&mode=preview`);
  await page.getByRole('button', { name: 'Assistente', exact: true }).click();
};

const ask = async (page: Page, question: string) => {
  await page.getByLabel('Mensagem para o assistente').fill(question);
  await page.keyboard.press('Enter');
};

test.describe('AI assistant history', () => {
  test.beforeEach(async ({ page }) => {
    await openPanel(page, 'gestor');
    await page.getByRole('button', { name: 'Mostrar histórico' }).click();
    await expect(page.getByText('Desempenho do 3º A')).toBeVisible();
  });

  test('shows the trash only on the hovered or focused row (AE-3402)', async ({
    page,
  }) => {
    const trash = page.getByRole('button', {
      name: 'Excluir conversa Desempenho do 3º A',
    });
    const other = page.getByRole('button', {
      name: 'Excluir conversa Alunos com baixa frequência',
    });
    await expect(page.getByLabel(/Opções da conversa/)).toHaveCount(0);
    await expect(trash).toHaveCSS('opacity', '0');

    await page.getByText('Desempenho do 3º A').hover();
    await expect(trash).toHaveCSS('opacity', '1');
    await expect(other).toHaveCSS('opacity', '0');

    // Keyboard: the row's button, then its trash, both reveal it
    await page.mouse.move(0, 0);
    await page
      .getByRole('button', { name: /^Alunos com baixa frequência/ })
      .focus();
    await expect(other).toHaveCSS('opacity', '1');
    await page.keyboard.press('Tab');
    await expect(other).toBeFocused();
    await expect(other).toHaveCSS('opacity', '1');

    await other.press('Enter');
    await expect(page.getByText('Apagar conversa?')).toBeVisible();
  });

  test('searches with the design-system field (AE-3401)', async ({ page }) => {
    const field = page.getByRole('searchbox', { name: 'Buscar conversas' });
    await expect(field).toHaveAttribute('type', 'text');
    await field.fill('escolas');

    await expect(page.getByText('Comparativo entre escolas')).toBeVisible();
    await expect(page.getByText('Desempenho do 3º A')).toHaveCount(0);

    await page.getByRole('button', { name: 'Limpar busca' }).click();
    await expect(field).toHaveValue('');
    await expect(page.getByText('Desempenho do 3º A')).toBeVisible();
  });
});

test.describe('AI assistant history on a touch screen', () => {
  // Only Chromium emulates a screen without hover
  test.skip(({ browserName }) => browserName !== 'chromium');
  test.use({ hasTouch: true, isMobile: true });

  test('keeps the trash visible without hover (AE-3402)', async ({ page }) => {
    await openPanel(page, 'gestor');
    await page.getByRole('button', { name: 'Mostrar histórico' }).click();
    await expect(
      page.getByRole('button', {
        name: 'Excluir conversa Desempenho do 3º A',
      })
    ).toHaveCSS('opacity', '1');
  });
});

test('asks again from the failed answer card (AE-3398)', async ({ page }) => {
  await openPanel(page, 'falha-na-resposta');
  await ask(page, 'Quais escolas tiveram desempenho mais baixo?');

  const card = page.getByTestId('ai-assistant-answer-error');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Não foi possível gerar a resposta');
  await expect(page.getByText(/Resposta gerada por IA/)).toHaveCount(0);

  // The story always fails: the retry takes the failed pair's place
  await card.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(card).toBeVisible();
  await expect(page.getByTestId('ai-assistant-answer-error')).toHaveCount(1);
  await expect(
    page.getByText('Quais escolas tiveram desempenho mais baixo?')
  ).toHaveCount(1);
});

test('draws the not-enough-data icon as a red disc (AE-3399)', async ({
  page,
}) => {
  await openPanel(page, 'dados-insuficientes');
  await ask(page, 'Como foi o simulado de ontem?');

  const icon = page.getByTestId('ai-assistant-insufficient-data-icon');
  await expect(icon).toBeVisible();
  await expect(icon).toHaveCSS('border-radius', /px|%/);
  const background = await icon.evaluate(
    (node) => getComputedStyle(node).backgroundColor
  );
  const [red, green, blue] = (background.match(/\d+/g) ?? []).map(Number);
  expect(red).toBeGreaterThan(green + 60);
  expect(red).toBeGreaterThan(blue + 60);
});
