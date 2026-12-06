import { RECORD_THE_RESULT, SHOW_ROW_WORDS, STEP_WORDS, WAIT_WORDS } from '@/lib/offline-round-words'

/**
 * The round guide's static step tables (round-guide.md "Each phone has its own
 * list", story 17). One row per numbered step, in the words this route ships
 * (P-68 own steps, P-87 waiting steps). `now` is the single counter the round
 * owns (`offline-round.ts`'s `Round.now`, `transmitter-round.ts`'s equivalent);
 * every derivation here is pure and takes `now` and a table, never a second
 * stored flag (frozen Boundaries: "Static step table, not stored flags").
 *
 * `showAgainUntil` is the step number whose own successful read makes this
 * row's code stale: a Done "Show …" row stays pressable while `now <=
 * showAgainUntil`. For a row that is never pressable again once Done (a Make,
 * Scan, Sign or Send row), this is set to the row's own `id`: Done means `now
 * > id`, so `now <= id` is already false the instant the row becomes Done —
 * the same `now <= showAgainUntil` formula then naturally yields "never"
 * without a separate case. `null` means pressable for the rest of the round
 * (the two rows round-guide.md names: "Record the result." and "Show the
 * signed transaction" / "Show the data to sign" on this route's own last
 * "Show" row).
 *
 * `rowWords` overrides the current row's own pressable button text where it is
 * not simply `words` minus a trailing period (confirmed against
 * `key-round-offline-starts.html`'s actual markup, which this story's frozen
 * Boundaries block treats as authoritative over Rules prose for exactly this
 * kind of detail): every "own" row's current-row button drops the trailing
 * period ("Scan the data to sign", "Sign the transaction", "Send the
 * transaction", "Show the request" = P-37, "Show the data to sign"/"Show the
 * signed transaction" = P-77) — except "Record the result.", whose own current-
 * row button keeps the period in the mock, so its row sets `rowWords`
 * explicitly. A "wait" row's current-row button is always its full `words`
 * (with period, P-87 verbatim): `currentRowLabel` never strips a wait row.
 */
export type StepKind = 'own' | 'wait' | 'terminal'

export interface StepRow {
  readonly id: number
  /** P-68/P-87, with the trailing period: the row's rowheader text and the step page's `<h1>`. */
  readonly words: string
  /** Overrides the default (`words` minus trailing period) for the current row's own button text. */
  readonly rowWords?: string
  readonly kind: StepKind
  readonly showAgainUntil: number | null
}

export type StepTable = readonly StepRow[]
export type StepStatus = 'done' | 'now' | 'pending'

/** The offline wallet's own 8 steps (round-guide.md, "The offline wallet starts (Offline-builds) | Offline, 8"). */
export const OFFLINE_STEPS: StepTable = [
  { id: 1, words: STEP_WORDS.makeTheTransaction, kind: 'own', showAgainUntil: 1 },
  { id: 2, words: STEP_WORDS.showTheRequest, kind: 'own', showAgainUntil: 4 },
  { id: 3, words: WAIT_WORDS.forDataToSign, kind: 'wait', showAgainUntil: 3 },
  { id: 4, words: STEP_WORDS.scanTheDataToSign, kind: 'own', showAgainUntil: 4 },
  { id: 5, words: STEP_WORDS.signTheTransaction, kind: 'own', showAgainUntil: 5 },
  { id: 6, words: STEP_WORDS.showTheSignedTransaction, kind: 'own', showAgainUntil: null },
  { id: 7, words: WAIT_WORDS.forResult, kind: 'wait', showAgainUntil: 7 },
  { id: 8, words: RECORD_THE_RESULT, rowWords: RECORD_THE_RESULT, kind: 'own', showAgainUntil: null },
]

/** The Transmitter's 5 steps on the Offline-builds route (round-guide.md, same table, "Transmitter, 5"
 * under "The offline wallet starts"). Story 18's own Transmitter-starts table is not this one. */
