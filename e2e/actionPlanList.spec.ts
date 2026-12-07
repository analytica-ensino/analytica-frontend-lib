import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * The action plan table (`ActionPlanList`, AE-3393) in the Ladle story
 * `ActionPlans > List Long Texts`: every plan has a long title, school and
 * responsible, on "Criados por mim", which adds the cancel/activate column.
 * Widths are measured in the browser, since jsdom has no layout.
 */

const LONG_TITLE =
  'Recompor as habilidades de leitura e interpretação de texto das turmas do 9º ano com oficinas semanais e acompanhamento individual até o simulado de junho';

/** The caps of `TEXT_COLUMN_MAX_WIDTH` in `ActionPlanList.tsx` */
const CAPS = [
  { column: 'title', max: 280 },
  { column: 'school', max: 220 },
  { column: 'responsible', max: 180 },
] as const;

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
] as const;

const openStory = async (page: Page) => {
  await page.goto('?story=actionplans--list-long-texts&mode=preview');
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByText(LONG_TITLE).first()).toBeVisible();
};

/** The cut texts of the first row, in column order. */
const firstRowTexts = (page: Page): Locator =>
  page.locator('tbody tr').first().locator('span.truncate');

const expectInsideViewport = async (page: Page, element: Locator) => {
  const box = await element.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (!box || !viewport) return;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
};

for (const viewport of VIEWPORTS) {
  test.describe(`at ${viewport.width}px`, () => {
    test.use({ viewport });

    test('fits without horizontal scroll, with the texts within their caps', async ({
      page,
    }) => {
      await openStory(page);

      // The table sits in two scroll containers (TableProvider and Table)
      const overflows = await page
        .locator('div.overflow-x-auto')
        .filter({ has: page.getByRole('table') })
        .evaluateAll((nodes) =>
          nodes.map((node) => node.scrollWidth - node.clientWidth)
        );
      expect(overflows.length).toBeGreaterThan(0);
      for (const overflow of overflows) expect(overflow).toBeLessThanOrEqual(0);

      const texts = firstRowTexts(page);
      await expect(texts).toHaveCount(CAPS.length);
      for (const [index, { max }] of CAPS.entries()) {
        const box = await texts.nth(index).boundingBox();
        expect(box?.width ?? Infinity).toBeLessThanOrEqual(max);
      }

      await expectInsideViewport(
        page,
        page
          .locator('tbody tr')
          .first()
          .getByRole('button', { name: /^(Cancelar|Ativar) o plano/ })
      );
    });

    test('shows the whole title in a tooltip inside the screen, by mouse and by keyboard', async ({
      page,
    }) => {
      await openStory(page);
      const title = firstRowTexts(page).first();

      await title.hover();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toHaveText(LONG_TITLE);
      await expectInsideViewport(page, tooltip);

      await page.mouse.move(0, 0);
      await expect(tooltip).toHaveCount(0);

      await title.focus();
      await expect(tooltip).toHaveText(LONG_TITLE);
      await expectInsideViewport(page, tooltip);
    });
  });
}
