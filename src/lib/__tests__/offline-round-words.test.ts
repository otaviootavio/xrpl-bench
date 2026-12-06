import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as W from '../offline-round-words'
import { fill } from '../transmit-words'

/**
 * OS-FR-12: the Offline-builds round's words are copied, never retyped. Each P-n
 * must appear quoted, whole, in its own row of the UX spine; each fixed string in
 * the spec's fixed strings; each shipped string in the file that ships it.
 */
const SPINE = readFileSync('_bmad-output/planning-artifacts/ux-designs/ux-xrpl-wallet-2026-11-07/EXPERIENCE.md', 'utf8')
const FIXED = readFileSync('_bmad-output/specs/spec-offline-signing/consequence-texts.md', 'utf8')
const SEND_TAB = readFileSync('src/pages/tabs/SendTab.tsx', 'utf8')
const FUNDS = readFileSync('src/lib/xrpl/funds-check.ts', 'utf8')
const TRUST_TAB = readFileSync('src/pages/tabs/TrustLinesTab.tsx', 'utf8').replace(/\s+/g, ' ')
const CREATE_FLOW = readFileSync('src/components/wallet/CreateWalletFlow.tsx', 'utf8')

function row(id: string): string {
  const found = SPINE.split('\n').filter((l) => l.startsWith(`| ${id} |`))
  expect(found, `exactly one ${id} row`).toHaveLength(1)
  return found[0]
}
const quoted = (s: string) => `"${s}"`

/**
 * Story 14's own P-70 to P-72 are compared against `consequence-texts.md`'s
 * "Round guide strings P-66 to P-91" table, not against the UX spine: both carry
 * the same rows (this story's instruction), and the spec's own copy is the one
 * less likely to drift under a later UX pass. Same row-match shape as `row`.
 */
function rowFixed(id: string): string {
  const found = FIXED.split('\n').filter((l) => l.startsWith(`| ${id} |`))
  expect(found, `exactly one ${id} row`).toHaveLength(1)
  return found[0]
}

