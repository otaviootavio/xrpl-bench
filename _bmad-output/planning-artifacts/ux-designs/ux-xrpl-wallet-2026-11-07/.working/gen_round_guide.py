"""Round guide mock (owner feedback 2026-11-15): the step strip with the device on
every step, the QR / Text switch and the Copy key on every hand-off plate.

Reuses the primitives and CSS of gen_mocks.py (only its definitions run, never its
page writes). Every draft string is in DRAFT below, so the mock and the spine's
P-66..P-88 rows read from one place. Approved strings are copied, never reworded.
Usage: python3 gen_round_guide.py <repo-root> <out-dir>
"""
import pathlib, re, sys

HERE = pathlib.Path(__file__).parent
src = (HERE / 'gen_mocks.py').read_text()
cut = src.index("\npage('")
ns = {'__name__': 'gen_mocks_defs'}
exec(compile(src[:cut], 'gen_mocks.py', 'exec'), ns)
esc, plate, k, keys, phone, qr, alert, stamps_net, fl = (ns[n] for n in ('esc', 'plate', 'k', 'keys', 'phone', 'qr', 'alert', 'stamps_net', 'fl'))
OUT = pathlib.Path(sys.argv[2])

# ---------- approved strings (copied; never reworded) ----------
P9 = 'Scan this code with the Transmitter wallet on your online device.'
P10_KEY = 'Change the transaction'
P11 = 'Scan the data to sign from the Transmitter wallet.'
P12_1 = 'The app did not send this transaction. To send it, scan this code with the Transmitter wallet.'
P12_2_T = 'This transaction is valid until ledger {n}. That is approximately {duration} after {time}.'
P24_T = 'WARNING: This signed transaction is valid until ledger {n}. Until then, a person who has it can send it.'
P13_TX_T = 'Time limit: {n} ledgers'

# ---------- one ledger and time line per flow (critique P1-3, 2026-11-15) ----------
# The Transmitter read ledger LEDGER_INDEX at TIME. Each flow has one LastLedgerSequence; every
# view (request/data/unsigned/signed JSON, review, well, P-12, P-24, Transmit page) reads it here.
LEDGER_INDEX = 91204227
TIME = '14:02'
LLS = {'R1': '91204377', 'R2': '91204377'}
WINDOW = {r: int(v) - LEDGER_INDEX for r, v in LLS.items()}
assert WINDOW == {'R1': 150, 'R2': 150}  # owner 2026-11-15: 150 ledgers on both routes (OFFLINE_LEDGER_WINDOW)
assert abs(WINDOW['R1'] * 4 - 600) < 60  # ~4 s a ledger: 150 ledgers is the approved "10 minutes"
# {duration} of P-12: the window is 150 ledgers on both routes (owner 2026-11-15, Open Question 15
# resolved), so the approved "10 minutes" fills it on both. P-13 keeps each route's approved form:
# "approximately 10 minutes" (Offline-builds), "{n} ledgers" (Transmitter-builds).
DURATION = {'R1': '10 minutes', 'R2': '10 minutes'}
P12_2 = {r: P12_2_T.format(n=LLS[r], duration=DURATION[r], time=TIME) for r in LLS}
P24 = {r: P24_T.format(n=LLS[r]) for r in LLS}
assert P12_2['R1'] == 'This transaction is valid until ledger 91204377. That is approximately 10 minutes after 14:02.'
assert P12_2['R2'] == P12_2['R1']
P33 = 'Scan this code with the offline wallet. Then scan the signed code from the offline wallet.'
P57_DATA = 'Scan this code with the offline wallet.'
P3 = 'Sign a transaction from your Transmitter wallet'
P64_CAP = 'This code has more than one frame. Keep the camera on the code until the other device reads all of it.'
P65 = 'The app read {n} percent of the code.'
P65_DONE = 'The app read the code.'
STOP_CAMERA = 'Stop the camera'

# ---------- drafts (NOT approved; ASD-STE100) ----------
DRAFT = {
    'P-66': 'Steps',
    'P-67-done': 'Done',
    'P-67-now': 'Now',
    # Owner 2026-11-15 (per-phone lists): each phone has its OWN numbered list for the round, in its own
    # words, from its own point of view. An own step is this phone's imperative (make, show a code, scan
    # a code, sign, send, record the result). A WAITING step (P-87) names what the other phone must do
    # before this phone's next own step; the person marks it complete with its key (P-88). The lists of
    # the two phones need not match in length or words. The who-acts tag (P-68 device words, P-86
    # "Both") is withdrawn: an own step is "this phone" by its imperative, and a waiting step names the
    # other phone in its words. P-68 is now the own-step words per phone (below).
    'R1-off': ['Make the transaction.', 'Show the request.', 'P-87-tx-data', 'Scan the data to sign.',
               'Sign the transaction.', 'Show the signed transaction.', 'P-87-tx-result', 'Record the result.'],
    'R1-tx': ['Scan the request.', 'Show the data to sign.', 'P-87-off-sign', 'Scan the signed transaction.',
              'Send the transaction.'],
    'R2-tx': ['Make the transaction.', 'Show the unsigned transaction.', 'P-87-off-sign', 'Scan the signed transaction.',
              'Send the transaction.'],
    'R2-off': ['Scan the unsigned transaction.', 'Sign the transaction.', 'Show the signed transaction.',
               'P-87-tx-result', 'Record the result.'],
    'P-70-qr': 'QR code',
    'P-70-text': 'Text',
    'P-71-key': 'Copy the text',
    'P-71-done': 'The app copied the text.',
    'P-72': 'This text has the same data as the code. If you cannot scan the code, paste this text in the other wallet.',
    # Changed 2026-11-15 (per-phone lists): the who-acts tag left the legend with P-68/P-86.
    'P-75': 'Step {n} of {total}',
    'P-76': 'Back to the steps',
    'P-77-data': 'Show the data to sign',
    'P-77-signed': 'Show the signed transaction',
    'P-77-unsigned': 'Show the unsigned transaction',
    'P-79-off': 'The offline wallet starts',
    'P-79-tx': 'The Transmitter starts',
    'P-74-tx': 'This transaction does not name a network. The app sends it on {net}.',
    'P-74-off': 'This transaction does not name a network. The app signs it for {net}.',
    'P-73-tx-idle': 'Scan a code from the offline wallet.',
    'P-73-tx-signed': 'Scan the signed transaction from the offline wallet.',
    'P-73-off-unsigned': 'Scan the unsigned transaction from the Transmitter wallet.',
    'P-80': 'Last validated ledger: {n}',
    'P-81': '{n} ledgers until the time limit',
    'P-82': 'Network: {net}, not checked',
    # Owner 2026-11-15: the round ends on the offline phone with its own last step. The step words
    # echo the approved P-18 line ("... until you record the result"). The keys are the user's report
    # of what the Transmitter showed (this phone never reads the outcome); they do not reuse P-67
    # "Done". The retry key is the approved P-18 "Start the request again" (same behaviour), not a draft.
    'P-83': 'Record the result.',
    'P-84-sent': 'The transaction was sent',
    'P-84-not': 'The transaction was not sent',
    'P-85': 'If you do not know the result, check the transaction hash on the Transmitter wallet first.',
    # Waiting steps (owner 2026-11-15). STE: imperative "Wait for ...", never the progressive "Waiting".
    'P-87-tx-data': 'Wait for the Transmitter to show the data to sign.',
    'P-87-off-sign': 'Wait for the offline wallet to sign the transaction and show it.',
    'P-87-tx-result': 'Wait for the Transmitter to send the transaction and show the result.',
    # The key that completes a waiting step: the person's report of what the other phone shows now.
    # Not P-67 "Done" (one word, one meaning). The result key never says "sent": the Transmitter's
    # result can be Expired or Unknown; "Record the result." is where sent / not sent is chosen.
    'P-88-tx-data': 'The Transmitter shows the data to sign',
    'P-88-off-sign': 'The offline wallet shows the signed transaction',
    'P-88-tx-result': 'The Transmitter shows the result',
}
SEND_WORDS = 'Send the transaction.'
assert DRAFT['R1-off'][-1] == DRAFT['R2-off'][-1] == DRAFT['P-83']
assert DRAFT['R1-tx'][-1] == DRAFT['R2-tx'][-1] == SEND_WORDS
assert [len(DRAFT[x]) for x in ('R1-off', 'R1-tx', 'R2-tx', 'R2-off')] == [8, 5, 5, 5]
NAME = {'off': 'Offline wallet', 'tx': 'Transmitter wallet'}  # storyboard labels only (not app strings)

def steps(route, here):
    """This phone's list: (words, kind) per step; kind is 'own' or 'wait'."""
    out = []
    for w in DRAFT[f'{route}-{here}']:
        out.append((DRAFT[w], 'wait', w.replace('P-87', 'P-88')) if w.startswith('P-87') else (w, 'own', None))
    return out

def total(route, here):
    return len(DRAFT[f'{route}-{here}'])


