import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function fillDraft(page: Page) {
  await page.goto('/')
  await page.getByLabel('Full name').fill('Jordan Lee')
  await page.getByLabel('Email').fill('jordan@example.com')
  await page.getByLabel('Phone').fill('6175550100')
  await page.getByRole('button', { name: 'Continue' }).click()

  await page.getByLabel('Street address').fill('10 Example Street')
  await page.getByLabel('City').fill('Boston')
  await page.getByLabel('State').selectOption('MA')
  await page.getByLabel('ZIP code').fill('02108')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByLabel('Notes (optional)')).toBeVisible()
}

test('the server renders the heading and progress for every step', async ({
  request,
}) => {
  const steps = [
    ['personal-information', 'Personal information'],
    ['address', 'Mailing address'],
    ['additional-information', 'Additional information'],
  ]

  for (const [index, [slug, heading]] of steps.entries()) {
    const response = await request.get(`/intake/${slug}`)
    expect(response.ok()).toBe(true)
    const html = await response.text()
    expect(html).toContain(`<h1>${heading}</h1>`)
    expect(html).toContain(`Step ${index + 1} of 3`)
  }
})

test('browser Back leaves earlier steps locked during final submission', async ({
  page,
}) => {
  await fillDraft(page)

  let releaseSubmission: () => void = () => undefined
  const waitingToSubmit = new Promise<void>((resolve) => {
    releaseSubmission = resolve
  })
  await page.route('**/api/submissions', async (route) => {
    await waitingToSubmit
    await route.continue()
  })

  try {
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    await page.goBack()
    await expect(page).toHaveURL(/\/intake\/address$/)
    await expect(page.getByRole('status')).toHaveText('Saving submission…')
    await expect(page.getByLabel('City')).toHaveCount(0)
  } finally {
    releaseSubmission()
  }

  await expect(page).toHaveURL(/\/intake\/additional-information$/)
  await expect(page.getByRole('status')).toContainText('Submission saved.')
  await page.getByRole('link', { name: 'Start a new submission' }).click()
  await expect(page.getByLabel('Full name')).toHaveValue('')
})

const invalidReceipts = [
  ['a missing ID', {}],
  [
    'an ID from a different draft',
    { id: '80f0c361-5faa-43b7-80f4-1e55f1ce60d6' },
  ],
] as const

for (const [reason, receipt] of invalidReceipts) {
  test(`a receipt with ${reason} leaves the draft available for retry`, async ({
    page,
  }) => {
    await fillDraft(page)
    await page.getByLabel('Notes (optional)').fill('Retain these notes')
    await page.route(
      '**/api/submissions',
      (route) => route.fulfill({ status: 200, json: receipt }),
      { times: 1 },
    )

    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Your submission could not be saved. Try again.',
    )
    await expect(page.getByLabel('Notes (optional)')).toHaveValue(
      'Retain these notes',
    )
    await page.getByRole('button', { name: 'Submit' }).click()
    await expect(page.getByRole('status')).toContainText('Submission saved.')
  })
}
