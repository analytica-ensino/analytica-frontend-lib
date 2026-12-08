import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * The back button of the header (`AppHeader`, AE-3386) in the Ladle story
 * `AppHeader > With Back Button`. Its label is cut to 15 characters; the
 * whole label shows in the design-system tooltip (AE-3394), which must stay
 * on screen although the button sits at the top-left corner. The story
 * `With Short Back Button Teacher` has the teacher's full header, which on a
 * narrow screen cuts even a label of up to 15 characters.
 */

const LABEL = 'Reforço de matemática';

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
] as const;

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

    test('shows the whole label below the button, inside the screen, by mouse and by keyboard', async ({
      page,
    }) => {
      await page.goto('?story=app-header--with-back-button&mode=preview');
      const button = page.getByRole('button', { name: `Voltar para ${LABEL}` });
      await expect(button).toBeVisible();
      await expect(button).not.toHaveAttribute('title');

      await button.hover();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toHaveText(LABEL);
      await expectInsideViewport(page, tooltip);
      const buttonBox = await button.boundingBox();
      const tooltipBox = await tooltip.boundingBox();
      expect(tooltipBox?.y ?? 0).toBeGreaterThan(
        (buttonBox?.y ?? 0) + (buttonBox?.height ?? 0)
      );

      await page.mouse.move(viewport.width - 1, viewport.height - 1);
      await expect(tooltip).toHaveCount(0);

      await button.focus();
      await expect(tooltip).toHaveText(LABEL);
      await expectInsideViewport(page, tooltip);
    });
  });
}

test.describe('on a 320px screen, with the full teacher header', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('offers the tooltip for a short label the header cuts', async ({
    page,
  }) => {
    await page.goto(
      '?story=app-header--with-short-back-button-teacher&mode=preview'
    );
    const button = page.getByRole('button', {
      name: 'Voltar para MATEMÁTICA AVA',
    });
    await expect(button).toBeVisible();
    const cut = await button
      .locator('span.truncate')
      .evaluate((node) => node.scrollWidth > node.clientWidth);
    expect(cut).toBe(true);

    await button.focus();
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toHaveText('MATEMÁTICA AVA');
    await expectInsideViewport(page, tooltip);
  });
});

test.describe('the pointer on the tooltip', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('keeps it open while the pointer moves from the button onto it', async ({
    page,
  }) => {
    await page.goto('?story=app-header--with-back-button&mode=preview');
    const button = page.getByRole('button', { name: `Voltar para ${LABEL}` });
    await button.hover();
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toHaveText(LABEL);

    const box = await tooltip.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 5,
    });
    await page.waitForTimeout(400);
    await expect(tooltip).toHaveText(LABEL);

    await page.mouse.move(370, 800);
    await expect(tooltip).toHaveCount(0);
  });
});

test.describe('when the header starts cutting the label', () => {
  test.use({ viewport: { width: 800, height: 640 } });

  test('keeps the focus on the button and opens the tooltip', async ({
    page,
  }) => {
    await page.goto(
      '?story=app-header--with-short-back-button-teacher&mode=preview'
    );
    const button = page.getByRole('button', {
      name: 'Voltar para MATEMÁTICA AVA',
    });
    await button.focus();
    await expect(page.getByRole('tooltip')).toHaveCount(0);

    await page.setViewportSize({ width: 320, height: 640 });

    await expect(button).toBeFocused();
    await expect(page.getByRole('tooltip')).toHaveText('MATEMÁTICA AVA');
  });
});

test.describe('a slow pointer', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('crosses from the button onto the tooltip without losing it', async ({
    page,
  }) => {
    await page.goto('?story=app-header--with-back-button&mode=preview');
    const button = page.getByRole('button', { name: `Voltar para ${LABEL}` });
    await button.hover();
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toHaveText(LABEL);

    const buttonBox = await button.boundingBox();
    const tooltipBox = await tooltip.boundingBox();
    expect(buttonBox && tooltipBox).toBeTruthy();
    if (!buttonBox || !tooltipBox) return;
    // Straight down, 1px every 45ms, as the review measured
    const x = Math.max(
      tooltipBox.x + 4,
      Math.min(
        buttonBox.x + buttonBox.width / 2,
        tooltipBox.x + tooltipBox.width - 4
      )
    );
    const from = Math.floor(buttonBox.y + buttonBox.height - 2);
    const to = Math.ceil(tooltipBox.y + 4);
    for (let y = from; y <= to; y += 1) {
      await page.mouse.move(x, y);
      await page.waitForTimeout(45);
    }

    await expect(tooltip).toHaveText(LABEL);
  });
});