EXTRA_CSS = """
.k.ic{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.hdr{padding-bottom:10px}
.hdr .k{flex:none}
/* Wallet identity (owner 2026-11-16: the one-line stamp row "is just ugly"). The shipped WalletCard
   anatomy: the wallet name is the primary text, then one quiet row under it: the kind as the shipped
   outline stamp (1px edge, KindStamp), the Network label, and Real funds on Mainnet. No hairline. */
.ident{display:flex;flex-direction:column;gap:6px;min-width:0;margin-bottom:8px}
.ident .wname{margin:0;font-weight:600;font-size:1rem;line-height:1.25;overflow-wrap:anywhere}
.ident .irow{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-width:0}
.ident .stamp,.ident .netlabel{white-space:nowrap}
.ident .stamp.kind{white-space:normal;overflow-wrap:anywhere;max-width:100%}
.phone{gap:16px}
.k.wide{display:inline-flex;align-items:center;justify-content:center;width:auto;max-width:100%;align-self:flex-start}
.k.wide.ic{display:inline-flex}
.steptitle{font-weight:600;font-size:1.1875rem;line-height:1.25;margin:0;overflow-wrap:anywhere}
/* The step table (owner 2026-11-16: "the steps should feel like a table ... with the status and a
   call-to-action button"). One grid per row, the same four cells on every row: number, step (the row
   header), status (Done / Now / blank), action. Rows are ruled by scribe hairlines, so the columns read
   as a table; no row is a card. Done rows are quiet (muted, smaller, tighter); later rows are plain ink;
   the current row is the one recess, edge to edge across the table, with the ink-filled Now tag in the
   status column. Only the current row has keys. In a phone-width table the action cell sits under the
   step words (second grid line); from 34rem it takes its own column at the row's end. */
.map{display:flex;flex-direction:column;gap:8px}
.guide{container-type:inline-size;display:flex;flex-direction:column;border-top:1px solid var(--scribe)}
.guide .tr{display:grid;grid-template-columns:1.5rem minmax(0,1fr) auto;grid-template-areas:"n w s" ". a a";column-gap:8px;row-gap:0;align-items:baseline;padding:8px;border-bottom:1px solid var(--scribe)}
.guide .n{grid-area:n;font-family:"Azeret Mono",ui-monospace,monospace;font-size:.75rem;color:var(--muted);font-variant-numeric:tabular-nums}
.guide .rh{grid-area:w;min-width:0;overflow-wrap:anywhere;font-weight:400}
.guide .mk{grid-area:s;justify-self:end;font-weight:600;font-size:.6875rem;line-height:1.2;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.guide .act{grid-area:a;min-width:0}
.guide .tr.done{padding-block:5px}
.guide .tr.done .rh{color:var(--muted);font-size:.8125rem}
.guide .tr.now{background:var(--recess);box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14);padding-block:12px;row-gap:10px}
.guide .tr.now .mk{color:var(--chassis);background:var(--ink);padding:1px 6px;border-radius:1px}
.guide .tr.now .rh{font-weight:600;font-size:1rem;line-height:1.35}
.guide .tr.now .act{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.guide .tr.now .act:empty{display:none}
.guide .tr.now.own .rh{display:flex}
.guide .tr.now .k{display:inline-flex;align-items:center;justify-content:center;max-width:100%}
@container (min-width:34rem){.guide .tr{grid-template-columns:1.5rem minmax(0,1fr) auto minmax(0,auto);grid-template-areas:"n w s a"}.guide .tr.now .act{align-items:flex-end;container-type:normal}}
@container (max-width:14rem){.guide .tr{grid-template-columns:1.5rem minmax(0,1fr);grid-template-areas:"n w" ". s" "a a"}.guide .mk{justify-self:start}.guide .tr.done .mk{margin-top:2px}.guide .tr.now .rh{font-size:.9375rem}}
.roundkeys{display:flex;flex-wrap:wrap;gap:8px;padding-top:8px}
.instrs{display:flex;flex-direction:column;gap:6px}
.instr{margin:0;font-size:.875rem;line-height:1.45;color:var(--ink);overflow-wrap:anywhere}
.stephead{display:flex;flex-direction:column;gap:4px}
.k.primary{min-height:2.25rem;font-size:.8125rem;padding:6px 16px;display:inline-flex;align-items:center;justify-content:center;align-self:flex-start;width:auto;max-width:100%}
.k.primary:not(.commit):not(.danger):not(.out){border:2px solid var(--ink);padding:5px 15px;box-shadow:inset 0 1px 0 0 rgb(255 255 255/.24),0 1px 3px 0 rgb(0 0 0/.4)}
.ptitle{display:flex;flex-direction:column;gap:6px}
.tabs.flow{display:flex;flex-wrap:wrap}
.tabs.flow span{flex:1 1 auto;min-width:0}
.tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.tools .k.sm{padding:4px 10px}
.seg{display:inline-grid;grid-template-columns:1fr 1fr;gap:2px;padding:2px;border:1px solid var(--edge);border-radius:2px;background:var(--chassis);box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14)}
.seg span{font-weight:600;font-size:.6875rem;letter-spacing:.12em;text-transform:uppercase;padding:5px 10px;text-align:center;color:var(--muted);background:transparent;border:1px solid transparent;border-radius:1px}
.seg span.on{background:var(--key);border-color:var(--ink);color:var(--key-legend);font-weight:700;box-shadow:inset 0 1px 0 0 rgb(255 255 255/.24),inset 0 -2px 0 0 var(--ink),0 1px 2px 0 rgb(0 0 0/.35)}
.k.out{background:transparent;box-shadow:0 1px 1px 0 rgb(0 0 0/.12)}
.face{display:flex;flex-direction:column;gap:8px}
.face .qr{align-self:center}
.face .qr.fill{align-self:stretch;padding:0;background:#fff}
.face .qr.fill svg{display:block;width:100%;height:auto;aspect-ratio:1}
.raw{font-family:"Azeret Mono",ui-monospace,monospace;font-size:.75rem;line-height:1.45;background:var(--recess);border-radius:2px;padding:8px 10px 0;border-bottom:8px solid transparent;box-sizing:border-box;box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14);margin:0;white-space:pre-wrap;max-height:calc(1.45em * 11 + 16px);overflow:auto}
.raw .ln{display:block;line-break:anywhere;overflow-wrap:anywhere;padding-inline-start:calc(var(--i) + 2ch);text-indent:calc(-1 * (var(--i) + 2ch))}
.raw .ln .tail{white-space:nowrap}
.screenhead{margin:0;font-weight:600;font-size:1.0625rem;line-height:1.25;overflow-wrap:anywhere}
.al .lt{padding:4px 7px;margin-bottom:8px}
.al.ws p{line-height:1.45}
.al.ws p b{font-weight:600}
.copyrow{display:flex}
.phone .k{max-width:100%;overflow-wrap:anywhere}
.phone .fl dt{overflow-wrap:anywhere}
.copied{font-size:.75rem;color:var(--t-live);margin:0}
.backrow{padding-top:4px}
.backrow.apart{margin-top:8px;padding-top:16px;border-top:1px solid var(--scribe)}
.backrow.apart .k{display:inline-flex;width:auto}
.grp>span{display:inline-block;margin-inline-end:.45em}
.grp>span:last-child{margin-inline-end:0}
.checks{list-style:none;margin:0;padding:8px 10px;display:flex;flex-direction:column;gap:4px;background:var(--recess);border-radius:2px;box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14)}
.checks li{overflow-wrap:anywhere}
.netnote{margin:0;font-weight:600}
.checking{margin:0;font-size:.9375rem;font-weight:600;line-height:1.4;overflow-wrap:anywhere}
.checking .data{font-weight:500}
.txpage{display:flex;flex-direction:column;gap:12px}
.txpage .keys{margin-top:4px}
.viewfinder{position:relative;aspect-ratio:4/3;background:#0b0d0c;border-radius:2px;display:grid;place-items:center;box-shadow:inset 0 2px 5px -1px rgb(0 0 0/.55)}
.viewfinder span{width:58%;aspect-ratio:1;border:2px solid rgb(255 255 255/.75);border-radius:2px}
.meter{height:6px;background:var(--recess);border-radius:1px;box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.2);overflow:hidden}
.meter i{display:block;height:100%;background:var(--ink)}
.prog{font-family:"Azeret Mono",ui-monospace,monospace;font-size:.75rem;margin:0}
.film{display:flex;flex-wrap:wrap;gap:8px}
.film figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border:1px dashed var(--scribe);border-radius:2px}
.film figure.cur{border-style:solid;border-color:var(--edge)}
.dev.mini{flex:0 1 260px}
.film figcaption{font-size:.6875rem;color:var(--muted);font-family:"Azeret Mono",ui-monospace,monospace}
.lamp.caution{color:var(--t-caution)}.lamp.caution::before{background:var(--caution);box-shadow:0 0 0 1px color-mix(in oklab,var(--ink) 22%,transparent),0 0 6px 0 var(--caution)}
.outhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0;font-size:inherit}
.outhead .lamp{font-size:.8125rem}
.lampline{display:grid;grid-template-columns:8px 1fr;column-gap:8px;align-items:baseline;margin:0;font-size:.875rem;line-height:1.375;font-weight:600;overflow-wrap:anywhere}
h2.lampline{font-size:.9375rem}
.lampline::before{content:"";width:8px;height:8px;border-radius:9999px;transform:translateY(-1px);background:var(--lc);box-shadow:0 0 0 1px color-mix(in oklab,var(--ink) 22%,transparent),0 0 6px 0 var(--lc)}
.lampline.alert{--lc:var(--alert)}.lampline.caution{--lc:var(--caution)}
.al.refusal,.al.notice{display:flex;flex-direction:column;gap:4px}
.al.refusal .lt,.al.notice .lt{align-self:flex-start;margin-bottom:4px}
.al.refusal .rh{font-weight:600}
.al .keys{margin-top:6px}
a.txlink{color:var(--ink);text-decoration:underline;text-decoration-color:var(--scribe);text-underline-offset:3px;overflow-wrap:anywhere}
a.txlink .grp>span{text-decoration:underline;text-decoration-color:var(--scribe);text-underline-offset:3px}
a.txlink svg{display:inline;vertical-align:-1px;margin-inline-start:4px;opacity:.6}
.outbody{display:flex;flex-direction:column;gap:10px}
.outwell{padding:12px 16px 14px}
.outwell .wtop{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
.outwell .outhead{margin:0;min-width:0}
.outwell .outhead .lamp{color:var(--readout-ink);font-size:.75rem;letter-spacing:.1em;white-space:normal;overflow-wrap:anywhere}
.outwell .outhead .lamp.caution::before{background:var(--caution)}
.outwell .outhead .lamp{align-items:baseline}
.outwell .outhead .lamp::before{flex:none;transform:translateY(-1px)}
.outwell .big{margin:8px 0 0;overflow-wrap:anywhere}
.outwell .big .unit{font-family:"Barlow Semi Condensed",ui-sans-serif,system-ui,sans-serif;text-transform:uppercase;font-weight:600;font-size:.75rem;letter-spacing:.14em;color:var(--readout-muted);margin-inline-start:.15em}
.outbody .line{margin:0}
.confirm{border-color:var(--scribe);border-radius:4px;box-shadow:0 8px 28px -8px rgb(0 0 0/.45)}
.confirm .q{margin:0;font-weight:600}
.k.destructive{background:var(--alert);border-color:var(--alert);color:var(--alert-legend)}
.dim{opacity:.45;pointer-events:none}
::selection{background:var(--key);color:var(--key-legend)}
.vw{display:flex;flex-direction:column;gap:6px;background:var(--recess);border-radius:2px;padding:8px 10px 10px;box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14)}
.vw-head{margin:0;font-weight:600;font-size:.875rem;overflow-wrap:anywhere}
.vmeter{position:relative;height:8px;background:var(--chassis);border:1px solid var(--edge);border-radius:1px;overflow:hidden}
.vmeter i{display:block;height:100%;background:var(--ink)}
.vmeter::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to right,transparent 0 calc(20% - 1px),var(--edge) calc(20% - 1px) 20%)}
.vw-marks{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 12px}
.vw-marks .lampline{font-size:.8125rem;color:var(--ink);--lc:var(--live)}
.vw.caution .vw-marks .lampline{--lc:var(--caution)}
.vw-now{font-size:.75rem;color:var(--muted);overflow-wrap:anywhere}
.checks li.tl{display:flex;flex-direction:column;gap:6px}
.checks li.tl .vw{padding:0;background:none;box-shadow:none}
dl.fl.txf dt{font-family:"Azeret Mono",ui-monospace,monospace;font-weight:400;font-size:.75rem;letter-spacing:-.01em;text-transform:none;color:var(--muted)}
.txf .money dd{font-weight:500;color:var(--ink);letter-spacing:-.03em;line-height:1.25}
.txf .amt dd{font-size:1.125rem}
.txf .dest dd,.txf .tag dd{font-size:.9375rem}
.txf dd.word{font-family:inherit;letter-spacing:0}
.txf .proto dd{font-size:.75rem}
.txf .proto.first{border-top:1px solid var(--scribe);padding-top:8px;margin-top:4px}
.kept-sum{margin-bottom:2px}
.kept-sum .amt dd{font-size:1rem}
.kept-sum .dest dd,.kept-sum .tag dd{font-size:.875rem}
.kept-sum .hash{border-top:1px solid var(--scribe);padding-top:8px;margin-top:4px}
.keptcancel{border-top:1px solid var(--scribe);margin-top:16px;padding-top:12px;display:flex}
.resultkeys{display:flex;flex-direction:column;gap:8px;margin-top:4px}
.outnext{margin:0}
.confirm .kept-sum{margin-bottom:0}
.sendrow{display:flex;flex-direction:column;margin-top:4px}
.signkeys{display:flex;flex-direction:column;align-items:flex-start;gap:28px;margin-top:12px}
/* Long result keys wrap at word boundaries only (320px, 200% text): never mid-word. */
/* Progress and result keys wrap at word boundaries only, never mid-word (320px, 200% text): the
   column is a size container, and when it is narrow for its text size (15rem follows the user's text
   size) the key drops its legend tracking and side padding so the longest word, TRANSACTION, fits. */
.guide .tr.now .act,.guide .tr.now .rh,.resultkeys,.keptcancel,.scan{container-type:inline-size}
.guide .tr.now .k,.resultkeys .k,.keptcancel .k,.scan .k{overflow-wrap:break-word;word-break:normal;hyphens:none}
@container (max-width:15rem){.guide .tr.now .act .k,.guide .tr.now .rh .k,.resultkeys .k,.keptcancel .k,.scan .k{letter-spacing:0;padding-inline:8px}}
"""

