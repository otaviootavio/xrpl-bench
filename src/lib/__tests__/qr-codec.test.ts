import { describe, expect, it } from 'vitest'
import { decode, encode, Wallet } from 'xrpl'
import {
  ASF_DISABLE_MASTER,
  CODE_UNREADABLE,
  PAYLOAD_UR_TYPES,
  TF_SET_NO_RIPPLE,
  dataToSignRawText,
  decodeDataToSign,
  decodeRequest,
  decodeSigned,
  decodeUnsignedForSigning,
  encodeDataToSign,
  encodeRequest,
  encodeSigned,
  encodeUnsigned,
  networkIdOf,
  payloadKindOf,
  requestRawText,
  signedRawText,
  unsignedRawText,
} from '../qr-codec'
import { encodeBytes } from '../ur/cbor'
import { encodeSinglePart } from '../ur/ur'

const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const json = (o: unknown) => encodeBytes(new TextEncoder().encode(JSON.stringify(o)))
/** A payload UR of the given kind holding exactly `o`, for envelopes `encode*` never writes. */
const ur = (kind: keyof typeof PAYLOAD_UR_TYPES, o: unknown) => encodeSinglePart({ type: PAYLOAD_UR_TYPES[kind], cbor: json(o) })
const tx = { TransactionType: 'Payment', Account: 'rA', Destination: 'rB', Amount: '1000000', Sequence: 5, Fee: '12', LastLedgerSequence: 99 }
const UNKNOWN_VERSION = 'That code is from a version of XRPL Bench this one does not understand.'

