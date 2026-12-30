import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

async function openWallet(page: Page) {
  await page.goto('./')
  await page.locator('input[type="file"][accept*="application/json"]').first().setInputFiles('docs/fixtures/trifold-wallet.doc.json')
  await page.getByRole('button', { name: 'Replace current drawing', exact: true }).click()
  await page.getByRole('button', { name: '3D assembly', exact: true }).click()
  await expect(page.getByLabel('How far closed')).toBeVisible()
  await page.getByTestId('inspector-tab-preview3d').click()
  await page.locator('.film-panel > summary').click()
  await page.getByLabel('Picture', { exact: true }).selectOption('small')
}
const said = (page: Page) => page.locator('.film-panel [role="status"]')

test('makes a video of the wallet opening that plays', async ({ page }) => {
  test.setTimeout(170_000)
  await openWallet(page)
  const position = await page.getByLabel('How far closed').inputValue()
  const saved = page.waitForEvent('download', { timeout: 150_000 })
  await page.getByRole('button', { name: 'Make the video' }).click()
  await expect(page.getByRole('group', { name: 'Making a video' })).toBeVisible()
  const video = await saved
  expect(video.suggestedFilename()).toBe('leathercad-opening-small.mp4')
  const film = readFileSync(await video.path()).toString('base64')
  await expect(said(page)).toContainText('540 × 540')
  // The slider is back, where it was.
  await expect(page.getByLabel('How far closed')).toHaveValue(position)

  const seen = await page.evaluate(async (data) => {
    const player = Object.assign(document.createElement('video'), { src: `data:video/mp4;base64,${data}`, muted: true })
    await new Promise((resolve, reject) => { player.onloadeddata = resolve; player.onerror = () => reject(new Error(player.error?.message)) })
    const paper = Object.assign(document.createElement('canvas'), { width: 54, height: 54 }).getContext('2d')!
    /** How much of the picture is not ground, and whether any of that is at its edge. */
    const lookAt = async (seconds: number) => {
      await new Promise((resolve) => { player.onseeked = resolve; player.currentTime = seconds })
      paper.drawImage(player, 0, 0, 54, 54)
      const { data: dots } = paper.getImageData(0, 0, 54, 54)
      let [leather, edge] = [0, 0]
      for (let index = 0; index < 54 * 54; index += 1) {
        if (dots[index * 4] - dots[index * 4 + 2] < 25) continue
        leather += 1
        const [x, y] = [index % 54, Math.floor(index / 54)]
        if (x < 1 || y < 1 || x > 52 || y > 52) edge += 1
      }
      return { leather, edge }
    }
    const looks = []
    for (let step = 0; step < 8; step += 1) looks.push(await lookAt((step / 8) * player.duration + 0.05))
    return { width: player.videoWidth, height: player.videoHeight, seconds: player.duration, looks }
  }, film)
  expect(seen).toMatchObject({ width: 540, height: 540 })
  expect(seen.seconds).toBeGreaterThan(4)
  expect(seen.seconds).toBeLessThan(15)
  for (const { leather, edge } of seen.looks) {
    expect(leather).toBeGreaterThan(54 * 54 * 0.06)
    expect(edge).toBe(0)
  }
})

test('stopping a video saves nothing and gives the view back', async ({ page }) => {
  await openWallet(page)
  let downloads = 0
  page.on('download', () => { downloads += 1 })
  await page.getByRole('button', { name: 'Make the video' }).click()
  await page.getByRole('group', { name: 'Making a video' }).getByRole('button', { name: 'Stop' }).click()
  await expect(said(page)).toHaveText('Stopped. No video was saved.')
  const slider = page.getByLabel('How far closed')
  await slider.fill('0')
  await expect(page.locator('.open-close-bar output')).toHaveText('Open')
  expect(downloads).toBe(0)
})