def key_words(words):
    """An own step's key legend is its words (the approved P-37 / P-57 forms have no full stop);
    "Record the result." (P-83) keeps its stop as drafted."""
    return words if words == DRAFT['P-83'] else words.rstrip('.')

def again_key(route, here, now):
    """The outline re-show key (owner decision kept, 2026-11-15): the last code this phone showed,
    from the step after the show until this phone's next read proves the other phone read it, and on
    "Record the result." (nothing proves the Transmitter read the signed code). Derived from the list."""
    st = steps(route, here)
    for i in range(now - 1, 0, -1):
        w, kind, _ = st[i - 1]
        if kind == 'own' and w.startswith('Scan'):
            return None
        if kind == 'own' and w.startswith('Show'):
            return None if i == now else key_words(w)
    return None

import itertools
_IDS = itertools.count(1)

def guide(route, here, now):
    """This phone's step TABLE (owner 2026-11-16: "the steps should feel like a table"): role=table,
    one role=row per step with the same four cells (number, step = rowheader, status, action).
    Earlier notes below still hold for what each row holds:
    This phone's list, which IS the progress page's working area (owner 2026-11-15, point a):
    Done rows are quiet, later rows are plain, and the current row is the one recess, expanded in
    place with its key(s), so the step's words never repeat in a key above the list.
    - Own step: the filled key is the row's label (the words once, as the key's legend).
    - Waiting step: the words (what the other phone must do), then the filled key (the person's
      report that it did it, P-88), which marks the step Done and moves Now to the next row.
    - Under either, the outline re-show key when there is one (again_key).
    The mark "Now" sits beside the number as the row's first line; "Done" sits at the row's end."""
    st = steps(route, here)
    n_all = len(st)
    uid = next(_IDS)  # unique per frame (a storyboard page repeats frames)
    rows_ = ''
    for i, (w, kind, kid) in enumerate(st, 1):
        state = 'done' if i < now else 'now' if i == now else 'next'
        num = f'<span class="n" role="cell" aria-label="Step {i} of {n_all}.">{i}</span>'
        cls = f'tr {state} {kind}'
        if state != 'now':
            mk = DRAFT['P-67-done'] if state == 'done' else ''
            rows_ += (f'<div class="{cls}" role="row">{num}<span class="rh" role="rowheader">{esc(w)}</span>'
                      f'<span class="mk" role="cell">{esc(mk)}</span><span class="act" role="cell"></span></div>')
            continue
        ag = again_key(route, here, now)
        out = f'<span class="k out">{esc(ag)}</span>' if ag else ''
        if kind == 'own':
            # An own step's key legend IS its step words (approved P-37 / P-57, drafts P-77 / P-83), so the
            # key sits in the step cell, as the row header's content: the words once, never twice.
            head = f'<span class="k primary" tabindex="-1">{esc(key_words(w))}</span>'
            act = out
        else:
            # A waiting step: its words are the row header; the person's report (P-88) is the action,
            # announced with the words before it.
            wid = f'w-{route}-{here}-{i}-{uid}'
            head = esc(w)
            act = f'<span class="k primary" tabindex="-1" aria-describedby="{wid}">{esc(DRAFT[kid])}</span>{out}'
        hid = f' id="w-{route}-{here}-{i}-{uid}"' if kind == 'wait' else ''
        rows_ += (f'<div class="{cls}" role="row" aria-current="step">{num}<span class="rh" role="rowheader"{hid}>{head}</span>'
                  f'<span class="mk" role="cell">{esc(DRAFT["P-67-now"])}</span><span class="act" role="cell">{act}</span></div>')
    gid = f'g-{route}-{here}-{uid}'
    return (f'<section class="map"><h2 class="legend" id="{gid}">{esc(DRAFT["P-66"])}</h2>'
            f'<div class="guide" role="table" aria-labelledby="{gid}">{rows_}</div></section>')

P37 = 'Show the request'
P57_SCAN_DATA = 'Scan the data to sign'
P57_SCAN_SIGNED = 'Scan the signed transaction'
assert key_words(DRAFT['R1-off'][1]) == P37 and key_words(DRAFT['R1-off'][3]) == P57_SCAN_DATA
assert key_words(DRAFT['R1-tx'][3]) == P57_SCAN_SIGNED and key_words(DRAFT['R1-tx'][1]) == DRAFT['P-77-data']
assert key_words(DRAFT['R2-tx'][1]) == DRAFT['P-77-unsigned'] and key_words(DRAFT['R2-off'][2]) == DRAFT['P-77-signed']

def progress(route, here, now, extra_keys=(), window=None):
    """The progress page (owner 2026-11-15, per-phone lists): the validity window (Transmitter, when
    it knows the window), then this phone's list with the current row expanded (its key inside it),
    then the round-level keys apart. Nothing above the list repeats the current step.
    One current step per phone, no auto-advance, and the list never runs ahead: a step is Done only
    after its event on this phone (its own action, a read with passing checks, or the person's press
    on a waiting step). A read also marks every earlier step Done, a waiting step included."""
    assert 1 <= now <= total(route, here)
    tail = ''
    if extra_keys:
        tail = '<div class="roundkeys">' + ''.join(f'<span class="k out sm">{esc(x)}</span>' for x in extra_keys) + '</div>'
    vw = window_gauge(route, window) if window else ''
    return vw + guide(route, here, now) + tail

def stephead(route, here, n):
    """Step page header (owner 2026-11-15, point a): P-75 "Step n of N" as the small legend, then
    this phone's step words as the page's one heading, which takes focus. No key repeats it: the
    content (code, scanner, review, Transmit page, result) follows. A waiting step has no step page."""
    w, kind, _ = steps(route, here)[n - 1]
    assert kind == 'own', (route, here, n)
    head = DRAFT['P-75'].format(n=n, total=total(route, here))
    return (f'<div class="stephead"><p class="legend">{esc(head)}</p>'
            f'<h1 class="steptitle" tabindex="-1">{esc(w)}</h1></div>')

def back(apart=False):
    if apart:
        return f'<div class="backrow apart"><span class="k out ic">{ARROW}{esc(DRAFT["P-76"])}</span></div>'
    return f'<div class="backrow"><span class="k out wide ic">{ARROW}{esc(DRAFT["P-76"])}</span></div>'

RAW = {
 'request': """{
  "kind": "request",
  "network": "mainnet",
  "requestId": "5c1e9a40",
  "buildHash": "9f2c…41ab",
  "account": "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",
  "tx": {
    "TransactionType": "Payment",
    "Destination": "rVffW5eKRkmfGde2MSmMYHjkvsdpQFHmC",
    "Amount": "25000000"
  }
}""",
 'data': """{
  "kind": "data-to-sign",
  "network": "mainnet",
  "requestId": "5c1e9a40",
  "buildHash": "9f2c…41ab",
  "sequence": 4127,
  "fee": "12",
  "ledgerIndex": %LEDGER_INDEX%,
  "regularKey": null,
  "masterKey": "on"
}""",
 'unsigned': """{
  "TransactionType": "Payment",
  "Account": "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",
  "Destination": "rVffW5eKRkmfGde2MSmMYHjkvsdpQFHmC",
  "Amount": "25000000",
  "Fee": "12",
  "Sequence": 4127,
  "LastLedgerSequence": %LLS_R2%,
  "SigningPubKey": "",
  "xrplBench": {
    "network": "mainnet",
    "ledgerIndex": %LEDGER_INDEX%
  }
}""",
 'signed-R1': """{
  "TransactionType": "Payment",
  "Account": "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",
  "Destination": "rVffW5eKRkmfGde2MSmMYHjkvsdpQFHmC",
  "Amount": "25000000",
  "Fee": "12",
  "Sequence": 4127,
  "LastLedgerSequence": %LLS%,
  "SigningPubKey": "ED5F5AC8B98974A3CA843326D9B88CEBD0560177B973EE0B149F782CFAA06DC66A",
  "TxnSignature": "%SIG%",
  "xrplBench": {
    "network": "mainnet"
  }
}""",
}
# The dummy signature is the one in HEXBLOB (below), so R1's signed Text and pasted hex agree.
SIG = ('8D3F1A6C2B9E04D7F5A3C81E6B0D92F47A5C3E18B6D0F29A4C7E3B51D8F06A2C9E4B7D13F5A08C6E2D9B47F1A3C5E80B6D2F49A7C1E3B5D08F62A4C0C07B2E91')
_signed = RAW.pop('signed-R1')
for _r in LLS:
    RAW['signed-' + _r] = _signed.replace('%LLS%', LLS[_r]).replace('%SIG%', SIG)
for _k in RAW:
    RAW[_k] = RAW[_k].replace('%LLS_R2%', LLS['R2']).replace('%LEDGER_INDEX%', str(LEDGER_INDEX))
