/** Opens a pattern from the library the way a maker does, whatever tab and view is up. */
export async function openPattern(page, id) {
  await page.getByTestId('workspace-mode-2d').click()
  await page.getByTestId('ribbon-tab-draft').click()
  await page.getByTestId('ribbon-command-pattern-library').click()
  await page.getByTestId(`pattern-${id}`).click()
  await page.getByTestId('pattern-open').click()
  await page.getByTestId('pattern-open').waitFor({ state: 'detached' })
}
