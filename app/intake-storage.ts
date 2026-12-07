import { randomUUID } from 'node:crypto'
import { access, link, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { DraftSection, IntakeDraft } from './submission-fields'

const dataDirectory = join(process.cwd(), 'data')

export function isDraftId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
}

function hasCode(error: unknown, code: string) {
  return error instanceof Error && 'code' in error && error.code === code
}

function draftDirectory(id: string) {
  return join(dataDirectory, 'drafts', id)
}

function submissionPath(id: string) {
  return join(dataDirectory, 'submissions', `${id}.json`)
}

function sectionPath(id: string, section: DraftSection) {
  return join(draftDirectory(id), `${section}.json`)
}

async function readSection(id: string, section: DraftSection): Promise<IntakeDraft | null> {
  try {
    return JSON.parse(await readFile(sectionPath(id, section), 'utf8'))
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return null
    throw error
  }
}

export async function readDraft(id: string): Promise<IntakeDraft | null> {
  const personalInformation = await readSection(id, 'personalInformation')
  if (!personalInformation) return null
  const address = await readSection(id, 'address')
  const values = { ...personalInformation, ...address }
  const { phone, postalCode } = values

  // Normalize formats accepted by earlier versions when loading a saved draft.
  return {
    ...values,
    phone: typeof phone === 'string' ? phone.replace(/^\+?1[ .-]?/, '') : phone,
    postalCode: typeof postalCode === 'string' ? postalCode.replace(/^(\d{5})-(\d{4})$/, '$1$2') : postalCode,
  }
}

export async function hasSubmission(id: string): Promise<boolean> {
  try {
    await access(submissionPath(id))
    return true
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return false
    throw error
  }
}

async function writeJson(path: string, value: unknown, replace: boolean) {
  const temporaryPath = join(dirname(path), `${randomUUID()}.tmp`)

  try {
    await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
    if (replace) await rename(temporaryPath, path)
    else await link(temporaryPath, path)
  } finally {
    await rm(temporaryPath, { force: true }).catch(() => undefined)
  }
}

export async function saveDraftSection(id: string, section: DraftSection, values: IntakeDraft) {
  if (section === 'personalInformation') {
    await mkdir(draftDirectory(id), { recursive: true, mode: 0o700 })
  }

  await writeJson(sectionPath(id, section), values, true)
}

export async function saveSubmission(id: string, record: unknown) {
  const path = submissionPath(id)
  await mkdir(dirname(path), { recursive: true })

  try {
    await writeJson(path, record, false)
  } catch (error) {
    if (!hasCode(error, 'EEXIST')) throw error
  }
}

export async function removeDraft(id: string) {
  await rm(draftDirectory(id), { recursive: true, force: true })
}