assert '%' not in ''.join(RAW.values())

def raw_html(text):
    """The Text view (critique 3 minor, 2026-11-15). One block per JSON line with a hanging
    indent, so a wrapped value continues under itself, never at the box edge. A long value may
    break anywhere inside it, but its last character stays joined to its closing quote and comma
    (a nowrap span, no added character, so a selection is the exact JSON): no lone comma line."""
    out = ''
    for line in text.split('\n'):
        ind = len(line) - len(line.lstrip(' '))
        m = re.search(r'[^",\]\}\s][",\]\}]+$', line)
        head, tail = (line[:m.start()], line[m.start():]) if m else (line, '')
        t = f'<span class="tail">{esc(tail)}</span>' if tail else ''
        out += f'<span class="ln" style="--i:{ind}ch">{esc(head)}{t}</span>'
    return out

def handoff(title, net, lines, seed, view='qr', copied=False, signed=False, animated=False, extra='', raw='request', paused=False, route='R1'):
    seg = (f'<div class="seg" role="tablist" aria-label="{esc(title)}">'
           f'<span role="tab" class="{"on" if view == "qr" else ""}" aria-selected="{str(view == "qr").lower()}">{esc(DRAFT["P-70-qr"])}</span>'
           f'<span role="tab" class="{"on" if view == "text" else ""}" aria-selected="{str(view == "text").lower()}">{esc(DRAFT["P-70-text"])}</span></div>')
    # Instruction before the thing it instructs (owner 2026-11-16: a line under the QR "will not be
    # read"): a line that belongs to one view (P-64 for an animated code, P-72 for the Text) sits under
    # the switch and directly above the code it is about; Pause / Next frame stay under the code.
    if view == 'qr':
        face = qr_fill(seed, f'QR code: {title.lower()} for {net}')
        if animated:
            face = (f'<p class="instr">{esc(P64_CAP)}</p>' + face
                    + keys(k('Continue' if paused else 'Pause', 'out sm'), k('Next frame', 'out sm')))
    else:
        face = f'<p class="instr">{esc(DRAFT["P-72"])}</p><pre class="raw" tabindex="0" aria-label="Text of the code">{raw_html(RAW[raw])}</pre>'
    tools = f'<div class="tools">{seg}</div>'
    copy = f'<div class="copyrow"><span class="k out sm">{esc(DRAFT["P-71-key"])}</span></div>'
    st = ''
    if copied:
        st += f'<p class="copied" role="status">{esc(DRAFT["P-71-done"])}</p>'
        if signed:
            st += warning_sentence(P24[route])
    # The plate's approved lines (P-9, P-33, P-57, P-12) are the instruction: they come right under
    # the title and Network row, before the switch and the code (owner 2026-11-16).
    ls = '<div class="instrs">' + ''.join(f'<p class="instr">{esc(x)}</p>' for x in lines) + '</div>'
    hs = ''
    if title == 'Signed transaction':
        # The offline phone shows the full grouped hash after signing (owner 2026-11-15). It is data,
        # not an instruction, so it stays under the code.
        hs = txfl([('Transaction hash', hashgrp(TXHASH))], {'Transaction hash': ''})
    head = f'<div class="ptitle"><h2 class="title">{esc(title)}</h2>{stamps_net(net)}</div>'
    return plate('', f'{head}{ls}{tools}<div class="face">{face}{hs}</div>{copy}{st}{extra}')

def qr_fill(seed, label, modules=37):
    """The step page's code (critique 2 P2, 2026-11-15): the white plate fills the hand-off
    plate's content width (about 280px in a 340px phone, 250px at 320px), square. The quiet zone
    is one module inside the SVG (viewBox), as the shipped QrCode / PayloadQr draw it (margin 1),
    so the plate has no padding of its own. crispEdges keeps the module edges sharp when the
    width is not a whole number of pixels per module. 37 modules (version 5) stands for a dense
    frame. The filmstrip and the viewfinder keep their small sizes (they never use this)."""
    px = 5
    s = modules * px
    svg = qr(seed, label, modules=modules, px=px)
    svg = svg.replace('<div class="qr">', '<div class="qr fill">').replace(
        f'width="{s}" height="{s}" viewBox="0 0 {s} {s}"',
        f'viewBox="{-px} {-px} {s + 2 * px} {s + 2 * px}" shape-rendering="crispEdges"')
    assert 'class="qr fill"' in svg and 'crispEdges' in svg
    return svg

def warning_sentence(words):
    """An approved WARNING, words unchanged and WARNING once (2026-11-15 typeset, critique 3):
    only the word 'WARNING:' is the lit legend (Annunciator Rule: a lit sentence is a washed
    field); the rest is body text under it, its first sentence semibold. The app's
    WarningSentence.tsx still lights the whole first sentence: see the spine build note."""
    lead = 'WARNING: '
    assert words.startswith(lead), words
    rest = words[len(lead):]
    i = rest.find('. ') + 1
    first, more = (rest[:i], rest[i:]) if i > 0 else (rest, '')
    return (f'<div class="al caution ws"><span class="lt">{esc(lead.strip())}</span>'
            f'<p><b>{esc(first)}</b>{esc(more)}</p></div>')

def scan(title, line, pasted=None, head=True):
    """head=False on a step page (owner 2026-11-15, point a): the step header is the page's one
    title, so the plate does not repeat it. Tab screens (Sign, Transmit) keep the plate title."""
    val = esc(RAW[pasted]) if pasted else ''
    cam = 'k out sm' if pasted else 'k wide primary'
    inner = (f'<span class="{cam}">Scan {esc(title)} with the camera</span>'
             f'<div class="field"><span class="legend">Or paste the text of {esc(title)}</span><div class="in" style="font-family:Azeret Mono,monospace;font-size:.75rem;overflow-wrap:anywhere;white-space:pre-wrap">{val}</div></div>'
             + (keys(k('Use the pasted text', 'sm')) if pasted else ''))
    h = f'<h2 class="title">Scan {esc(title)}</h2>' if head else ''
    return plate('', f'{h}<p class="instr">{esc(line)}</p><div class="scan">{inner}</div>')

def scan_live(title, line, percent=None, head=True):
    """The scan plate with the camera on: the viewfinder, P-65 progress for an animated code
    (role=status at each quarter), and the shipped 'Stop the camera'."""
    prog = ''
    if percent is not None:
        words = P65_DONE if percent >= 100 else P65.format(n=percent)
        prog = (f'<div class="meter" aria-hidden="true"><i style="width:{percent}%"></i></div>'
                f'<p class="prog" role="status">{esc(words)}</p>')
    read = percent is not None and percent >= 100
    # A complete read (critique 3 minor, 2026-11-15) is the instant before the progress page: the
    # camera is off (no live view, no 'Stop the camera'), the meter is full and P-65's complete
    # words are the one status. The page then returns to the progress page by itself.
    if read:
        inner = prog
        h = f'<h2 class="title">Scan {esc(title)}</h2>' if head else ''
        return plate('', f'{h}<p class="instr">{esc(line)}</p><div class="scan scan-read">{inner}</div>')
    inner = (f'<div class="viewfinder" role="img" aria-label="Camera view"><span></span></div>{prog}'
             f'<span class="k out sm">{esc(STOP_CAMERA)}</span>')
    h = f'<h2 class="title">Scan {esc(title)}</h2>' if head else ''
    return plate('', f'{h}<p class="instr">{esc(line)}</p><div class="scan">{inner}</div>')

def filmstrip(seed, n=4, current=2):
    """Mock annotation only, outside the phone: the frames an animated code loops through."""
    cells = ''.join(f'<figure class="{"cur" if i == current else ""}">{qr(seed * 10 + i, f"Frame {i}", modules=37, px=2)}<figcaption>frame {i} / {n}</figcaption></figure>' for i in range(1, n + 1))
    return f'<div class="dev"><span class="who">Annotation: the frames it loops through</span><div class="film">{cells}</div></div>'

def drafts_table():
    rows = ''
    for key, val in DRAFT.items():
        if isinstance(val, list):
            # A phone's own list (P-68 words; waiting steps are P-87).
            v = ' · '.join(f'{i}. {DRAFT.get(x, x)}' for i, x in enumerate(val, 1))
            route, here = key.split('-')
            key = f'P-68, {NAME[here]}, {"offline" if route == "R1" else "Transmitter"} starts'
        else:
            v = val
        rows += f'<div><dt>{esc(key)}</dt><dd>{esc(v)}</dd></div>'
    return plate('Draft strings on this page (not approved)', f'<dl class="fl">{rows}</dl>')

NET = 'Mainnet'

P13_OFF = 'Time limit: approximately 10 minutes'
P51 = 'Valid until ledger {n}'

# ---------- the validity window on the Transmitter (owner priority 1, critique 2, 2026-11-15) ----------
# The Transmitter is online and reads the validated ledger, so it shows the window against it. The
# offline phone cannot know the current ledger: it never shows a count (only P-13 and P-51).
# Ledgers left is one function, LastLedgerSequence minus the last validated ledger.
NEAR_END = 30  # [ASSUMPTION] about 2 minutes: the lamp turns caution at or under this many ledgers
def left(route, current):
    n = int(LLS[route]) - current
    assert LEDGER_INDEX < current and 0 <= n <= WINDOW[route], (route, current)
    return n

def window_gauge(route, current, head=True):
    """Recessed readout strip: P-51 (approved) as its first line, a draining bar with a scale mark
    every 30 ledgers (aria-hidden: the words carry it), then the lamp beside its words (P-81) and
    the last validated ledger in the data face (P-80). Live lamp while the window is open; caution
    lamp at or under NEAR_END. The words never change with the colour; the number is the fact."""
    n = left(route, current)
    tone = ' caution' if n <= NEAR_END else ''
    h = f'<p class="vw-head">Valid until ledger <span class="data">{LLS[route]}</span></p>' if head else ''
    pct = round(n * 100 / WINDOW[route], 1)
    return (f'<div class="vw{tone}">{h}<div class="vmeter" aria-hidden="true"><i style="width:{pct}%"></i></div>'
            f'<div class="vw-marks"><p class="lampline">{esc(DRAFT["P-81"].format(n=n))}</p>'
            f'<span class="data vw-now">{esc(DRAFT["P-80"].format(n=current))}</span></div></div>')

# The Transmitter's last validated ledger on each screen of each flow, in round order.
CUR = {'R1-p6': 91204296, 'R1-t6': 91204297, 'R1-hex': 91204301,
       'R2-p2': 91204229, 'R2-p3': 91204236, 'R2-p5': 91204262, 'R2-t5': 91204263, 'R2-near': 91204368}
for _r in ('R1', 'R2'):
    _seq = [v for k_, v in CUR.items() if k_.startswith(_r)]
    assert _seq == sorted(_seq) and all(left(_r, v) >= 0 for v in _seq)
