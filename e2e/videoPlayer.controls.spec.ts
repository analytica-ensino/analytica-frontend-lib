import { expect, test, type Page } from '@playwright/test';

/**
 * The player's controls after a choice in its menus (AE-3416), in the Ladle
 * story `VideoPlayer > PauseOnBackground`, which plays the local fixture.
 * A mouse choice used to hand the focus back to the menu's button: its
 * tooltip stayed open and the controls never hid once the pointer left.
 */

const openStory = async (page: Page) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('?story=videoplayer--pause-on-background&mode=preview');
  await page.locator('video').waitFor({ state: 'attached' });
};

/** Opacity of the controls bar the speed button sits in */
const controlsOpacity = (page: Page) =>
  page
    .getByRole('button', { name: 'Velocidade de reprodução' })
    .evaluate((button) => {
      let node: HTMLElement | null = button as HTMLElement;
      while (node && !/\bopacity-(0|100)\b/.test(node.className)) {
        node = node.parentElement;
      }
      return node ? getComputedStyle(node).opacity : null;
    });

test('hides the controls and the tooltip after a speed is chosen with the mouse', async ({
  page,
}) => {
  await openStory(page);
  const speed = page.getByRole('button', { name: 'Velocidade de reprodução' });
  await speed.click();
  await page.getByRole('menuitemradio', { name: '1.5x' }).click();

  await expect(speed).not.toBeFocused();
  // Above the player, which fills the rest of the story
  await page.mouse.move(640, 20);

  await expect.poll(() => controlsOpacity(page)).toBe('0');
  await expect(
    page.getByText('Velocidade de reprodução', { exact: true })
  ).toBeHidden();
  expect(
    await page
      .locator('video')
      .evaluate((video: HTMLVideoElement) => video.playbackRate)
  ).toBe(1.5);
});

test('hands the focus back to the speed button after a keyboard choice', async ({
  page,
}) => {
  await openStory(page);
  const speed = page.getByRole('button', { name: 'Velocidade de reprodução' });
  await speed.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitemradio', { name: '1x' })).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await expect(speed).toBeFocused();
  expect(
    await page
      .locator('video')
      .evaluate((video: HTMLVideoElement) => video.playbackRate)
  ).toBe(1.25);
});

test('shows one whole tooltip at a time, also with a clicked button focused', async ({
  page,
}) => {
  await openStory(page);
  const player = page.getByRole('region', { name: /Reprodutor de vídeo/ });
  const play = page.getByRole('button', { name: /^(Reproduzir|Pausar)$/ });
  const tooltip = page.locator('[role="tooltip"]:visible');

  const expectInsidePlayer = async () => {
    await expect(tooltip).toHaveCount(1);
    const tip = (await tooltip.boundingBox())!;
    const box = (await player.boundingBox())!;
    expect(tip.x).toBeGreaterThanOrEqual(box.x);
    expect(tip.x + tip.width).toBeLessThanOrEqual(box.x + box.width);
  };

  await play.click();
  // The key turns the focus into a visible one
  await page.keyboard.press('Space');
  await expect(tooltip).toContainText('Espaço');
  await expectInsidePlayer();

  await page.getByRole('button', { name: 'Ativar tela cheia' }).hover();
  await expect(tooltip).toContainText('Tela cheia');
  await expectInsidePlayer();

  await page.mouse.move(640, 300);
  await expect(tooltip).toHaveCount(0);
});

test('keeps the tooltip of a keyboard-focused button after the pointer passes over it', async ({
  page,
}) => {
  await openStory(page);
  const speed = page.getByRole('button', { name: 'Velocidade de reprodução' });
  const tooltip = page.locator('[role="tooltip"]:visible');

  // A key first, so the browser takes the focus as the keyboard's
  await page.keyboard.press('Tab');
  await speed.focus();
  await expect(tooltip).toContainText('Velocidade de reprodução');

  await speed.hover();
  await page.mouse.move(640, 300);

  await expect(speed).toBeFocused();
  await expect(tooltip).toHaveCount(1);
  await expect(tooltip).toContainText('Velocidade de reprodução');
});