describe('Offline-builds round words (OS-FR-11, OS-FR-13 to OS-FR-16)', () => {
  it.each([
    ['P-1', W.FROM_TRANSMITTER],
    ['P-9', W.REQUEST_LINE],
    ['P-10', W.CHANGE_THE_TRANSACTION],
    ['P-10', W.CHANGE_RESTARTS],
    ['P-11', W.SCAN_DATA_LINE],
    ['P-12', W.SIGNED_NOT_SENT],
    ['P-12', W.SIGNED_VALID_UNTIL],
    ['P-12', W.TEN_MINUTES],
    ['P-13', W.TIME_LIMIT_TEN_MINUTES],
    ['P-14', W.LEDGER_LOWER],
    ['P-14', W.LEDGER_TOO_HIGH],
    ['P-14', W.CHECK_THE_TRANSMITTER],
    ['P-16', W.NOT_SIGNED],
    ['P-17', W.DATA_REFUSAL.request],
    ['P-17', W.DATA_REFUSAL.malformed],
    ['P-17', W.DATA_REFUSAL.fee],
    ['P-17', W.DATA_REFUSAL.network],
    ['P-17', W.DATA_REFUSAL.account],
    ['P-18', W.KEPT_TITLE],
    ['P-18', W.KEPT_LINE],
    ['P-18', W.START_THE_REQUEST_AGAIN],
    ['P-19', W.SIGNED_BEFORE],
    ['P-20', W.RETRY_HIGHER],
    ['P-20', W.CHECK_FIRST],
    ['P-20', W.THIS_IS_A_NEW_PAYMENT],
    ['P-21', W.RETRY_PASSED],
    ['P-22', W.RETRY_SAME_SEQUENCE],
    ['P-23', W.PROBABLY_SENT_BEFORE],
    ['P-23', W.PROBABLY_SENT_BEFORE_LINE],
    ['P-49', W.SIGNED_LIST_LINE],
    ['P-52', W.RECORD_TERMS.sequence],
    ['P-52', W.RECORD_TERMS.hash],
    ['P-52', W.RECORD_TERMS.validUntil],
    ['P-52', W.RECORD_TERMS.signedAt],
    ['P-56', W.SIGNED_LIST_EMPTY],
    ['P-28', W.ANSWER_READ_FAILED],
    ['P-28', W.READ_AGAIN],
    ['P-34', W.DO_NOT_SIGN],
    ['P-34', W.NOT_SIGNED],
    ['P-37', W.SHOW_THE_REQUEST],
    ['P-51', W.VALID_UNTIL_LEDGER],
    ['P-55', W.ANSWER_REFUSAL.network],
    ['P-55', W.ANSWER_REFUSAL.address],
    ['P-57', W.DATA_PLATE_LINE],
    ['P-57', W.CHECKED_ON],
    ['P-57', W.CHECK_RESULT.found],
    ['P-57', W.CHECK_RESULT.supplied],
    ['P-57', W.CHECK_RESULT.sufficient],
    ['P-57', W.CHECK_RESULT.underFeeLimit],
    ['P-57', W.SCAN_DATA_TITLE],
    ['P-58', W.LOCKS_SOON],
    ['P-58', W.KEEP_IT_UNLOCKED],
    ['P-59', W.MAKE_THE_CODE_LARGER],
    ['P-59', W.BACK],
    ['P-61', W.ERASE_QUESTION],
    ['P-61', W.ERASE],
    ['P-61', W.KEEP_IT],
    ['P-62', W.PAYMENT],
  ])('%s holds %s', (id, words) => {
    expect(row(id)).toContain(quoted(words))
  })

  it('"This is a new payment" is a fixed string of the spec', () => {
    expect(FIXED).toContain(quoted(W.THIS_IS_A_NEW_PAYMENT))
  })

  it('the request title is a fixed string of the spec', () => {
    expect(FIXED).toContain(`| Data-to-Sign Request screen | ${quoted(W.DATA_TO_SIGN_NEEDED)} | OS-UJ-1 |`)
  })

  it('the signing-network well is the fixed string with the Wallet\'s Network in its place', () => {
    expect(FIXED).toContain(quoted(fill(W.SIGNING_FOR, 'Mainnet')))
  })

  it('P-52 keeps the ledger field names', () => {
    expect(row('P-52')).toContain('field names in the ledger\'s words')
  })

  it('every shipped string is still shipped by its own screen', () => {
    const S = W.SHIPPED
    for (const words of [S.destinationAddress, S.invalidAddress, S.selfSend, S.destinationTagUnknown, S.networkFee, S.spendable, S.reviewPayment]) {
      expect(SEND_TAB).toContain(words)
    }
    expect(SEND_TAB).toContain('label="Amount"')
    expect(SEND_TAB).toContain(`'${S.tagRequired}'`)
    // Shipped by two-device signing (FR-78) until story 12 retired it: pinned as the literal it shipped.
    expect(S.belowReserve).toBe('The destination is not on the ledger yet and needs at least {amount} to be created. Nothing was built.')
    expect(FUNDS).toContain(S.accountNotActivated)
    const [before, after] = S.overSpendable.split('{amount}')
    expect(FUNDS).toContain(`${before}\${formatXrp(spendableDrops)}${after}`)
  })

  it('the words approved on 2026-11-10 are pinned as written', () => {
    expect(W.DATA_TO_SIGN_TITLE).toBe('Data to sign')
    expect(W.SIGNED_TRANSACTION_TITLE).toBe('Signed transaction')
    expect(W.CHECKING).toBe('Checking {address} on {Network}')
    expect(W.TYPE_OF_TRANSACTION).toBe('Type of transaction')
    expect(W.SIGNING_KEY).toBe('Signing key')
    expect(W.QR_ALT).toBe('QR code: {payload} for {Network}')
  })

  // Story 8.
  it.each([
    ['P-62', W.TRUST_LINE],
    ['P-62', W.REGULAR_KEY_TYPE],
    ['P-62', W.MASTER_KEY_TYPE],
    ['P-47', W.SET_A_REGULAR_KEY],
    ['P-47', W.REMOVE_THE_REGULAR_KEY],
    ['P-47', W.TURN_OFF_THE_MASTER_KEY],
    ['P-47', W.TURN_ON_THE_MASTER_KEY],
    ['P-50', W.TEST_ELSEWHERE],
    ['P-57', W.SCAN_AN_ADDRESS],
    ['P-57', W.STOP_THE_CAMERA],
  ])('story 8: %s holds %s', (id, words) => {
    expect(row(id)).toContain(quoted(words))
  })

  it('P-56 puts P-1 in place of the current trust lines', () => {
    expect(row('P-56')).toContain('Offline Trust line type, in the place of the current trust lines: P-1')
  })

  it('"Test the Regular Key", W4\'s sentence and W5 are the spec\'s words, verbatim', () => {
    expect(FIXED).toContain(`| Before master key off | ${quoted(W.TEST_THE_REGULAR_KEY)} | OS-FR-21 W4 |`)
    const flat = FIXED.replace(/\s+/g, ' ')
    expect(flat).toContain(quoted(W.W4_SENTENCE))
    expect(flat).toContain(`**W5. Replacing a Regular Key that is set.** ${quoted(W.W5_SENTENCE)}`)
  })

  it('story 8\'s shipped words are still shipped by their own screens', () => {
    const K = W.SHIPPED_KEYS
    for (const words of [K.issuerAddress, K.currencyCode, K.trustLimit, K.newLimit, K.currencyError, K.addLine, K.ownerReserve]) {
      expect(TRUST_TAB).toContain(words)
    }
    expect(TRUST_TAB).toContain(`<CardTitle>${K.trustLines}</CardTitle>`)
    expect(TRUST_TAB).toContain(`<Button>${K.addTrustLine}</Button>`)
    expect(TRUST_TAB).toContain(`<DialogTitle>${K.editTrustLineLimit}</DialogTitle>`)
    expect(TRUST_TAB).toContain(`'${K.closeTrustLine}'`)
    expect(TRUST_TAB).toContain(W.SHIPPED.trustLineNotActivated)
    expect(TRUST_TAB).toContain(`"${W.SHIPPED.trustLineNotEnough}"`)
    // Shipped by the FR-75 and FR-77 screens and by TwoDeviceSign until story 12 retired them:
    // pinned as the literals those screens shipped.
    expect(W.SHIPPED.noKeysToChange).toBe('This account is not on the ledger yet, so it has no keys to change.')
    expect(W.SHIPPED.noMasterKeySetting).toBe('This account is not on the ledger yet, so it has no master key setting to change.')
    expect(K.regularKeyAddress).toBe('Regular Key address')
    // Shipped by MasterKeyControl until story 11 replaced it with the Keys plate (which
    // uses them from here): pinned as the literals that screen shipped.
    expect(K.masterKeyOn).toBe('Master key on')
    expect(K.masterKeyOff).toBe('Master key off')
    expect(K.offPhrase).toBe('turn off')
    expect(K.offPhraseLabel).toBe(`Type “${K.offPhrase}” to confirm`)
    // Story 16 moved QrScanner's own copy of this line into `SCANNER.cameraFailed`
    // (same words, relocated, not reworded): both constants hold the one literal.
    expect(W.SCANNER.cameraFailed).toBe(K.cameraFailed)
    expect(CREATE_FLOW).toContain(`title: '${K.review}'`)
  })

  it('the words approved on 2026-11-14 (story 8 round two) are pinned as written', () => {
    expect(W.SIGNER_LIST).toBe('Signer list')
    expect(fill(W.SIGNER_LIST_VALUE, 3, 2)).toBe('3 signers, quorum 2')
    expect(W.KEY_STATE).toBe('Key state')
    expect(W.SHIPPED_KEYS.review).toBe('Review')
  })

  it.each([
    ['P-13', W.TIME_LIMIT_LEDGERS],
    ['P-15', W.LONGER_THAN_USUAL],
    ['P-17', W.SIGN_REFUSAL.cannotShow],
    ['P-17', W.SIGN_REFUSAL.presigned],
    ['P-17', W.SIGN_REFUSAL.partialPayment],
    ['P-33', W.UNSIGNED_LINE],
    ['P-38', W.MAKE_THE_UNSIGNED],
    ['P-48', W.KEY_CHANGE_UNSIGNED],
    ['P-57', W.SCAN_SIGNED_TITLE],
    ['P-30', W.KEY_IS_WALLET_HERE],
    ['P-53', W.RISKY.sendMax],
    ['P-53', W.RISKY.paths],
    ['P-53', W.RISKY.deliverMin],
    ['P-53', W.RISKY.memo],
    ['P-53', W.RISKY.delegate],
    ['P-53', W.RISKY.ticket],
    ['P-53', W.RISKY.irreversible],
  ])('story 9: %s holds %s', (id, words) => {
    expect(row(id)).toContain(quoted(words))
  })

  it('story 9: W1 and W3 are the spec\'s words, verbatim', () => {
    const flat = FIXED.replace(/\s+/g, ' ')
    expect(flat).toContain(quoted(W.W1_SENTENCE))
    expect(flat).toContain(quoted(W.W3_SENTENCE))
  })

  it('story 9: P-53\'s slots with a space are filled whole; P-12\'s duration is the window in minutes', () => {
    expect(W.fillRisky(W.RISKY.memo, 'hi')).toBe('This transaction has a memo. All persons can read the memo on the ledger: hi.')
    expect(W.fillRisky(W.RISKY.irreversible, 'asfNoFreeze')).toBe('asfNoFreeze. You cannot undo this.')
    expect(W.windowMinutes(150)).toBe(W.TEN_MINUTES)
    expect(W.windowMinutes(10)).toBe('1 minute')
    expect(W.windowMinutes(400)).toBe('27 minutes')
  })

  it('story 9: online Send\'s words on the Transmitter\'s Payment form are still shipped by SendTab', () => {
    const flat = SEND_TAB.replace(/\s+/g, ' ')
    const S = W.SHIPPED_SEND
    expect(SEND_TAB).toContain(`<Label>${S.asset}</Label>`)
    expect(SEND_TAB).toContain(`<SelectItem value="XRP">${S.xrp}</SelectItem>`)
    expect(SEND_TAB).toContain('(balance {l.balance})')
    expect(SEND_TAB).toContain(`'${S.tagOptional}'`)
    expect(SEND_TAB).toContain(S.checkingDestination)
    expect(SEND_TAB).toContain(`<AlertTitle>${S.notActivatedTitle}</AlertTitle>`)
    expect(flat).toContain(S.notActivatedLine)
    expect(SEND_TAB).toContain(`<AlertTitle>${S.noTrustLineTitle}</AlertTitle>`)
    expect(flat).toContain(S.noTrustLineLine)
    for (const w of [S.destFailedTitle, S.destFailedLine, S.destStaleTitle, S.checkAgain, S.linesFailedTitle, S.linesFailedLine, S.feeFailedTitle, S.feeFailedLine]) expect(flat).toContain(w)
    const [before, after] = S.destStaleLine.split('{n}')
    expect(flat).toContain(`${before}{Math.round(DESTINATION_CHECK_FRESHNESS_MS / 1000)}${after}`)
  })

  // Story 14 (CAP-20): the hand-off plate's QR / Text switch, Copy and the Text view's line.
  it('story 14: P-70 to P-72 hold the approved words, from consequence-texts.md', () => {
    expect(rowFixed('P-70')).toContain(quoted(W.VIEW_SWITCH.qrCode))
    expect(rowFixed('P-70')).toContain(quoted(W.VIEW_SWITCH.text))
    expect(rowFixed('P-71')).toContain(quoted(W.COPY_THE_TEXT))
    expect(rowFixed('P-71')).toContain(quoted(W.COPIED_THE_TEXT))
    expect(rowFixed('P-72')).toContain(quoted(W.TEXT_VIEW_LINE))
  })

  // Story 16 (CAP-22): the round scan plate's own line (where none was approved) and the Text view's paste-field label.
  it('story 16: P-73\'s three lines and P-91 hold the approved words, from consequence-texts.md', () => {
    expect(rowFixed('P-73')).toContain(quoted(W.SCAN_LINE.beforeScan))
    expect(rowFixed('P-73')).toContain(quoted(W.SCAN_LINE.waitingForSigned))
    expect(rowFixed('P-73')).toContain(quoted(W.SCAN_LINE.offlineSign))
    expect(rowFixed('P-91')).toContain(quoted(W.SCANNER.pasteTheTextOf))
  })

  it('story 16: every other SCANNER word is pinned as written', () => {
    // P-57 (EXPERIENCE.md): "today's scanner words", reused verbatim, just relocated
    // out of QrScanner.tsx's own inline literals into this one fill()-based home.
    expect(row('P-57')).toContain(quoted(W.SCANNER.scanWithCamera))
    expect(row('P-57')).toContain(quoted(W.SCANNER.stopTheCamera))
    // No source file for the rest (shipped before any P-number existed, or this
    // story's own invented a11y label): pinned as the literals they are.
    expect(W.SCANNER.usePastedText).toBe('Use the pasted text')
    expect(W.SCANNER.pasteFirst).toBe('Paste the text first.')
    expect(W.SCANNER.cannotScanFallback).toBe('This browser cannot scan a QR code, so paste the text of {payload} instead.')
    expect(W.SCANNER.cameraUnsupported).toBe('This browser cannot scan a QR code. Paste the text instead.')
    expect(W.SCANNER.switchLabel).toBe('Scan or paste {payload}')
  })

  it('story 15 (CAP-21): the offline P-74 form is shown above the field list when a pasted Unsigned Transaction names no Network', () => {
    expect(row('P-74')).toContain(quoted(W.NETWORK_NOT_NAMED))
  })

  it('story 11: W2 is the spec\'s words, verbatim; P-31\'s three refusals are in its row', () => {
    const flat = FIXED.replace(/\s+/g, ' ')
    expect(flat).toContain(quoted(W.W2_SENTENCE))
    const p31 = row('P-31')
    expect(p31).toContain('`temBAD_REGKEY` is a **failed** outcome')
    expect(p31).toContain(`: ${quoted(W.LEDGER_REFUSAL.temBAD_REGKEY)}`)
    expect(p31).toContain(`${quoted(W.LEDGER_REFUSAL.tecNO_ALTERNATIVE_KEY)} · ${quoted(W.LEDGER_REFUSAL.tecNEED_MASTER_KEY)}`)
    expect(p31).toContain('`tecNO_ALTERNATIVE_KEY` and `tecNEED_MASTER_KEY` are **claimed** outcomes')
  })

  it.each([
    ['P-47', W.SET_A_REGULAR_KEY],
    ['P-47', W.REMOVE_THE_REGULAR_KEY],
    ['P-47', W.TURN_OFF_THE_MASTER_KEY],
    ['P-47', W.TURN_ON_THE_MASTER_KEY],
    ['P-50', W.TEST_ELSEWHERE],
  ])('story 11: the Keys plate\'s %s holds %s', (id, words) => {
    expect(row(id)).toContain(quoted(words))
  })

  // Story 17 (CAP-18, CAP-19): the round guide's progress page, step pages and question
  // pages. P-68 itself is tested against both step tables in `round-steps.test.ts`.
  it('story 17: P-66, P-67, P-75 to P-77, P-83 to P-85, P-87, P-89 and P-90 hold the approved words, from consequence-texts.md', () => {
    expect(rowFixed('P-66')).toContain(quoted(W.STEPS_TABLE_NAME))
    expect(rowFixed('P-67')).toContain(quoted(W.STEP_STATUS.done))
    expect(rowFixed('P-67')).toContain(quoted(W.STEP_STATUS.now))
    expect(rowFixed('P-67')).toContain(quoted(W.STEP_NUMBER_LABEL))
    expect(rowFixed('P-75')).toContain(quoted(W.STEP_PAGE_LEGEND))
    expect(rowFixed('P-76')).toContain(quoted(W.BACK_TO_THE_STEPS))
    expect(rowFixed('P-77')).toContain(quoted(W.SHOW_ROW_WORDS.dataToSign))
    expect(rowFixed('P-77')).toContain(quoted(W.SHOW_ROW_WORDS.unsignedTransaction))
    expect(rowFixed('P-77')).toContain(quoted(W.SHOW_ROW_WORDS.signedTransaction))
    expect(rowFixed('P-83')).toContain(quoted(W.RECORD_THE_RESULT))
    expect(rowFixed('P-84')).toContain(quoted(W.RESULT_KEY.sent))
    expect(rowFixed('P-84')).toContain(quoted(W.RESULT_KEY.notSent))
    expect(rowFixed('P-85')).toContain(quoted(W.CHECK_THE_HASH_FIRST))
    expect(rowFixed('P-87')).toContain(quoted(W.WAIT_WORDS.forDataToSign))
    expect(rowFixed('P-87')).toContain(quoted(W.WAIT_WORDS.forSignedTransaction))
    expect(rowFixed('P-87')).toContain(quoted(W.WAIT_WORDS.forResult))
    expect(rowFixed('P-89')).toContain(quoted(W.WAIT_QUESTION.forDataToSign))
    expect(rowFixed('P-89')).toContain(quoted(W.WAIT_QUESTION.forSignedTransaction))
    expect(rowFixed('P-89')).toContain(quoted(W.WAIT_QUESTION.forResult))
    expect(rowFixed('P-90')).toContain(quoted(W.YES))
    expect(rowFixed('P-90')).toContain(quoted(W.NO))
  })

  it('story 17: "Scan {n} of 3", "I know the result" and "Cancel this transaction" are retired, never reused', () => {
    expect(FIXED).toContain('"Scan 1 of 3", "Scan 2 of 3", "Scan 3 of 3"')
    expect(Object.keys(W)).not.toContain('SCAN_COUNT')
    expect(Object.keys(W)).not.toContain('I_KNOW_THE_RESULT')
    expect(Object.keys(W)).not.toContain('CANCEL_THIS_TRANSACTION')
  })

  // Story 19 (CAP-23): the Transmitter-only validity-window strip. P-51 is already
  // covered above (it is reused, not redefined); this is its two new words.
  it('story 19: P-80 and P-81 hold the approved words', () => {
    expect(row('P-80')).toContain(quoted(W.LAST_VALIDATED_LEDGER))
    expect(row('P-81')).toContain(quoted(W.LEDGERS_UNTIL_TIME_LIMIT))
  })
})