assert left('R2', CUR['R2-near']) <= NEAR_END < left('R2', CUR['R2-t5'])
P34_KEY = 'Do not sign'
P38 = 'Make the unsigned transaction'
well, = (ns['well'],)

ACCOUNT = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe'
DEST = 'rVffW5eKRkmfGde2MSmMYHjkvsdpQFHmC'
TXHASH = '3F9A7B21D04E58C6A1F30B9D72E4C8156A0D93B7E2F14C68D5A07B3E91F4C2E1'
assert len(TXHASH) == 64 and re.fullmatch(r'[0-9A-F]{64}', TXHASH) and TXHASH.startswith('3F9A') and TXHASH.endswith('C2E1')
# Encoded with ripple-binary-codec from ACCOUNT, DEST, 25000000 drops, Fee 12, Sequence 4127,
# LastLedgerSequence LLS['R1'], the SigningPubKey of RAW['signed-R1'] and a dummy 64-byte signature;
# decode() round-trips to the fields the Transmit page shows. TXHASH is NOT the real hash of it.
HEXBLOB = ('1200002200000000240000101F201B056FAB196140000000017D784068400000000000000C7321ED5F5AC8B98974A3CA843326D9B88CEBD0560177B973EE0B149F782CFAA06DC66A74408D3F1A6C2B9E04D7F5A3C8'
           '1E6B0D92F47A5C3E18B6D0F29A4C7E3B51D8F06A2C9E4B7D13F5A08C6E2D9B47F1A3C5E80B6D2F49A7C1E3B5D08F62A4C0C07B2E918114F667B0CA50CC7709A220B0561B85E53A48461FA883140550BFCBFF3BC66EF2F028310291D9E03193C12E')
assert re.fullmatch(r'[0-9A-F]+', HEXBLOB) and len(HEXBLOB) % 2 == 0
assert SIG in HEXBLOB and f"201B{int(LLS['R1']):08X}" in HEXBLOB  # the blob is R1's transaction
RAW['hex'] = HEXBLOB

def addr(a):
    """Full classic address, never truncated, set in groups of four like the shipped
    AddressDisplay. The groups are spans with no text between them, so a copy or a screen
    reader gets the exact address."""
    return '<span class="grp">' + ''.join(f'<span>{a[i:i+4]}</span>' for i in range(0, len(a), 4)) + '</span>'

NONE = 'None.'  # shipped: src/lib/transmitter-words.ts NONE (also the approved P-32 empty word)
TAG_EXAMPLE = '2804171'  # the tagged example only (Transmitter-starts page); the main payment has no tag

def hashgrp(h):
    """The full transaction hash in eight groups of eight (critique 3 P3 and owner 2026-11-15),
    data face, spans with no text between them, so a copy or a screen reader gets the exact hash.
    One helper for every place the hash shows, so the grouping cannot drift."""
    assert len(h) == 64
    return '<span class="grp">' + ''.join(f'<span>{h[i:i+8]}</span>' for i in range(0, 64, 8)) + '</span>'

def txfl(rows, roles=None):
    """The transaction field list on the signing review and the Transmit step page (critique 2
    P1, 2026-11-15). Field order and the full list are kept; the money facts are the loudest
    thing after the Network: Amount at the Scale Mark size, Destination (full, in groups of four)
    a step under it, the protocol fields (Fee, Sequence, LastLedgerSequence, hash) small and
    muted under a scribe hairline. Every value is in the data face. Terms are in the data face
    in their ledger spelling (no uppercase), so 'LastLedgerSequence' reads as the ledger writes it."""
    role = {'Amount': 'money amt', 'Destination': 'money dest', 'Fee': 'proto first', 'Sequence': 'proto',
            'LastLedgerSequence': 'proto', 'Transaction hash': 'proto', 'DestinationTag': 'money tag'}
    role.update(roles or {})
    out = ''
    for t, v in rows:
        dd = f'<dd class="word">{esc(v)}</dd>' if v == NONE else f'<dd class="data">{v}</dd>'
        out += f'<div class="{role.get(t, "")}"><dt>{esc(t)}</dt>{dd}</div>'
    return f'<dl class="fl txf">{out}</dl>'

def review_page(route, here, n, timelimit, extra='', tag=NONE):
    lls = LLS[route]
    return (stephead(route, here, n) + well(NET, [timelimit, P51.format(n=lls)])
            + plate('', txfl([('Account', addr(ACCOUNT)), ('TransactionType', 'Payment'), ('Destination', addr(DEST)),
                              ('DestinationTag', tag), ('Amount', '25 XRP'), ('Fee', '0.000012 XRP'), ('Sequence', '4127'), ('LastLedgerSequence', lls)]) + extra
                    + '<div class="signkeys">' + k('Sign', 'primary wide') + k(P34_KEY, 'out') + '</div>') + back(apart=True))

def transmit_page(route, n, hexed=False, current=None):
    """The Transmit step page (P-25 checks, then the complete decoded fields as on the Online
    show-before-sending screen, then the orange Send alone: the same wide 3rem key as Sign, the
    full plate width, the only orange on the screen; critique 4 P1, 2026-11-15). One helper for both routes and
    the pasted-hex case so they cannot drift. 'Back to the steps' sits apart below a hairline."""
    lls = LLS[route]
    # A pasted hex blob names no network (critique 4 P1, owner 2026-11-15): P-74 is a Caution Alert in
    # the repo Alert anatomy (lit legend, body), role=status, above the checks; and the check list's
    # network line is P-82 ("..., not checked") in place of the approved P-25 "Network: {Network}",
    # because the app assumed the Network and checked nothing (a Mainnet blob has no NetworkID).
    note = (f'<div class="al caution notice" role="status"><span class="lt">{esc(CAUTION_WORD)}</span>'
            f'<p>{esc(DRAFT["P-74-tx"].format(net=NET))}</p></div>') if hexed else ''
    netline = DRAFT['P-82'].format(net=NET) if hexed else f'Network: {NET}'
    checks = ('<ul class="checks" aria-label="Checks">'
              '<li>Signature: correct</li>'
              f'<li>Account: <span class="data">{addr(ACCOUNT)}</span>, correct</li>'
              f'<li>{esc(netline)}</li>'
              f'<li class="tl"><span>Time limit: valid until ledger <span class="data">{lls}</span></span>'
              f'{window_gauge(route, current, head=False)}</li></ul>')
    fields = txfl([('TransactionType', 'Payment'), ('Destination', addr(DEST)), ('DestinationTag', NONE), ('Amount', '25 XRP'),
                   ('Fee', '0.000012 XRP'), ('Sequence', '4127'), ('LastLedgerSequence', lls), ('Transaction hash', hashgrp(TXHASH))])
    body = (f'<div class="ptitle"><h2 class="title">Signed transaction</h2>{stamps_net(NET)}</div>'
            + note + checks + fields + '<div class="sendrow">' + k('Send', 'commit primary wide') + '</div>')
    return stephead(route, 'tx', n) + f'<section class="plate txpage">{body}</section>' + back(apart=True)

# ---------- shipped outcome and lock words (copied from src; never reworded) ----------
VALIDATED = 'Validated'                      # TxStatusBadge, tesSUCCESS, live lamp
RESULT_NOT_READ = 'Result not read'          # TxStatusBadge, 'unknown', caution lamp
UNKNOWN_OUTCOME = ('Outcome unknown. The transaction reached a validated ledger, but its result could not be read. '
                   'Check it by its hash before trying again.')  # result-codes.ts UNKNOWN_OUTCOME_WORDS
EXPIRED = 'Expired. Nothing was sent.'       # fixed string, transmit-words.ts EXPIRED_NOTHING_SENT
ERROR_WORD, CAUTION_WORD = 'Error', 'Caution'  # shipped Annunciator state words, src/lib/notify.tsx
P16 = 'The app did not sign the transaction.'
P17_REQUEST = 'This data is for a different request.'
P17_NETWORK = 'This transaction is for {a}. This wallet is for {b}.'
P36 = 'This code is a {a}. This screen needs a {b}.'   # filled with offline-round.ts PAYLOAD_NAMES
P36_UNSIGNED = 'Scan this code with the offline wallet. Do not scan it here.'
PAYLOAD = {'r': 'data-to-sign request', 'd': 'data to sign', 's': 'signed transaction', 'u': 'unsigned transaction'}
P18_TITLE = 'Kept transaction'
P18_LINE = 'This device keeps the transaction until you record the result. A lock erases the transaction.'
P18_KEYS = ('I know the result', 'Start the request again', 'Cancel this transaction')  # P-18 order
P61_T = 'Erase the kept transaction? The signed transaction is valid until ledger {n}.'
P58 = 'This wallet locks in 1 minute. A lock erases the kept transaction.'
P58_KEY = 'Keep it unlocked'
P49 = 'The app does not keep signed transactions. This list has no secret.'
EXPLORER_TX = 'https://livenet.xrpl.org/transactions/'   # networks.ts txExplorerUrl, Mainnet
EXT = ('<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
       'stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>')

def txlink(h):
    """The full hash as the explorer link (TxLink's affordance: data face, external-link icon),
    never shortened on an outcome: it is the one thing the user checks the ledger with."""
    return f'<a class="txlink data" href="{EXPLORER_TX}{h}" target="_blank" rel="noreferrer noopener">{hashgrp(h)}{EXT}</a>'

def outcome_page(status='validated'):
    """The outcome replaces the guide (no guide, no 'Back to the steps'). Critique 4 P2
    (2026-11-15): the screen's one readout is spent on the outcome, in the repo Readout Well
    anatomy: the engraved legend 'Amount' at the top left, the lamp plus its shipped word at the
    opposite corner (the heading, takes focus; the word in readout ink, the disc lit: on the dark
    well the --t-* text tokens would not hold contrast), then the Amount at readout scale with
    its unit as a tracked legend on the baseline. Under the well: Destination in full (groups of
    four), DestinationTag, and the full hash as the explorer link. Expired names no hash link:
    nothing is on the ledger (as TransmitStep). One readout per screen (Barbell Rule): the
    outcome has no validity window. The one key forward is the bar's shipped 'Back to Wallet'."""
    if status == 'expired':
        tone, word = 'caution', EXPIRED
    elif status == 'unknown':
        tone, word = 'caution', RESULT_NOT_READ
    else:
        tone, word = '', VALIDATED
    head = f'<h2 class="outhead" tabindex="-1"><span class="lamp {tone}">{esc(word)}</span></h2>'
    well_html = (f'<div class="well outwell"><div class="wtop"><span class="wl">Amount</span>{head}</div>'
                 f'<p class="big data">25 <span class="unit">XRP</span></p></div>')
    rows = [('Destination', addr(DEST)), ('DestinationTag', NONE)]
    if status != 'expired':
        rows.append(('Transaction hash', txlink(TXHASH)))
    line = f'<p class="line">{esc(UNKNOWN_OUTCOME)}</p>' if status == 'unknown' else ''
    # The outcome replaces the Transmitter's list (its last step). The offline phone's own list goes on
    # with its waiting step (P-87 / P-88) and "Record the result."; no hand-over line (P-69 withdrawn).
    return f'<section class="plate outbody">{well_html}{line}{txfl(rows, {"Transaction hash": ""})}</section>'

