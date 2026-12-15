import { test } from '@playwright/test';
const O='/private/tmp/claude-501/s/614773154801/scratchpad/';
test('shots', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('?story=papolevideolibrary--video-page&mode=preview');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme','papole-light'));
  const fs = page.getByRole('button', { name: 'Ativar tela cheia' });
  await fs.waitFor(); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Reproduzir', exact: true }).focus();
  await page.waitForTimeout(400); await page.screenshot({ path: O+'play.png' });
  await fs.hover(); await page.waitForTimeout(400); await page.screenshot({ path: O+'fs.png' });
  for (const n of ['Progresso do vídeo','Volume']) console.log(n, await page.getByRole('slider',{name:n}).evaluate(e=>[getComputedStyle(e,'::-webkit-slider-thumb').backgroundColor, getComputedStyle(e).getPropertyValue('--color-primary-700')]));
  await page.goto('?story=papolevideolibrary--library&mode=preview');
  await page.evaluate(() => document.documentElement.setAttribute('data-theme','papole-light'));
  await page.getByRole('button', { name: 'Progresso por estudante' }).click();
  await page.waitForTimeout(1500); await page.screenshot({ path: O+'prog.png' });
});