describe('qr-codec', () => {
  it('round-trips an unsigned payload with the network id from NETWORKS and its ledger index', () => {
    for (const [network, id] of [['mainnet', 0], ['testnet', 1], ['devnet', 2]] as const) {
      expect(networkIdOf(network)).toBe(id)
      const enc = encodeUnsigned({ network, tx, ledgerIndex: 1000 })
      expect(enc.text.startsWith('ur:xrplbench-unsigned/')).toBe(true)
      expect(decodeUnsignedForSigning(enc.text)).toEqual({ ok: true, value: { v: 1, network_id: id, network, ledger_index: 1000, tx } })
    }
  })

  it('round-trips a signed payload', () => {
    const enc = encodeSigned({ network: 'testnet', txBlob: '12AB' })
    expect(enc.text.startsWith('ur:xrplbench-signed/')).toBe(true)
    expect(decodeSigned(enc.text)).toEqual({ ok: true, value: { v: 1, network_id: 1, network: 'testnet', tx_blob: '12AB' } })
  })

  it('a signed envelope names its Network; a code without a known one is refused (OS-FR-9)', () => {
    const main = encodeSigned({ network: 'mainnet', txBlob: 'AB' })
    expect(decodeSigned(main.text)).toMatchObject({ ok: true, value: { network: 'mainnet', network_id: 0 } })
    // No network_id: an older version, said so.
    expect(decodeSigned(ur('s', { v: 1, tx_blob: 'AB' }))).toEqual({ ok: false, kind: 'unknown-version', reason: UNKNOWN_VERSION })
    for (const id of [3, 1.5, '1', 1024]) {
      expect(decodeSigned(ur('s', { v: 1, network_id: id, tx_blob: 'AB' }))).toMatchObject({ ok: false, kind: 'bad-network' })
    }
  })

  it('a `network_id` of `null` is "legitimately not named" (story 15, CAP-21), never an older build and never bad-network', () => {
    expect(decodeSigned(ur('s', { v: 1, network_id: null, tx_blob: 'AB' }))).toEqual({ ok: true, value: { v: 1, network_id: null, network: null, tx_blob: 'AB' } })
    expect(decodeUnsignedForSigning(ur('u', { v: 1, network_id: null, ledger_index: 1, tx }))).toEqual({
      ok: true,
      value: { v: 1, network_id: null, network: null, ledger_index: 1, tx },
    })
  })

  it('carries non-ASCII text intact', () => {
    const enc = encodeUnsigned({ network: 'testnet', tx: { ...tx, Memo: 'é€' }, ledgerIndex: 7 })
    const dec = decodeUnsignedForSigning(enc.text)
    expect(dec.ok && dec.value.tx.Memo).toBe('é€')
  })

  it('rejects an unknown version in the body', () => {
    expect(decodeUnsignedForSigning(ur('u', { v: 2, network_id: 0, ledger_index: 1, tx }))).toMatchObject({ ok: false, kind: 'unknown-version' })
    expect(decodeSigned(ur('s', { v: 2, network_id: 0, tx_blob: 'AB' }))).toMatchObject({ ok: false, kind: 'unknown-version' })
  })

  it('rejects the wrong kind in both directions', () => {
    const u = encodeUnsigned({ network: 'testnet', tx, ledgerIndex: 1 })
    const s = encodeSigned({ network: 'testnet', txBlob: 'AB' })
    expect(decodeSigned(u.text)).toMatchObject({ ok: false, kind: 'wrong-kind' })
    expect(decodeUnsignedForSigning(s.text)).toMatchObject({ ok: false, kind: 'wrong-kind' })
  })

  it('rejects malformed text without throwing', () => {
    for (const bad of ['', 'hello', 'ur:xrplbench-unsigned/', null, 42, undefined]) {
      expect(decodeUnsignedForSigning(bad)).toMatchObject({ ok: false })
      expect(decodeSigned(bad)).toMatchObject({ ok: false })
    }
    expect(decodeUnsignedForSigning(ur('u', { v: 1, network_id: 0, ledger_index: 1 }))).toMatchObject({ ok: false, kind: 'malformed' })
    expect(decodeSigned(ur('s', { v: 1, network_id: 1, tx_blob: 'not hex' }))).toMatchObject({ ok: false, kind: 'malformed' })
    expect(decodeSigned(ur('s', { v: 1, network_id: 1, tx_blob: '' }))).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('two-device signing\'s unsigned envelope (no ledger index) is malformed', () => {
    expect(decodeUnsignedForSigning(ur('u', { v: 1, network_id: 1, tx }))).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('rejects a non-integer or unknown network_id', () => {
    for (const id of [3, -1, 1.5, '1', 1024]) {
      expect(decodeUnsignedForSigning(ur('u', { v: 1, network_id: id, ledger_index: 1, tx }))).toMatchObject({ ok: false, kind: 'bad-network' })
    }
  })

  it('refuses nothing for its size (OS-FR-24), only text past the decoder bound', () => {
    const big = encodeUnsigned({ network: 'testnet', tx: { ...tx, Memo: 'x'.repeat(10_000) }, ledgerIndex: 1 })
    expect(decodeUnsignedForSigning(big.text)).toMatchObject({ ok: true, value: { tx: { Memo: 'x'.repeat(10_000) } } })
    expect(decodeSigned(encodeSigned({ network: 'testnet', txBlob: 'AB'.repeat(5000) }).text)).toMatchObject({ ok: true })
    expect(decodeUnsignedForSigning('ur:xrplbench-unsigned/' + 'ae'.repeat(70_000))).toEqual({ ok: false, kind: 'malformed', reason: CODE_UNREADABLE })
  })

  it('an older build\'s single-code form (FR-78, retired by story 12) is answered as an unknown version, never read', () => {
    const older = [
      `xrplbench:1:u:${b64({ v: 1, network_id: 1, tx })}`,
      `xrplbench:1:s:${b64({ v: 1, network_id: 0, tx_blob: 'AB' })}`,
      `xrplbench:1:s:${b64({ v: 1, tx_blob: 'AB' })}`,
      `xrplbench:2:u:${b64({ v: 2, network_id: 0, tx })}`,
      'xrplbench:1:u:***',
    ]
    for (const text of older) {
      expect(decodeSigned(text)).toEqual({ ok: false, kind: 'unknown-version', reason: UNKNOWN_VERSION })
      expect(decodeUnsignedForSigning(text)).toEqual({ ok: false, kind: 'unknown-version', reason: UNKNOWN_VERSION })
      expect(payloadKindOf(text)).toBeNull()
    }
  })

  it('reads a UR whatever its case, and refuses a frame, a bad checksum, a foreign or unknown UR type', () => {
    const enc = encodeUnsigned({ network: 'testnet', tx, ledgerIndex: 1 })
    expect(decodeUnsignedForSigning(enc.text.toUpperCase())).toEqual(decodeUnsignedForSigning(enc.text))
    // One frame of an animated code is not a payload: the scanner joins frames first.
    expect(decodeUnsignedForSigning('ur:xrplbench-unsigned/1-3/lpadaxcfaxhlcyynvdtbhfhdcxaeaeaeae')).toMatchObject({ ok: false, kind: 'malformed', reason: CODE_UNREADABLE })
    const flipped = enc.text.slice(0, -1) + (enc.text.endsWith('a') ? 'e' : 'a')
    expect(decodeUnsignedForSigning(flipped)).toMatchObject({ ok: false, kind: 'malformed' })
    expect(decodeUnsignedForSigning(encodeSinglePart({ type: 'bytes', cbor: json({ v: 1, network_id: 1, ledger_index: 1, tx }) }))).toMatchObject({
      ok: false,
      reason: 'That is not an XRPL Bench signing code.',
    })
    // A kind a later build may write; `xrplbench-request` is a known kind since story 6.
    expect(decodeUnsignedForSigning(encodeSinglePart({ type: 'xrplbench-later', cbor: json({ v: 1 }) }))).toMatchObject({ ok: false, kind: 'unknown-version' })
    expect(decodeUnsignedForSigning(encodeSinglePart({ type: 'xrplbench-request', cbor: json({ v: 1 }) }))).toMatchObject({ ok: false, kind: 'wrong-kind' })
    // The message must be exactly one CBOR byte string.
    expect(decodeUnsignedForSigning(encodeSinglePart({ type: PAYLOAD_UR_TYPES.u, cbor: Uint8Array.from([0x01]) }))).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('ignores whitespace and line breaks inside a pasted payload', () => {
    const text = encodeUnsigned({ network: 'testnet', tx, ledgerIndex: 1 }).text
    const wrapped = `  ${text.slice(0, 20)}\n${text.slice(20, 40)} \r\n${text.slice(40)}\n`
    expect(decodeUnsignedForSigning(wrapped)).toEqual(decodeUnsignedForSigning(text))
    expect(decodeUnsignedForSigning(wrapped).ok).toBe(true)
  })
})

/**
 * Story 14 (CAP-20, round-guide.md "Hand-off plate"): a raw-JSON paste is read exactly like a
 * scanned UR code — the same per-kind decoder, never a looser path — so a build made from one
 * is identical to a build made from the other.
 */
describe('qr-codec: raw-JSON payloads (story 14)', () => {
  const ACCOUNT = Wallet.generate().address
  const DEST = Wallet.generate().address
  const REQUEST_ID = '11'.repeat(16)
  const BUILD_HASH = '22'.repeat(32)
  const requestTx = { TransactionType: 'Payment' as const, Account: ACCOUNT, Destination: DEST, Amount: '1000000' }

  it.each([
    [
      'Payment',
      (w: InstanceType<typeof Wallet>) => ({
        TransactionType: 'Payment',
        Account: w.classicAddress,
        Destination: w.classicAddress,
        Amount: '1000000',
        Fee: '12',
        Sequence: 1,
        LastLedgerSequence: 99999,
      }),
    ],
    [
      'TrustSet',
      (w: InstanceType<typeof Wallet>) => ({
        TransactionType: 'TrustSet',
        Account: w.classicAddress,
        LimitAmount: { currency: 'USD', issuer: Wallet.generate().classicAddress, value: '1000' },
        Flags: TF_SET_NO_RIPPLE,
        Fee: '12',
        Sequence: 1,
        LastLedgerSequence: 99999,
      }),
    ],
    [
      'AccountSet (ASF_DISABLE_MASTER)',
      (w: InstanceType<typeof Wallet>) => ({
        TransactionType: 'AccountSet',
        Account: w.classicAddress,
        SetFlag: ASF_DISABLE_MASTER,
        Fee: '12',
        Sequence: 1,
        LastLedgerSequence: 99999,
      }),
    ],
    [
      'SetRegularKey',
      (w: InstanceType<typeof Wallet>) => ({
        TransactionType: 'SetRegularKey',
        Account: w.classicAddress,
        RegularKey: Wallet.generate().classicAddress,
        Fee: '12',
        Sequence: 1,
        LastLedgerSequence: 99999,
      }),
    ],
  ])("encode(decode(blob)) reproduces the exact blob (case aside) for a signed %s: the assumption signedRawText's round trip depends on, for every shape the offline round signs", (_name, txOf) => {
    const w = Wallet.generate()
    const signed = w.sign(txOf(w) as never)
    expect(encode(decode(signed.tx_blob) as never).toUpperCase()).toBe(signed.tx_blob.toUpperCase())
  })

  it('an Unsigned raw-JSON text decodes identically to the matching UR', () => {
    const input = { network: 'testnet' as const, tx, ledgerIndex: 1000 }
    const raw = unsignedRawText(input)
    expect(payloadKindOf(raw)).toBe('u')
    expect(decodeUnsignedForSigning(raw)).toEqual(decodeUnsignedForSigning(encodeUnsigned(input).text))
    expect(decodeUnsignedForSigning(raw)).toEqual({ ok: true, value: { v: 1, network_id: 1, network: 'testnet', ledger_index: 1000, tx } })
  })

  it('a Signed raw-JSON text decodes to the same Network and the same blob as the matching UR', () => {
    const w = Wallet.generate()
    const signed = w.sign({
      TransactionType: 'Payment',
      Account: w.classicAddress,
      Destination: w.classicAddress,
      Amount: '1000000',
      Fee: '12',
      Sequence: 1,
      LastLedgerSequence: 99999,
    } as never)
    const input = { network: 'mainnet' as const, txBlob: signed.tx_blob }
    const raw = signedRawText(input)
    expect(payloadKindOf(raw)).toBe('s')
    expect(decodeSigned(raw)).toEqual(decodeSigned(encodeSigned(input).text))
    expect(decodeSigned(raw)).toMatchObject({ ok: true, value: { network: 'mainnet', tx_blob: signed.tx_blob.toUpperCase() } })
  })

  it('a Request raw-JSON text decodes identically to the matching UR', () => {
    const input = { network: 'testnet' as const, requestId: REQUEST_ID, buildHash: BUILD_HASH, account: ACCOUNT, tx: requestTx }
    const raw = requestRawText(input)
    expect(payloadKindOf(raw)).toBe('r')
    expect(decodeRequest(raw)).toEqual(decodeRequest(encodeRequest(input).text))
    expect(decodeRequest(raw)).toMatchObject({ ok: true })
  })

  it('a Data to Sign raw-JSON text decodes identically to the matching UR, with and without key state', () => {
    const base = { network: 'testnet' as const, requestId: REQUEST_ID, buildHash: BUILD_HASH, sequence: 5, fee: '12', ledgerIndex: 1000 }
    for (const input of [base, { ...base, keyState: { regular_key: null, master_key: 'on', signer_list: null } as const }]) {
      const raw = dataToSignRawText(input)
      expect(payloadKindOf(raw)).toBe('d')
      expect(decodeDataToSign(raw)).toEqual(decodeDataToSign(encodeDataToSign(input).text))
      expect(decodeDataToSign(raw)).toMatchObject({ ok: true })
    }
  })

  it('refuses an extra key in xrplBench, on both Unsigned and Signed, as malformed', () => {
    const unsignedBody = JSON.parse(unsignedRawText({ network: 'testnet', tx, ledgerIndex: 1000 }))
    expect(decodeUnsignedForSigning(JSON.stringify({ ...unsignedBody, xrplBench: { ...unsignedBody.xrplBench, extra: 1 } }))).toMatchObject({
      ok: false,
      kind: 'malformed',
    })
    const w = Wallet.generate()
    const signedTx = w.sign({
      TransactionType: 'Payment',
      Account: w.classicAddress,
      Destination: w.classicAddress,
      Amount: '1000000',
      Fee: '12',
      Sequence: 1,
      LastLedgerSequence: 99999,
    } as never)
    const signedBody = JSON.parse(signedRawText({ network: 'testnet', txBlob: signedTx.tx_blob }))
    expect(decodeSigned(JSON.stringify({ ...signedBody, xrplBench: { ...signedBody.xrplBench, extra: 1 } }))).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('refuses an extra top-level key on Request and Data to Sign raw text as malformed (never silently dropped)', () => {
    const reqInput = { network: 'testnet' as const, requestId: REQUEST_ID, buildHash: BUILD_HASH, account: ACCOUNT, tx: requestTx }
    const reqBody = JSON.parse(requestRawText(reqInput))
    expect(decodeRequest(JSON.stringify({ ...reqBody, extra: 1 }))).toMatchObject({ ok: false, kind: 'malformed' })
    const dataInput = { network: 'testnet' as const, requestId: REQUEST_ID, buildHash: BUILD_HASH, sequence: 5, fee: '12', ledgerIndex: 1000 }
    const dataBody = JSON.parse(dataToSignRawText(dataInput))
    expect(decodeDataToSign(JSON.stringify({ ...dataBody, extra: 1 }))).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('refuses a raw-JSON body whose keys span more than one shape, never guessing one over the other', () => {
    const unsignedBody = JSON.parse(unsignedRawText({ network: 'testnet', tx, ledgerIndex: 1000 }))
    // `xrplBench` (Unsigned/Signed) alongside a Request's own keys (`tx`, `account`).
    const withRequestKeys = JSON.stringify({ ...unsignedBody, tx: requestTx, account: ACCOUNT })
    expect(payloadKindOf(withRequestKeys)).toBeNull()
    expect(decodeUnsignedForSigning(withRequestKeys)).toEqual({ ok: false, kind: 'malformed', reason: 'That is not an XRPL Bench signing code.' })
    // `xrplBench` alongside Data to Sign's own keys (`sequence`, `fee`, `ledgerIndex`).
    const withDataToSignKeys = JSON.stringify({ ...unsignedBody, sequence: 5, fee: '12', ledgerIndex: 1000 })
    expect(payloadKindOf(withDataToSignKeys)).toBeNull()
    expect(decodeSigned(withDataToSignKeys)).toEqual({ ok: false, kind: 'malformed', reason: 'That is not an XRPL Bench signing code.' })
  })

  it('a known network in xrplBench that is not the wallet\'s decodes fine (the screen judges the mismatch); an unknown label is bad-network', () => {
    const base = JSON.parse(unsignedRawText({ network: 'testnet', tx, ledgerIndex: 1000 }))
    expect(decodeUnsignedForSigning(JSON.stringify({ ...base, xrplBench: { ...base.xrplBench, network: 'mainnet' } }))).toMatchObject({
      ok: true,
      value: { network: 'mainnet' },
    })
    expect(decodeUnsignedForSigning(JSON.stringify({ ...base, xrplBench: { ...base.xrplBench, network: 'not-a-network' } }))).toMatchObject({
      ok: false,
      kind: 'bad-network',
    })
  })

  it('a missing xrplBench on Unsigned or Signed raw text is read as a bare transaction naming no Network (story 15, CAP-21)', () => {
    expect(decodeUnsignedForSigning(JSON.stringify(tx))).toEqual({
      ok: true,
      value: { v: 1, network_id: null, network: null, ledger_index: null, tx },
    })
  })

  it('a body matching no recognizable shape at all is still refused as malformed, never guessed as a bare tx (story 15)', () => {
    // No `xrplBench`, no Request/Data-to-Sign shape, and missing `Account`: not a bare tx either.
    const { Account: _unused, ...noAccount } = tx
    expect(payloadKindOf(JSON.stringify(noAccount))).toBeNull()
    expect(decodeUnsignedForSigning(JSON.stringify(noAccount))).toEqual({ ok: false, kind: 'malformed', reason: 'That is not an XRPL Bench signing code.' })
  })

  // Story 15 (CAP-21): the Transmit paste field accepts, in addition to today's forms, a bare
  // hex `tx_blob` and a Signed JSON with no `xrplBench`; the offline Sign paste/scan field
  // accepts a bare Unsigned JSON the same way. Neither names a Network: `network`/`network_id`
  // decode as `null`, the explicit "not named" sentinel.
  const w = Wallet.generate()
  const bareSigned = w.sign({
    TransactionType: 'Payment' as const,
    Account: w.classicAddress,
    Destination: w.classicAddress,
    Amount: '1000000',
    Fee: '12',
    Sequence: 1,
    LastLedgerSequence: 99999,
  } as never)

  it('a bare hex tx_blob pasted with no envelope decodes as Signed, naming no Network', () => {
    expect(payloadKindOf(bareSigned.tx_blob)).toBe('s')
    expect(decodeSigned(bareSigned.tx_blob)).toEqual({
      ok: true,
      value: { v: 1, network_id: null, network: null, tx_blob: bareSigned.tx_blob.toUpperCase() },
    })
  })

  it('a deliberately lowercase pasted hex blob is normalized to uppercase, like every other Signed-decode path', () => {
    const lower = bareSigned.tx_blob.toLowerCase()
    expect(lower).not.toBe(bareSigned.tx_blob) // sanity: the fixture really does contain letters to case-flip
    expect(decodeSigned(lower)).toMatchObject({ ok: true, value: { tx_blob: bareSigned.tx_blob.toUpperCase() } })
  })

  it('an xrplBench wrapper that IS present but carries a literal null for its own field is malformed, never read as "not named"', () => {
    const signedRaw = JSON.parse(signedRawText({ network: 'testnet', txBlob: bareSigned.tx_blob }))
    expect(decodeSigned(JSON.stringify({ ...signedRaw, xrplBench: { network: null } }))).toMatchObject({ ok: false, kind: 'malformed' })
    const unsignedRaw = JSON.parse(unsignedRawText({ network: 'testnet', tx, ledgerIndex: 1000 }))
    expect(decodeUnsignedForSigning(JSON.stringify({ ...unsignedRaw, xrplBench: { ...unsignedRaw.xrplBench, network: null } }))).toMatchObject({ ok: false, kind: 'malformed' })
    expect(decodeUnsignedForSigning(JSON.stringify({ ...unsignedRaw, xrplBench: { ...unsignedRaw.xrplBench, ledgerIndex: null } }))).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('a hex blob pasted on the Unsigned (offline Sign) kind is wrong-kind, never read as if it were one', () => {
    expect(decodeUnsignedForSigning(bareSigned.tx_blob)).toMatchObject({ ok: false, kind: 'wrong-kind' })
  })

  it('an odd-length or non-hex string is never recognized as a bare blob, and is refused as not a code', () => {
    expect(payloadKindOf('AB')).toBe('s') // sanity: a short even-length hex string does resolve to 's'
    expect(payloadKindOf('ABC')).toBeNull() // odd length: not hex-blob-recognized
    expect(decodeSigned('ABC')).toMatchObject({ ok: false, kind: 'malformed' })
    expect(decodeSigned('not hex at all!!')).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('today\'s Signed Text with the xrplBench key deleted decodes identically to the bare hex blob', () => {
    const rawWithXrplBench = JSON.parse(signedRawText({ network: 'testnet', txBlob: bareSigned.tx_blob }))
    const { xrplBench: _xb, ...bareBody } = rawWithXrplBench
    const raw = JSON.stringify(bareBody)
    expect(payloadKindOf(raw)).toBe('s')
    expect(decodeSigned(raw)).toEqual(decodeSigned(bareSigned.tx_blob))
  })

  it('today\'s Unsigned Text with the xrplBench key deleted decodes as Unsigned, naming no Network and no ledger index', () => {
    const rawWithXrplBench = JSON.parse(unsignedRawText({ network: 'testnet', tx, ledgerIndex: 1000 }))
    const { xrplBench: _xb, ...bareBody } = rawWithXrplBench
    const raw = JSON.stringify(bareBody)
    expect(payloadKindOf(raw)).toBe('u')
    expect(decodeUnsignedForSigning(raw)).toEqual({ ok: true, value: { v: 1, network_id: null, network: null, ledger_index: null, tx: bareBody } })
  })

  it('a bare Signed JSON is told apart from a bare Unsigned JSON by TxnSignature alone, screen-agnostically', () => {
    const unsignedBare = { TransactionType: 'Payment', Account: 'rA', Destination: 'rB', Amount: '1000000' }
    expect(payloadKindOf(JSON.stringify(unsignedBare))).toBe('u')
    const signedBare = decode(bareSigned.tx_blob)
    expect('TxnSignature' in signedBare).toBe(true)
    expect(payloadKindOf(JSON.stringify(signedBare))).toBe('s')
  })

  it('a bare tx whose own shape cannot be re-encoded is malformed, not silently dropped', () => {
    // TxnSignature present: rawKindOf resolves this to Signed, but the binary codec cannot
    // encode a non-numeric Amount, so it is refused rather than silently passed through.
    const notATx = { TransactionType: 'Payment', Account: 'rA', Destination: 'rB', Amount: 'not an amount', TxnSignature: 'AB' }
    expect(payloadKindOf(JSON.stringify(notATx))).toBe('s')
    expect(decodeSigned(JSON.stringify(notATx))).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('refuses the wrong kind of raw-JSON text, exactly as it would a wrong-kind UR', () => {
    const dataToSignText = dataToSignRawText({ network: 'testnet', requestId: REQUEST_ID, buildHash: BUILD_HASH, sequence: 5, fee: '12', ledgerIndex: 1000 })
    expect(decodeUnsignedForSigning(dataToSignText)).toMatchObject({ ok: false, kind: 'wrong-kind' })
    expect(decodeSigned(dataToSignText)).toMatchObject({ ok: false, kind: 'wrong-kind' })
  })

  it('refuses malformed JSON, and anything past the text bound, exactly as "not a code"', () => {
    expect(decodeUnsignedForSigning('{not json')).toEqual({ ok: false, kind: 'malformed', reason: 'That is not an XRPL Bench signing code.' })
    expect(payloadKindOf('{not json')).toBeNull()
    const huge = unsignedRawText({ network: 'testnet', tx: { ...tx, Memo: 'x'.repeat(200_000) }, ledgerIndex: 1 })
    expect(payloadKindOf(huge)).toBeNull()
    expect(decodeUnsignedForSigning(huge)).toMatchObject({ ok: false, kind: 'malformed' })
  })

  it('ignores whitespace inside a string value of a raw-JSON paste (never the all-whitespace-stripped form a UR takes)', () => {
    const withSpace = { ...tx, Memo: 'two words' }
    const raw = unsignedRawText({ network: 'testnet', tx: withSpace, ledgerIndex: 1000 })
    expect(decodeUnsignedForSigning(raw)).toMatchObject({ ok: true, value: { tx: withSpace } })
  })
})