def refusal(heading, reason=None):
    """A refusal on a scan step page, in the repo Alert anatomy (critique 3 minor, 2026-11-15):
    a short lit legend in the alert fill with its dot, the shipped state word 'Error'
    (src/lib/notify.tsx), then the body in the alert text token: the approved heading semibold,
    the reason under it, words unchanged. role=alert; under the scan plate; the scanner stays on."""
    r = f'<p>{esc(reason)}</p>' if reason else ''
    return (f'<div class="al alert refusal" role="alert"><span class="lt">{esc(ERROR_WORD)}</span>'
            f'<p class="rh">{esc(heading)}</p>{r}</div>')

def kept_summary(hash_=True):
    """What is in flight, as field values only (critique 2 P2, 2026-11-15): Amount, then the
    full Destination in groups of four and its DestinationTag ("None." when absent, critique 3
    P1), in the data face, with the txf money sizes. On the plate, the full grouped Transaction
    hash under a hairline (owner 2026-11-15): the offline phone checks it against the
    Transmitter's outcome. The P-61 confirm repeats the money rows only. No sentence."""
    rows = [('Amount', '25 XRP'), ('Destination', addr(DEST)), ('DestinationTag', NONE)]
    if hash_:
        rows.append(('Transaction hash', hashgrp(TXHASH)))
    return txfl(rows, {'Transaction hash': 'hash'}).replace('class="fl txf"', 'class="fl txf kept-sum"')

def kept_plate():
    """P-18's title, the in-flight summary and P-18's line, with NO keys (owner 2026-11-15): the
    round now ends on the offline phone's own last step ("Record the result.", result_page), which
    replaces P-18's three keys. The progress page's keys lead to that step."""
    return plate(P18_TITLE, kept_summary() + f'<p style="margin:0">{esc(P18_LINE)}</p>')

def result_page(route):
    """The offline phone's last step (owner 2026-11-15: "the last step of confirming the tx on the
    offline wallet ... just to end the flow on the offline wallet side"). Nothing is logged here; the
    signing stays in "Signed by this wallet".
    It is the offline phone's part of the last step, which both phones take (owner 2026-11-15).
    Offline-builds (step 6): the Kept transaction plate (title, summary with the full hash to match
    the Transmitter's outcome, P-18 line), P-85, then the keys grouped by consequence:
      - "The transaction was sent": the one filled key (the happy path); erases the Build at once,
        no confirm (after Validated the Sequence is used, so P-61's "valid until" fact is moot);
      - "Start the request again" (approved P-18, outline): same Build, new request, back to step 2,
        the retry checks P-19..P-22 apply. The way on after Unknown or Expired;
      - "The transaction was not sent", alone under a hairline, `danger`: it opens P-61 (the signed
        transaction may still be valid until LastLedgerSequence; Reservation Rule).
    Transmitter-builds (step 5): no kept Build, so no P-18 plate, no P-61 and no retry key (a new
    unsigned transaction must come from a new Transmitter round). The summary, P-85, then the two
    result keys; both end the round and return the Sign tab to its ready scanner."""
    n = total(route, 'off')
    sent, nots = DRAFT['P-84-sent'], DRAFT['P-84-not']
    why = f'<p class="instr">{esc(DRAFT["P-85"])}</p>'
    if route == 'R1':
        body = plate(P18_TITLE, kept_summary() + f'<p style="margin:0">{esc(P18_LINE)}</p>' + why
                     + '<div class="resultkeys">' + k(sent, 'primary wide') + k(P18_KEYS[1], 'out wide') + '</div>'
                     + f'<div class="keptcancel">{k(nots, "danger wide")}</div>')
    else:
        body = plate('', kept_summary() + why
                     + '<div class="resultkeys">' + k(sent, 'primary wide') + k(nots, 'out wide') + '</div>')
    return stephead(route, 'off', n) + body + back(apart=True)

def erase_confirm(route):
    """P-61 as approved. The kept transaction's Amount and Destination sit above the question,
    so the user erases a transaction they can see. Erase is the confirm key inside the
    destructive dialog: the saturated `destructive` fill (repo-root DESIGN.md, Reservation Rule);
    `danger` is only for 'Cancel this transaction', which opens it."""
    return (f'<section class="plate confirm" role="alertdialog" aria-labelledby="q-{route}">'
            + kept_summary(hash_=False) +
            f'<p class="q" id="q-{route}">{esc(P61_T.format(n=LLS[route]))}</p>'
            + keys(k('Erase', 'destructive'), k('Keep it', 'out')) + '</section>')

def lock_notice():
    return (f'<div class="al caution notice" role="status"><span class="lt">{esc(CAUTION_WORD)}</span><p>{esc(P58)}</p>'
            + keys(k(P58_KEY, 'out sm')) + '</div>')

def signed_list(route):
    # P-52 terms kept word for word; only the style moves to the field list (data face, no uppercase).
    rec = txfl([('Sequence', '4127'), ('Transaction hash', hashgrp(TXHASH)), ('Valid until ledger', LLS[route]), ('Signed at', TIME)], {'Sequence': '', 'Transaction hash': ''})
    return plate('Signed by this wallet', f'<div class="rec">{rec}</div><p class="cap2">{esc(P49)}</p>')

def new_tx_empty():
    types = ''.join(f'<span class="k out sm">{t}</span>' for t in ('Payment', 'Trust line', 'Regular Key', 'Master key'))
    return plate('New transaction', f'<div class="keys" role="radiogroup" aria-label="Type">{types}</div>')

OFF = dict(tabs='offline', wallet='Savings', kind='Offline')
TX = dict(tabs='tx', wallet='Carrier', kind='Transmitter')
stamps = ns['stamps']

ARROW = ('<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
         'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>')
TABS = ns['TABS']

def shell(who, body, exit_label, wallet, kind, net, tabs=None, active=None):
    """Every phone shares one header row, so the exit key never moves: the nameplate on the
    left, the exit key in the same right-hand slot ('Wallets' in a wallet's tabs, 'Back to
    Wallet' on a round page), both outline sm with the shipped arrow. The wallet identity is one
    compact line under it. A round page has no tab bar (focus mode)."""
    warn = '<span class="stamp warn">Real funds</span>' if net == 'Mainnet' else ''
    hdr = f'<div class="hdr"><span class="nameplate">XRPL Bench</span><span class="k out sm ic">{ARROW}{esc(exit_label)}</span></div>'
    # The shipped WalletCard anatomy (owner 2026-11-16: the one-line stamp row "is just ugly"): the
    # wallet name is the primary text; under it one quiet row: the kind as the shipped outline stamp
    # (KindStamp, 1px edge, the word tells the kinds apart), the Network label, Real funds on Mainnet.
    ident = (f'<div class="ident"><p class="wname">{esc(wallet)}</p><div class="irow"><span class="stamp kind">{esc(kind)}</span>'
             f'<span class="netlabel">{esc(net)}</span>{warn}</div></div>')
    tb = ''
    if tabs:
        t = TABS[tabs]
        tb = '<div class="tabs flow">' + ''.join(
            f'<span class="{"on" if x == active else ""}">{x}</span>' for x in t) + '</div>'
    return f'<div class="dev"><span class="who">{esc(who)}</span><div class="phone">{hdr}{ident}{tb}{body}</div></div>'

def fphone(who, body, active=None, tabs=None, wallet=None, kind=None, net='Mainnet'):
    return shell(who, body, 'Back to Wallet', wallet, kind, net)

def phone(who, body, tabs=None, active=None, wallet=None, kind=None, net='Mainnet'):
    return shell(who, body, 'Wallets', wallet, kind, net, tabs=tabs, active=active)

# ---------- the storyboard: each phone's own list (owner 2026-11-15, per-phone lists) ----------
# Every row is one moment and shows both phones side by side at that moment. The row's caption
# names each phone's own current step; every frame label starts with that phone's own step:
# "Transmitter wallet · Step 3 of 5 — Wait for ... [progress page]". The row carries the moment as
# data attributes (data-off / data-tx: the phone's Now, or "out" for an outcome or an ended round)
# so the agreement script can check the two lists against each other.
def where(route, here, n):
    return f'{NAME[here]} · Step {n} of {total(route, here)} — {steps(route, here)[n - 1][0]}'

def lab(route, here, n, view):
    return f'{where(route, here, n)} [{view}]'

def lab_out(here, view):
    return f'{NAME[here]} · Outcome [{view}]'

def lab_end(here, view):
    return f'{NAME[here]} · Round ended [{view}]'

def row(caption, *devs, route=None, off=None, tx=None):
    def part(here, v):
        if v is None:
            return ''
        if v == 'out':
            return f'<b>{esc(NAME[here])} · {"Outcome" if here == "tx" else "Round ended"}</b>'
        return f'<b>{esc(NAME[here])} · Step {v} of {total(route, here)}</b>'
    order = ('off', 'tx') if route == 'R1' else ('tx', 'off')
    vals = {'off': off, 'tx': tx}
    head = ' · '.join(p for p in (part(h, vals[h]) for h in order) if p)
    attrs = ''.join(f' data-{h}="{vals[h]}"' for h in order if vals[h] is not None)
    cap_html = f'{head} — {caption}' if head else caption
    return f'<div class="row"{attrs}><p class="cap">{cap_html}</p>{"".join(devs)}</div>'

OFF_NOTABS = {k_: v for k_, v in OFF.items() if k_ != 'tabs'}
TX_NOTABS = {k_: v for k_, v in TX.items() if k_ != 'tabs'}
SIGN_READY = f'<h1 class="screenhead" tabindex="-1">{esc(P3)}</h1>' + scan('the unsigned transaction', DRAFT['P-73-off-unsigned'])
SIGN_PASTED = f'<h1 class="screenhead" tabindex="-1">{esc(P3)}</h1>' + scan('the unsigned transaction', DRAFT['P-73-off-unsigned'], pasted='unsigned')

# The tagged example (critique 3 P1): its own unsigned JSON, so the Text view and the review
# agree; the main payment (and its hex and hash) stays untagged.
RAW['unsigned-tag'] = RAW['unsigned'].replace('"Destination": "%s",\n' % DEST, '"Destination": "%s",\n  "DestinationTag": %s,\n' % (DEST, TAG_EXAMPLE))
assert f'"DestinationTag": {TAG_EXAMPLE},' in RAW['unsigned-tag'] and 'DestinationTag' not in RAW['unsigned'] + RAW['hex']

