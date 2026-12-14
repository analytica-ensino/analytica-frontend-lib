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