export const TRANSMITTER_STEPS: StepTable = [
  { id: 1, words: STEP_WORDS.scanTheRequest, kind: 'own', showAgainUntil: 1 },
  { id: 2, words: STEP_WORDS.showTheDataToSign, kind: 'own', showAgainUntil: 4 },
  { id: 3, words: WAIT_WORDS.forSignedTransaction, kind: 'wait', showAgainUntil: 3 },
  { id: 4, words: STEP_WORDS.scanTheSignedTransaction, kind: 'own', showAgainUntil: 4 },
  { id: 5, words: STEP_WORDS.sendTheTransaction, kind: 'terminal', showAgainUntil: 5 },
]

/** The Transmitter's 5 steps on the Transmitter-builds route (round-guide.md "The Transmitter
 * starts", story 18). The Transmitter builds the transaction itself; the offline wallet only signs. */
export const TRANSMITTER_BUILDS_TRANSMITTER_STEPS: StepTable = [
  { id: 1, words: STEP_WORDS.makeTheTransaction, kind: 'own', showAgainUntil: 1 },
  { id: 2, words: STEP_WORDS.showTheUnsignedTransaction, rowWords: SHOW_ROW_WORDS.unsignedTransaction, kind: 'own', showAgainUntil: 4 },
  { id: 3, words: WAIT_WORDS.forSignedTransaction, kind: 'wait', showAgainUntil: 3 },
  { id: 4, words: STEP_WORDS.scanTheSignedTransaction, kind: 'own', showAgainUntil: 4 },
  { id: 5, words: STEP_WORDS.sendTheTransaction, kind: 'terminal', showAgainUntil: 5 },
]

/** The offline wallet's 5 steps on the Transmitter-builds route (round-guide.md "The Transmitter
 * starts", story 18). It only scans, signs and shows the result back; it never builds. */
export const TRANSMITTER_BUILDS_OFFLINE_STEPS: StepTable = [
  { id: 1, words: STEP_WORDS.scanTheUnsignedTransaction, kind: 'own', showAgainUntil: 1 },
  { id: 2, words: STEP_WORDS.signTheTransaction, kind: 'own', showAgainUntil: 2 },
  { id: 3, words: STEP_WORDS.showTheSignedTransaction, rowWords: SHOW_ROW_WORDS.signedTransaction, kind: 'own', showAgainUntil: null },
  { id: 4, words: WAIT_WORDS.forResult, kind: 'wait', showAgainUntil: 4 },
  { id: 5, words: RECORD_THE_RESULT, rowWords: RECORD_THE_RESULT, kind: 'own', showAgainUntil: null },
]

/** A step `id` is Done exactly when `id < now`, Now when `id === now`, otherwise pending (frozen Boundaries). */
export function rowStatusOf(now: number, id: number): StepStatus {
  if (id < now) return 'done'
  if (id === now) return 'now'
  return 'pending'
}

/** The current row (own or waiting), or `null` once the round has moved past every row (the Transmitter's outcome). */
export function currentRowOf(table: StepTable, now: number): StepRow | null {
  return table.find((r) => r.id === now) ?? null
}

/** Whether a Done "Show …" row stays pressable at this `now` (round-guide.md "Show again"). Never true for a
 * row that is not Done, not "own", or whose own proving read has already happened. */
export function isShowAgainAvailable(table: StepTable, now: number, id: number): boolean {
  const row = table.find((r) => r.id === id)
  if (!row || row.kind !== 'own' || rowStatusOf(now, id) !== 'done') return false
  return row.showAgainUntil === null || now <= row.showAgainUntil
}

/** The current row's own pressable button text (P-77-style: `words` minus the trailing period, unless
 * `rowWords` overrides it; a waiting row always keeps its full `words`, period included). */
export function currentRowLabel(row: StepRow): string {
  if (row.kind === 'wait') return row.words
  return row.rowWords ?? row.words.replace(/\.$/, '')
}