def step_page(route, here, n, body, view, apart=False):
    S = OFF if here == 'off' else TX
    return fphone(lab(route, here, n, view), stephead(route, here, n) + body + ('' if apart else back()), **S)

def prog(route, here, n, view='progress page', **kw):
    S = OFF if here == 'off' else TX
    return fphone(lab(route, here, n, view), progress(route, here, n, **kw), **S)

def scan_refused(route, here, n, title, line, refusal_html, view, pasted=None):
    """After a refused paste the scan plate is ready again (scan-plate rule: the scanner stays
    ready): the field is cleared and the camera key is the primary again, so no filled key
    offers the refused text a second time. After a refused camera read the camera stays on."""
    body = scan(title, line, head=False) if pasted else scan_live(title, line, head=False)
    return step_page(route, here, n, body + refusal_html, view)

P10 = (P10_KEY,)
R = 'R1'
rows_off = [
    row('The offline wallet made the payment and shows the request (its step 2). The Transmitter has no list yet: its round starts when its Transmit scanner reads the request and the ledger checks pass (its step 1).',
        prog(R, 'off', 2, extra_keys=P10),
        step_page(R, 'off', 2, handoff('Data to sign needed', NET, [P9], 11), 'step page'),
        phone(lab(R, 'tx', 1, 'Transmit tab, before the round'), scan('a code', DRAFT['P-73-tx-idle']), active='Transmit', **TX),
        fphone(lab(R, 'tx', 1, 'reading the ledger'), plate('', f'<h2 class="checking">Checking <span class="data">{addr(ACCOUNT)}</span> on Mainnet</h2><p class="idle">Reading the ledger…</p>'), **TX),
        route=R, off=2, tx=1),
    row('The Transmitter read the request, so its step 1 is Done; it shows the data to sign. The offline phone came back from the request: step 2 is Done and Now is its waiting step. Its key is the person\'s report, "The Transmitter shows the data to sign"; "Show the request" stays as the outline key in case the Transmitter did not read it.',
        prog(R, 'tx', 2),
        step_page(R, 'tx', 2, handoff('Data to sign', NET, [P57_DATA], 12), 'step page'),
        prog(R, 'off', 3, extra_keys=P10),
        route=R, off=3, tx=2),
    row('The person pressed the waiting key on the offline phone: step 3 is Done and Now is "Scan the data to sign". The Transmitter came back from the data to sign: its step 2 is Done and Now is its waiting step, "Wait for the offline wallet to sign the transaction and show it." The scan reads the code or the pasted text.',
        prog(R, 'off', 4, extra_keys=P10),
        step_page(R, 'off', 4, scan('the data to sign', P11, head=False), 'step page, scan'),
        step_page(R, 'off', 4, scan('the data to sign', P11, pasted='data', head=False), 'step page, paste'),
        prog(R, 'tx', 3),
        route=R, off=4, tx=3),
    row('The offline phone read the data to sign, so steps 1 to 4 are Done there. "Sign the transaction" opens the signing review: the well, every field, Sign and Do not sign. The Transmitter still waits on its step 3: nothing happened on it.',
        prog(R, 'off', 5),
        fphone(lab(R, 'off', 5, 'step page, signing review'), review_page(R, 'off', 5, P13_OFF), **OFF),
        prog(R, 'tx', 3),
        route=R, off=5, tx=3),
    row('The offline phone signed: step 5 is Done and Now is "Show the signed transaction" (the full hash under the code; Copy shows P-24). The Transmitter still waits; the person presses its key once the signed code is on the offline screen.',
        prog(R, 'off', 6),
        step_page(R, 'off', 6, handoff('Signed transaction', NET, [P12_1, P12_2[R]], 13, view='text', copied=True, signed=True, raw='signed-R1', route=R), 'step page'),
        prog(R, 'tx', 3),
        route=R, off=6, tx=3),
    row('The person pressed "The offline wallet shows the signed transaction" on the Transmitter: Now is "Scan the signed transaction", with "Show the data to sign" as the outline key until this read. The offline phone came back from the signed code: Now is its waiting step, "Wait for the Transmitter to send the transaction and show the result." The Transmit paste field also takes a hex <code>tx_blob</code> from another tool (planned; not built yet).',
        prog(R, 'off', 7),
        prog(R, 'tx', 4),
        step_page(R, 'tx', 4, scan('the signed transaction', DRAFT['P-73-tx-signed'], head=False), 'step page, scan'),
        step_page(R, 'tx', 4, scan('the signed transaction', DRAFT['P-73-tx-signed'], pasted='hex', head=False), 'step page, paste hex'),
        route=R, off=7, tx=4),
    row('The Transmitter read the signed transaction, so steps 1 to 4 are Done there and Now is "Send the transaction"; it now shows the time limit against the ledger. The Transmit page shows the checks, every field, then Send alone. From a pasted hex blob the network is not checked: P-74 sits above the checks and the network line is P-82. Not built yet: today\'s app refuses a hex paste. The offline phone still waits.',
        prog(R, 'tx', 5, window=CUR['R1-p6']),
        fphone(lab(R, 'tx', 5, 'step page, Transmit'), transmit_page(R, 5, current=CUR['R1-t6']), **TX),
        fphone(lab(R, 'tx', 5, 'step page, Transmit, from hex'), transmit_page(R, 5, hexed=True, current=CUR['R1-hex']), **TX),
        prog(R, 'off', 7),
        route=R, off=7, tx=5),
    row('The Transmitter sent; its outcome replaces its list. On the offline phone the person pressed "The Transmitter shows the result": Now is "Record the result.", with "Show the signed transaction" as the outline key. The step page shows the kept transaction with the same hash as the outcome. "The transaction was sent" ends the round at once.',
        fphone(lab_out('tx', 'Validated'), outcome_page('validated'), **TX),
        prog(R, 'off', 8),
        fphone(lab(R, 'off', 8, 'step page'), result_page(R), **OFF),
        phone(lab_end('off', 'after "The transaction was sent"'), new_tx_empty(), tabs='offline', active='New transaction', **OFF_NOTABS),
        route=R, off=8, tx='out'),
    row('"The transaction was not sent" asks first (P-61): the signed transaction can still be valid. Erase ends the round. "Start the request again" keeps the transaction and goes back to step 2 with a new request (next row).',
        fphone(lab(R, 'off', 8, 'step page, confirm'), stephead(R, 'off', 8) + erase_confirm(R), **OFF),
        phone(lab_end('off', 'after Erase'), new_tx_empty(), tabs='offline', active='New transaction', **OFF_NOTABS),
        route=R, off=8),
    row('After "Start the request again": the same transaction, a new request. Steps 3 to 8 are not done again; the retry checks decide when the data to sign comes back.',
        prog(R, 'off', 2, extra_keys=P10),
        route=R, off=2),
    row('A refusal stays on its step page, the scanner stays on, and Now does not move.',
        scan_refused(R, 'off', 4, 'the data to sign', P11, refusal(P16, P17_REQUEST), 'step page, data refused'),
        route=R, off=4),
    row('The request scanned again here is the wrong kind of code (P-36).',
        scan_refused(R, 'tx', 4, 'the signed transaction', DRAFT['P-73-tx-signed'], refusal(P36.format(a=PAYLOAD['r'], b=PAYLOAD['s'])), 'step page, wrong code'),
        route=R, tx=4),
    row('Expired and Unknown are outcomes too: no Send, no resend key. On the offline phone the waiting key is the same ("The Transmitter shows the result"), and "Record the result." is how to go on.',
        fphone(lab_out('tx', 'Expired'), outcome_page('expired'), **TX),
        fphone(lab_out('tx', 'Unknown'), outcome_page('unknown'), **TX),
        route=R, tx='out'),
    row('One minute before an auto-lock the offline phone says so (P-58). A lock erases the kept transaction and the round, on either phone.',
        fphone(lab(R, 'off', 8, 'progress page, before the lock'), lock_notice() + progress(R, 'off', 8), **OFF),
        phone(lab_end('off', 'after the unlock'), new_tx_empty(), tabs='offline', active='New transaction', **OFF_NOTABS),
        phone(lab_end('tx', 'after the unlock'), scan('a code', DRAFT['P-73-tx-idle']), tabs='tx', active='Transmit', **TX_NOTABS),
        route=R, off=8),
]

