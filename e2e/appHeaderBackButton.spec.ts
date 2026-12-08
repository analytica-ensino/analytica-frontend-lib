import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * The back button of the header (`AppHeader`, AE-3386) in the Ladle story
 * `AppHeader > With Back Button`. Its label is cut to 15 characters; the
 * whole label shows in the design-system tooltip (AE-3394), which must stay
 * on screen although the button sits at the top-left corner.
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