R = 'R2'
rows_tx = [
    row('The Transmitter made the unsigned transaction with live reads and wrote its time limit, which it shows from now on; Now is "Show the unsigned transaction". The offline phone has no list yet: its round starts when its Sign scanner reads the code (or the pasted text) and the checks pass (its step 1).',
        prog(R, 'tx', 2, window=CUR['R2-p2']),
        step_page(R, 'tx', 2, handoff('Unsigned transaction', NET, [P33], 14, animated=True), 'step page'),
        step_page(R, 'tx', 2, handoff('Unsigned transaction', NET, [P33], 14, view='text', raw='unsigned'), 'step page, Text view'),
        phone(lab(R, 'off', 1, 'Sign tab, before the round'), SIGN_READY, active='Sign', **OFF),
        phone(lab(R, 'off', 1, 'Sign tab, pasted text'), SIGN_PASTED, active='Sign', **OFF),
        route=R, tx=2, off=1),
    row('The offline phone read the transaction, so step 1 is Done there and Now is "Sign the transaction". The signing review gives the time limit in ledgers ("Time limit: 150 ledgers"). The Transmitter came back from the unsigned code: its step 2 is Done and Now is its waiting step, with "Show the unsigned transaction" as the outline key.',
        prog(R, 'tx', 3, window=CUR['R2-p3']),
        prog(R, 'off', 2),
        fphone(lab(R, 'off', 2, 'step page, signing review'), review_page(R, 'off', 2, P13_TX_T.format(n=WINDOW[R])), **OFF),
        route=R, tx=3, off=2),
    row('The same payment with a destination tag, as a deposit to an exchange needs: the tag sits under Destination at the same size.',
        fphone(lab(R, 'off', 2, 'step page, signing review, with a tag'), review_page(R, 'off', 2, P13_TX_T.format(n=WINDOW[R]), tag=TAG_EXAMPLE), **OFF),
        route=R, off=2),
    row('The Text view of that tagged transaction has the same <code>DestinationTag</code>.',
        step_page(R, 'tx', 2, handoff('Unsigned transaction', NET, [P33], 14, view='text', raw='unsigned-tag'), 'step page, Text view, with a tag'),
        route=R, tx=2),
    row('The offline phone signed: step 2 is Done there and Now is "Show the signed transaction". The Transmitter still waits on its step 3: nothing happened on it.',
        prog(R, 'tx', 3, window=CUR['R2-p3']),
        prog(R, 'off', 3),
        step_page(R, 'off', 3, handoff('Signed transaction', NET, [P12_1, P12_2[R]], 15, route=R), 'step page'),
        route=R, tx=3, off=3),
    row('The person pressed "The offline wallet shows the signed transaction" on the Transmitter: Now is "Scan the signed transaction". The offline phone came back from the signed code: Now is its waiting step, with "Show the signed transaction" as the outline key.',
        prog(R, 'tx', 4, window=CUR['R2-p3']),
        step_page(R, 'tx', 4, scan('the signed transaction', DRAFT['P-73-tx-signed'], head=False), 'step page, scan'),
        prog(R, 'off', 4),
        route=R, tx=4, off=4),
    row('The Transmitter read the signed transaction, so steps 1 to 4 are Done there and Now is "Send the transaction": the Transmit page shows the checks with the time limit, every field, then Send alone. The offline phone still waits.',
        prog(R, 'tx', 5, window=CUR['R2-p5']),
        fphone(lab(R, 'tx', 5, 'step page, Transmit'), transmit_page(R, 5, current=CUR['R2-t5']), **TX),
        prog(R, 'off', 4),
        route=R, tx=5, off=4),
    row('The Transmitter sent; its outcome replaces its list. On the offline phone the person pressed "The Transmitter shows the result": Now is "Record the result.". Both result keys end the round the same way: the Sign tab is ready again and the signing stays in "Signed by this wallet". Nothing to retry here: a new try is a new unsigned transaction.',
        fphone(lab_out('tx', 'Validated'), outcome_page('validated'), **TX),
        prog(R, 'off', 5),
        fphone(lab(R, 'off', 5, 'step page'), result_page(R), **OFF),
        phone(lab_end('off', 'Sign tab, ready'), SIGN_READY, tabs='offline', active='Sign', **OFF_NOTABS),
        phone(lab_end('off', 'Signed'), signed_list(R), tabs='offline', active='Signed', **OFF_NOTABS),
        route=R, tx='out', off=5),
    row('A transaction for another network is refused on the Sign tab; the scanner stays on and no round starts.',
        phone(lab(R, 'off', 1, 'Sign tab, refused'), f'<h1 class="screenhead" tabindex="-1">{esc(P3)}</h1>' + scan_live('the unsigned transaction', DRAFT['P-73-off-unsigned']) + refusal(P16, P17_NETWORK.format(a='Testnet', b='Mainnet')), active='Sign', **OFF),
        route=R, off=1),
    row('The unsigned text pasted here is refused (P-36); the field is cleared.',
        scan_refused(R, 'tx', 4, 'the signed transaction', DRAFT['P-73-tx-signed'], refusal(P36_UNSIGNED), 'step page, unsigned pasted', pasted='unsigned'),
        route=R, tx=4),
    row('Near the time limit (30 ledgers or fewer) the lamp turns caution. The words, the number and Send stay the same.',
        fphone(lab(R, 'tx', 5, 'step page, Transmit, near the time limit'), transmit_page(R, 5, current=CUR['R2-near']), **TX),
        route=R, tx=5),
    row('Expired and Unknown: no Send, no resend key; the offline phone\'s waiting key and "Record the result." end its side.',
        fphone(lab_out('tx', 'Expired'), outcome_page('expired'), **TX),
        fphone(lab_out('tx', 'Unknown'), outcome_page('unknown'), **TX),
        route=R, tx='out'),
    row('A lock on the offline phone keeps nothing: after the unlock the Sign scanner is ready, and the unsigned code can be scanned again.',
        phone(lab_end('off', 'after a lock and unlock'), SIGN_READY, tabs='offline', active='Sign', **OFF_NOTABS),
        route=R, off='out'),
]

def code_row(caption, route, show, n_show, scan_, n_scan, title, scan_title, scan_line, raw, lines, seed):
    sp = lambda body, view: step_page(route, show, n_show, body, view)
    sc = lambda body, view: step_page(route, scan_, n_scan, body, view)
    return row(caption,
        sp(handoff(title, NET, lines, seed, route=route), 'step page, QR code, one frame'),
        sp(handoff(title, NET, lines, seed, view='text', raw=raw, route=route), 'step page, Text'),
        sp(handoff(title, NET, lines, seed, animated=True, route=route), 'step page, animated QR code'),
        filmstrip(seed),
        sc(scan_live(scan_title, scan_line, 50, head=False), 'step page, camera on'),
        sc(scan_live(scan_title, scan_line, 100, head=False), 'step page, code read, then the progress page opens'),
        route=route, **{show: n_show, scan_: n_scan})

def code_row_compact(caption, route, show, n_show, scan_, n_scan, title, scan_title, scan_line, raw, lines, seed):
    """A smaller code (critique 2 polish): the same four views as the full set (one QR code,
    Text, animated with Pause / Next frame and P-64, the receiver at 50 percent), as bare plates
    without the phone frame, step header or 'Back to the steps', which the full set shows once."""
    mini = lambda who, body: f'<div class="dev mini"><span class="who">{esc(who)}</span>{body}</div>'
    return row(caption,
        mini(lab(route, show, n_show, 'QR code'), handoff(title, NET, lines, seed, route=route)),
        mini(lab(route, show, n_show, 'Text'), handoff(title, NET, lines, seed, view='text', raw=raw, route=route)),
        mini(lab(route, show, n_show, 'animated'), handoff(title, NET, lines, seed, animated=True, route=route)),
        mini(lab(route, scan_, n_scan, 'camera on'), scan_live(scan_title, scan_line, 50)),
        route=route, **{show: n_show, scan_: n_scan})

def codes_heading(text):
    return f'<h2 class="page" style="margin:8px 0 12px">{text}</h2>'

def write(fname, title, lead, rows):
    intro = (lead + ' Each phone has its own numbered list, in its own words: its own steps (make, show a code, scan a code, sign, send, record the result) and a waiting step for what the other phone must do. The current step is expanded in place in the list, with its key; nothing above the list repeats it. The person presses a waiting step\'s key when the other phone has done its part; that marks it Done and unlocks this phone\'s next step. A step is Done only after its event on that phone (its own action, a read with passing checks, or the press), so a list never runs ahead; a read also marks every earlier step Done. Each row is one moment with both phones side by side; every frame label starts with that phone\'s own step.'
             + ' Every string in the lists, the step pages, the switch and Copy is a <b>DRAFT</b> (see key-round-guide.html) and is not approved. '
             'Approved strings are copied unchanged. Text and every paste field use raw JSON, never the QR encoding. '
             'The spine (../EXPERIENCE.md, "Round guide") wins on conflict.')
    doc = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
           f'<title>{esc(title)}</title><style>{ns["CSS"]}{EXTRA_CSS}</style></head><body><h1 class="page">{esc(title)}</h1>'
           f'<p class="intro">{intro}</p>{"".join(rows)}</body></html>')
    (OUT / fname).write_text(doc)
    print('wrote', OUT / fname)

# The codes in every view (critique 2 polish): one full set, for the largest payload (the signed
# transaction: SigningPubKey and TxnSignature make it the longest JSON on both routes), then each
# other code compactly with the same four views.
assert len(RAW['signed-R1']) > max(len(RAW['request']), len(RAW['data'])) and len(RAW['signed-R2']) > len(RAW['unsigned'])
rows_off += [codes_heading('The codes in every view'),
    code_row('The signed transaction, every view. It is the largest code, so the animated QR code is the common case: one QR code, Text, animated with Pause and Next frame (P-64), the frames it loops through, then the Transmitter with the camera on and the read.',
             'R1', 'off', 6, 'tx', 4, 'Signed transaction', 'the signed transaction', DRAFT['P-73-tx-signed'], 'signed-R1', [P12_1, P12_2['R1']], 23),
    code_row_compact('The request, the same four views as plates: shown by the offline wallet, read by the Transmitter (its Transmit tab, before its round).',
             'R1', 'off', 2, 'tx', 1, 'Data to sign needed', 'a code', DRAFT['P-73-tx-idle'], 'request', [P9], 21),
    code_row_compact('The data to sign: shown by the Transmitter, read by the offline wallet.',
             'R1', 'tx', 2, 'off', 4, 'Data to sign', 'the data to sign', P11, 'data', [P57_DATA], 22),
]
rows_tx += [codes_heading('The codes in every view'),
    code_row('The signed transaction, every view, as on the offline-starts page.',
             'R2', 'off', 3, 'tx', 4, 'Signed transaction', 'the signed transaction', DRAFT['P-73-tx-signed'], 'signed-R2', [P12_1, P12_2['R2']], 25),
    code_row_compact('The unsigned transaction, the same four views as plates: shown by the Transmitter, read by the offline wallet (its Sign tab, before its round).',
             'R2', 'tx', 2, 'off', 1, 'Unsigned transaction', 'the unsigned transaction', DRAFT['P-73-off-unsigned'], 'unsigned', [P33], 24),
]
COUNTS = {'R1': '8 steps on the offline wallet, 5 on the Transmitter', 'R2': '5 steps on the Transmitter, 5 on the offline wallet'}
assert total('R1', 'off') == 8 and total('R1', 'tx') == total('R2', 'tx') == total('R2', 'off') == 5
def counts(route):
    return COUNTS[route]
write('key-round-offline-starts.html', DRAFT['P-79-off'] + f' (Offline-builds: {counts("R1")})',
      'The offline wallet makes the transaction and asks the Transmitter only for what it cannot know (Sequence, Fee, ledger index). It signs; the Transmitter sends; the offline wallet records the result.', rows_off)
write('key-round-transmitter-starts.html', DRAFT['P-79-tx'] + f' (Transmitter-builds: {counts("R2")})',
      'The synced Transmitter makes the whole unsigned transaction with live reads. The offline wallet checks every field and signs; the Transmitter sends; the offline wallet records the result.', rows_tx)

index_rows = [
    row('<b>Two flows, by who starts.</b> Each has its own page, with each phone\'s own list at every moment.',
        f'<div class="dev">{plate("Pages", f"<p><a href=\"key-round-offline-starts.html\">{esc(DRAFT[chr(80)+chr(45)+chr(55)+chr(57)+chr(45)+chr(111)+chr(102)+chr(102)])}</a> ({counts(chr(82)+chr(49))})</p><p><a href=\"key-round-transmitter-starts.html\">{esc(DRAFT[chr(80)+chr(45)+chr(55)+chr(57)+chr(45)+chr(116)+chr(120)])}</a> ({counts(chr(82)+chr(50))})</p>")}</div>',
        f'<div class="dev">{drafts_table()}</div>'),
]
write('key-round-guide.html', 'Round guide: index and draft strings',
      'Owner feedback 2026-11-15: round pages are task screens with no tab bar (focus mode); each phone has its own step list with waiting steps the person marks complete; the round has a progress page and one page per own step; every hand-off plate has a QR / Text switch and Copy; the flows are split by who starts.', index_rows)
