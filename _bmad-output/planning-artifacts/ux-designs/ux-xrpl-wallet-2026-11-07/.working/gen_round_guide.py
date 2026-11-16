"""Round guide mock (owner feedback 2026-11-15): the step strip with the device on
every step, the QR / Text switch and the Copy key on every hand-off plate.

Reuses the primitives and CSS of gen_mocks.py (only its definitions run, never its
page writes). Every draft string is in DRAFT below, so the mock and the spine's
P-66..P-86 rows read from one place. Approved strings are copied, never reworded.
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
    'P-68-off': 'Offline wallet',
    'P-68-tx': 'Transmitter wallet',
    # Owner 2026-11-15: the send and the record-the-result steps are one last step that BOTH phones
    # take (the Transmitter sends; the offline wallet records the result). Its list words are the two
    # existing instructions together; each phone's step header names only its own part (BOTH_PART).
    # Who acts (the tag on each step), owner 2026-11-15: a step only one phone takes (make the
    # transaction, sign) names that phone; a hand-off step (one phone shows a code, the other scans
    # it) and the last step are "Both" (P-86). On a Both step each phone's header and progress key
    # name its own part (PARTS below).
    'R1': ['Make the transaction.', 'Scan the request.', 'Scan the data to sign.', 'Sign the transaction.',
           'Scan the signed transaction.', 'Send the transaction. Record the result.'],
    'R1-dev': ['off', 'both', 'both', 'off', 'both', 'both'],
    'R2': ['Make the transaction.', 'Scan the unsigned transaction.', 'Sign the transaction.',
           'Scan the signed transaction.', 'Send the transaction. Record the result.'],
    'R2-dev': ['tx', 'both', 'off', 'both', 'both'],
    'P-69': 'Use the {device} now.',
    'P-70-qr': 'QR code',
    'P-70-text': 'Text',
    'P-71-key': 'Copy the text',
    'P-71-done': 'The app copied the text.',
    'P-72': 'This text has the same data as the code. If you cannot scan the code, paste this text in the other wallet.',
    'P-75': 'Step {n} of {total} · {device}',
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
    # The who-acts tag of a step that both phones take (P-68 names one phone).
    'P-86': 'Both',
}
SEND_WORDS = 'Send the transaction.'
BOTH_PART = {'tx': SEND_WORDS, 'off': DRAFT['P-83']}
assert DRAFT['R1'][-1] == DRAFT['R2'][-1] == f"{BOTH_PART['tx']} {BOTH_PART['off']}"
assert DRAFT['R1-dev'][-1] == DRAFT['R2-dev'][-1] == 'both'
# One-phone steps are exactly "make" and "sign"; every other step is a hand-off or the last step (Both).
assert all((dv != 'both') == (w.startswith('Make') or w.startswith('Sign')) for r in ('R1', 'R2') for w, dv in zip(DRAFT[r], DRAFT[r + '-dev']))
assert len(DRAFT['R1']) == len(DRAFT['R1-dev']) == 6 and len(DRAFT['R2']) == len(DRAFT['R2-dev']) == 5

def tag(dv):
    """The who-acts tag of a step: P-68 for one phone, P-86 "Both"."""
    return DRAFT['P-86'] if dv == 'both' else DRAFT['P-68-' + dv]

def acts(dv, here):
    """This phone takes part in the step (its own step, or a Both step)."""
    return dv == here or dv == 'both'

EXTRA_CSS = """
.k.ic{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.hdr{padding-bottom:10px}
.hdr .k{flex:none}
.ident{display:flex;flex-wrap:wrap;align-items:center;gap:4px;min-width:0}
.ident .wname{font-weight:600;font-size:.875rem;overflow-wrap:anywhere}
.ident .stamp,.ident .netlabel{white-space:nowrap;letter-spacing:.05em}
.ident .stamp{padding:1px 4px}
.ident .stamp.kind{white-space:normal;overflow-wrap:anywhere;max-width:100%;font-size:.75rem;letter-spacing:.08em;padding:2px 5px;border:2px solid var(--ink);color:var(--ink);line-height:1.25}
.phone{gap:16px}
.now{display:flex;flex-direction:column;gap:10px}
.k.wide{display:block;width:100%}
.k.wide.ic{display:flex}
.handover{font-weight:600;font-size:1.0625rem;line-height:1.25;margin:0}
.map{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--scribe);padding-top:12px}
.guide{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.guide li{display:grid;grid-template-columns:1.5rem minmax(0,1fr) auto;column-gap:8px;row-gap:2px;align-items:baseline;padding:6px 8px;border-radius:2px}
.guide{container-type:inline-size}
@container (max-width:14rem){.guide li{grid-template-columns:1.5rem minmax(0,1fr)}.guide li .mk{grid-column:2;justify-self:start}.guide li .mk:empty{display:none}.guide li .dv{letter-spacing:.04em}}
.guide li .n{font-family:"Azeret Mono",ui-monospace,monospace;font-size:.75rem;color:var(--muted);font-variant-numeric:tabular-nums}
.guide li .body{display:flex;flex-direction:column;gap:1px;min-width:0}
.guide li .dv{overflow-wrap:anywhere;min-width:0;font-weight:600;font-size:.6875rem;line-height:1.2;letter-spacing:.12em;text-transform:uppercase;color:var(--ink)}
.guide li .lb{overflow-wrap:anywhere}
.guide li .mk{font-weight:600;font-size:.6875rem;line-height:1.2;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.guide li.done{padding-top:3px;padding-bottom:3px}
.guide li.done .lb{color:var(--muted);font-size:.8125rem}
.guide li.done .body{flex-direction:row;flex-wrap:wrap;align-items:baseline;column-gap:8px}
.guide li.done .dv{color:var(--muted);font-weight:500}
.guide li.now{background:var(--recess);box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14);padding-top:8px;padding-bottom:8px;margin:2px 0}
.guide li.now .lb{font-weight:600}
.guide li.now .dv{color:var(--ink);align-self:flex-start;max-width:100%;box-sizing:border-box;border:1px solid var(--edge);border-radius:1px;padding:1px 5px;line-height:1.3}
.guide li.now .mk{color:var(--chassis);background:var(--ink);padding:1px 6px;border-radius:1px}
.roundkeys{display:flex;flex-wrap:wrap;gap:8px;border-top:1px solid var(--scribe);padding-top:12px}
.stephead{display:flex;flex-direction:column;gap:4px}
.stephead.other .handover{font-size:1.1875rem}
.stepwords{margin:0;font-size:.9375rem;line-height:1.35}
.k.primary{min-height:3rem;font-size:.875rem;padding:10px 16px;display:flex;align-items:center;justify-content:center}
.k.primary:not(.commit):not(.danger):not(.out){border:2px solid var(--ink);padding:9px 15px;box-shadow:inset 0 1px 0 0 rgb(255 255 255/.24),0 1px 3px 0 rgb(0 0 0/.4)}
section.now{gap:16px}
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
section.now,.resultkeys,.keptcancel{container-type:inline-size}
section.now .k,.resultkeys .k,.keptcancel .k{overflow-wrap:break-word;word-break:normal;hyphens:none}
@container (max-width:15rem){section.now .k,.resultkeys .k,.keptcancel .k{letter-spacing:0;padding-inline:8px}}
"""

def guide(route, now):
    """The map of the round. Done rows are quiet, the current row is the one recess, later rows
    are plain. The device is an ink legend word on every later row, a stamp on the current row.
    The mark wraps to its own line before it can crush the words (200% text, 320px)."""
    labels, devs = DRAFT[route], DRAFT[route + '-dev']
    total = len(labels)
    lis = ''
    for i, (lb, dv) in enumerate(zip(labels, devs), 1):
        st = 'done' if i < now else 'now' if i == now else 'next'
        mk = DRAFT['P-67-done'] if st == 'done' else DRAFT['P-67-now'] if st == 'now' else ''
        cur = ' aria-current="step"' if st == 'now' else ''
        lis += (f'<li class="{st}"{cur}><span class="n" aria-label="Step {i} of {total}.">{i}</span>'
                f'<span class="body"><span class="dv">{esc(tag(dv))}</span><span class="lb">{esc(lb)}</span></span>'
                f'<span class="mk">{esc(mk)}</span></li>')
    return f'<section class="map"><h2 class="legend">{esc(DRAFT["P-66"])}</h2><ol class="guide">{lis}</ol></section>'

def handover(dev, focus=True):
    assert dev != 'both'  # both phones act on a Both step: no hand-over line
    name = DRAFT['P-68-' + dev]
    ti = ' tabindex="-1"' if focus else ''
    return f'<p class="handover"{ti}>{esc(DRAFT["P-69"].format(device=name))}</p>'


P37 = 'Show the request'
P57_SCAN_DATA = 'Scan the data to sign'
P57_SCAN_SIGNED = 'Scan the signed transaction'

# Each phone's part of a Both step (owner 2026-11-15): the step header's bold line and the progress
# key on that phone. The showing phone's part is its "Show ..." key words (P-37 approved, P-77); the
# scanning phone's part is the step's words; the last step is "Send the transaction." / P-83.
PARTS = {
    ('R1', 2): {'off': P37, 'tx': DRAFT['R1'][1]},
    ('R1', 3): {'tx': DRAFT['P-77-data'], 'off': DRAFT['R1'][2]},
    ('R1', 5): {'off': DRAFT['P-77-signed'], 'tx': DRAFT['R1'][4]},
    ('R1', 6): BOTH_PART,
    ('R2', 2): {'tx': DRAFT['P-77-unsigned'], 'off': DRAFT['R2'][1]},
    ('R2', 4): {'off': DRAFT['P-77-signed'], 'tx': DRAFT['R2'][3]},
    ('R2', 5): BOTH_PART,
}
assert {k_ for k_ in PARTS} == {(r, i) for r in ('R1', 'R2') for i, dv in enumerate(DRAFT[r + '-dev'], 1) if dv == 'both'}
def same_words(a, b):
    return a.rstrip('.') == b.rstrip('.')

def progress(route, now, dev_here, key_text, again=None, extra_keys=(), tail_html='', window=None):
    """The progress page (owner 2026-11-15, "option B": the list never runs ahead). Each phone's
    list moves only on a real action on THAT phone, so no step shows Done before it happened:
    - a read whose checks pass, a signature, a send, or a result key finishes the step it belongs
      to, and every earlier step at once (a read of the signed code also finishes the sign);
    - "Back to the steps" from a page that shows a code finishes THAT hand-off step only, and Now
      moves to the next step, even when it is the other phone's alone (sign). A list may lag
      behind the other phone's list (the Transmitter still shows "Sign" after the offline phone
      signed); it is never ahead of it.
    The page has one filled key, and it is always THIS phone's next action:
    - the current step is a Both step (a hand-off, or the last step): this phone's part (PARTS):
      "Show ..." on the phone that shows the code, "Scan ..." on the phone that scans it, "Send the
      transaction" / "Record the result." on the last step. No hand-over line: both phones act;
    - the current step is this phone's alone (sign): its action;
    - the current step is the OTHER phone's alone (sign; it follows "Back to the steps" from a
      code): the hand-over line P-69 "Use the {device} now." leads the page and takes focus (the
      person switches phones first: top to bottom is the order of operations), then the filled
      key is this phone's part of the NEXT step ("Scan the signed transaction"), then the outline
      "Show ..." key;
    `again` is the outline "Show ..." key for the code this phone showed last. It stays until this
    phone's next read proves the other phone read it, so it is on every page between "Back to the
    steps" and that read, and on the last step (nothing proves the Transmitter read the signed code).
    The filled key is tall (3rem); the outline key is the standard 2.25rem, so weight never
    depends on colour. The list is the map below; the round-level keys sit apart under it."""
    devs = DRAFT[route + '-dev']
    other = not acts(devs[now - 1], dev_here)
    if devs[now - 1] == 'both':
        part = PARTS[(route, now)][dev_here]
        assert same_words(key_text, part), (route, now, dev_here, key_text, part)
        assert not (part.startswith('Show') and again), (route, now, again)
    if other:
        nxt = PARTS[(route, now + 1)][dev_here]
        assert same_words(key_text, nxt) and nxt.startswith('Scan'), (route, now, dev_here, key_text, nxt)
        assert again and again.startswith('Show'), (route, now, again)
    elif devs[now - 1] != 'both':
        assert not key_text.startswith('Show') and (again is None or again.startswith('Show')), (route, now, key_text)
    else:
        assert again is None or again.startswith('Show'), (route, now, again)
    lead = handover(devs[now - 1], focus=True) if other else ''
    ti = '' if other else ' tabindex="-1"'
    first = f'<span class="k wide primary"{ti}>{esc(key_text)}</span>'
    then = f'<span class="k out wide">{esc(again)}</span>' if again else ''
    top = f'<section class="now">{lead}{first}{then}</section>'
    tail = ''
    if extra_keys:
        tail = '<div class="roundkeys">' + ''.join(f'<span class="k out sm">{esc(x)}</span>' for x in extra_keys) + '</div>'
    vw = window_gauge(route, window) if window else ''
    return top + vw + guide(route, now) + tail + tail_html

def stephead(route, n, dev, here=None):
    """Step header. On a Both step (`dev` is 'both': a hand-off or the last step) P-75 names "Both"
    and the bold line is THIS phone's part of the step (`here` is required, PARTS): "Show ..." on
    the phone that shows the code, "Scan ..." on the phone that scans it, "Send the transaction." /
    "Record the result." on the last step. No hand-over line: both phones act. On a step this phone takes (scan, sign, send; `here` is None or equals
    `dev`), the step's words are the bold line. On a step the OTHER phone takes (this phone
    only shows a code), device first: the bold line is the hand-over line P-69 naming the
    device that acts, and the step's words follow as the secondary line. P-75 stays the small
    first line. The bold line takes focus."""
    total = len(DRAFT[route])
    assert dev == DRAFT[route + '-dev'][n - 1], (route, n, dev)
    head = DRAFT['P-75'].format(n=n, total=total, device=tag(dev))
    if dev == 'both':
        words = esc(PARTS[(route, n)][here])
    else:
        words = esc(DRAFT[route][n - 1])
    if here and not acts(dev, here):
        return (f'<div class="stephead other"><p class="legend">{esc(head)}</p>'
                f'{handover(dev)}<p class="stepwords">{words}</p></div>')
    return (f'<div class="stephead"><p class="legend">{esc(head)}</p>'
            f'<p class="handover" tabindex="-1">{words}</p></div>')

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
    if view == 'qr':
        face = qr_fill(seed, f'QR code: {title.lower()} for {net}')
        if animated:
            face += keys(k('Continue' if paused else 'Pause', 'out sm'), k('Next frame', 'out sm'))
            face += f'<p class="cap2">{esc(P64_CAP)}</p>'
    else:
        face = f'<pre class="raw" tabindex="0" aria-label="Text of the code">{raw_html(RAW[raw])}</pre><p class="cap2">{esc(DRAFT["P-72"])}</p>'
    tools = f'<div class="tools">{seg}</div>'
    copy = f'<div class="copyrow"><span class="k out sm">{esc(DRAFT["P-71-key"])}</span></div>'
    st = ''
    if copied:
        st += f'<p class="copied" role="status">{esc(DRAFT["P-71-done"])}</p>'
        if signed:
            st += warning_sentence(P24[route])
    ls = ''.join(f'<p class="cap2" style="color:var(--ink)">{esc(x)}</p>' for x in lines)
    if title == 'Signed transaction':
        # The offline phone shows the full grouped hash after signing (owner 2026-11-15), under the
        # code and its lines, so the QR still comes right after the switch.
        ls += txfl([('Transaction hash', hashgrp(TXHASH))], {'Transaction hash': ''})
    head = f'<div class="ptitle"><h2 class="title">{esc(title)}</h2>{stamps_net(net)}</div>'
    return plate('', f'{head}{tools}<div class="face">{face}{ls}</div>{copy}{st}{extra}')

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

def scan(title, line, pasted=None):
    val = esc(RAW[pasted]) if pasted else ''
    cam = 'k out sm' if pasted else 'k wide primary'
    inner = (f'<span class="{cam}">Scan {esc(title)} with the camera</span>'
             f'<div class="field"><span class="legend">Or paste the text of {esc(title)}</span><div class="in" style="font-family:Azeret Mono,monospace;font-size:.75rem;overflow-wrap:anywhere;white-space:pre-wrap">{val}</div></div>'
             + (keys(k('Use the pasted text', 'sm')) if pasted else ''))
    return plate('', f'<h2 class="title">Scan {esc(title)}</h2><p class="cap2" style="color:var(--ink)">{esc(line)}</p><div class="scan">{inner}</div>')

def scan_live(title, line, percent=None):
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
        return plate('', f'<h2 class="title">Scan {esc(title)}</h2><p class="cap2" style="color:var(--ink)">{esc(line)}</p><div class="scan scan-read">{inner}</div>')
    inner = (f'<div class="viewfinder" role="img" aria-label="Camera view"><span></span></div>{prog}'
             f'<span class="k out sm">{esc(STOP_CAMERA)}</span>')
    return plate('', f'<h2 class="title">Scan {esc(title)}</h2><p class="cap2" style="color:var(--ink)">{esc(line)}</p><div class="scan">{inner}</div>')

def filmstrip(seed, n=4, current=2):
    """Mock annotation only, outside the phone: the frames an animated code loops through."""
    cells = ''.join(f'<figure class="{"cur" if i == current else ""}">{qr(seed * 10 + i, f"Frame {i}", modules=37, px=2)}<figcaption>frame {i} / {n}</figcaption></figure>' for i in range(1, n + 1))
    return f'<div class="dev"><span class="who">Annotation: the frames it loops through</span><div class="film">{cells}</div></div>'

def row(caption, *devs):
    return f'<div class="row"><p class="cap">{caption}</p>{"".join(devs)}</div>'

def drafts_table():
    rows = ''
    for key, val in DRAFT.items():
        if key.endswith('-dev'):
            continue
        v = ' · '.join(f'{i}. {x}' for i, x in enumerate(val, 1)) if isinstance(val, list) else val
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

def review_page(route, n, timelimit, extra='', tag=NONE):
    lls = LLS[route]
    return (stephead(route, n, 'off') + well(NET, [timelimit, P51.format(n=lls)])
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
    return stephead(route, n, 'both', 'tx') + f'<section class="plate txpage">{body}</section>' + back(apart=True)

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
    # The outcome is on the last step, which BOTH phones take (owner 2026-11-15): the offline phone's
    # part ("Record the result.") is Now in its list already, so no hand-over line P-69 follows.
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
    n = len(DRAFT[route])
    sent, nots = DRAFT['P-84-sent'], DRAFT['P-84-not']
    why = f'<p class="cap2" style="color:var(--ink)">{esc(DRAFT["P-85"])}</p>'
    if route == 'R1':
        body = plate(P18_TITLE, kept_summary() + f'<p style="margin:0">{esc(P18_LINE)}</p>' + why
                     + '<div class="resultkeys">' + k(sent, 'primary wide') + k(P18_KEYS[1], 'out wide') + '</div>'
                     + f'<div class="keptcancel">{k(nots, "danger wide")}</div>')
    else:
        body = plate('', kept_summary() + why
                     + '<div class="resultkeys">' + k(sent, 'primary wide') + k(nots, 'out wide') + '</div>')
    return stephead(route, n, 'both', 'off') + body + back(apart=True)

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
    # Kind first (critique 2 P3): the kind stamp leads the identity line, larger and ink-edged,
    # the same for every kind, so only its word tells the phones apart (Wallet kind is not a colour).
    ident = (f'<div class="ident"><span class="stamp kind">{esc(kind)}</span><span class="wname">{esc(wallet)}</span>'
             f'<span class="netlabel">{esc(net)}</span>{warn}</div>')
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

# ---------- the storyboard: one current step for the whole round (owner 2026-11-15) ----------
# Option B (owner 2026-11-15): each phone's list moves only on a real action on that phone, so a
# list may lag behind the other phone's, never run ahead. Every row is one step; every frame label
# and every row caption starts with it ("Step n of N · device"), and the step header or the list's
# Now inside the frame say the same (a lagging list sits in the row of the step it shows as Now). A frame after the round
# has ended (or before a phone knows the round) says "Round ended" instead.
def where(route, n):
    return f'Step {n} of {len(DRAFT[route])} · {tag(DRAFT[route + "-dev"][n - 1])}'

def lab(route, n, who):
    return f'{where(route, n)} — {who}'

ENDED = 'Round ended — '

def cap(route, n, text):
    return f'<b>{esc(where(route, n))}</b> — {text}'

def cap_ended(text):
    return f'<b>Round ended</b> — {text}'

OFF_NOTABS = {k_: v for k_, v in OFF.items() if k_ != 'tabs'}
TX_NOTABS = {k_: v for k_, v in TX.items() if k_ != 'tabs'}
SIGN_READY = f'<h1 class="screenhead" tabindex="-1">{esc(P3)}</h1>' + scan('the unsigned transaction', DRAFT['P-73-off-unsigned'])

# The tagged example (critique 3 P1): its own unsigned JSON, so the Text view and the review
# agree; the main payment (and its hex and hash) stays untagged.
RAW['unsigned-tag'] = RAW['unsigned'].replace('"Destination": "%s",\n' % DEST, '"Destination": "%s",\n  "DestinationTag": %s,\n' % (DEST, TAG_EXAMPLE))
assert f'"DestinationTag": {TAG_EXAMPLE},' in RAW['unsigned-tag'] and 'DestinationTag' not in RAW['unsigned'] + RAW['hex']

def scan_refused(route, n, dev, title, line, refusal_html, who, S, pasted=None):
    """After a refused paste the scan plate is ready again (scan-plate rule: the scanner stays
    ready): the field is cleared and the camera key is the primary again, so no filled key
    offers the refused text a second time. After a refused camera read the camera stays on."""
    body = scan(title, line) if pasted else scan_live(title, line)
    return fphone(lab(route, n, who), stephead(route, n, 'both', dev) + body + refusal_html + back(), **S)

R = 'R1'
rows_off = [
    row(cap(R, 2, 'The offline wallet made the payment. Step 2 is Both: the offline phone\'s part is "Show the request" (its filled key and its step header), the Transmitter\'s part is the scan. The Transmitter scans from its Transmit tab and checks the account on the ledger.'),
        fphone(lab(R, 2, 'Offline wallet: progress page'), progress(R, 2, 'off', P37, extra_keys=(P10_KEY,)), **OFF),
        fphone(lab(R, 2, 'Offline wallet: step page'), stephead(R, 2, 'both', 'off') + handoff('Data to sign needed', NET, [P9], 11) + back(), **OFF),
        phone(lab(R, 2, 'Transmitter wallet: Transmit tab'), scan('a code', DRAFT['P-73-tx-idle']), active='Transmit', **TX),
        fphone(lab(R, 2, 'Transmitter wallet: reading the ledger'), plate('', f'<h2 class="checking">Checking <span class="data">{addr(ACCOUNT)}</span> on Mainnet</h2><p class="idle">Reading the ledger…</p>'), **TX)),
    row(cap(R, 3, 'The Transmitter read the request, so step 2 is done on both phones. The Transmitter shows the data to sign. On the offline phone, "Back to the steps" from the request turned step 2 Done and moved Now to step 3: "Scan the data to sign" is the filled key, and "Show the request" stays as an outline key. The scan reads the code or the pasted text.'),
        fphone(lab(R, 3, 'Transmitter wallet: progress page'), progress(R, 3, 'tx', DRAFT['P-77-data']), **TX),
        fphone(lab(R, 3, 'Transmitter wallet: step page'), stephead(R, 3, 'both', 'tx') + handoff('Data to sign', NET, [P57_DATA], 12) + back(), **TX),
        fphone(lab(R, 3, 'Offline wallet: progress page'), progress(R, 3, 'off', P57_SCAN_DATA, again=P37, extra_keys=(P10_KEY,)), **OFF),
        fphone(lab(R, 3, 'Offline wallet: step page (scan)'), stephead(R, 3, 'both', 'off') + scan('the data to sign', P11) + back(), **OFF),
        fphone(lab(R, 3, 'Offline wallet: step page (paste)'), stephead(R, 3, 'both', 'off') + scan('the data to sign', P11, pasted='data') + back(), **OFF)),
    row(cap(R, 4, 'The offline phone read the data to sign, so steps 1 to 3 are Done there and Now is step 4. "Sign the transaction" opens the signing review: the well, every field, Sign and Do not sign. On the Transmitter, "Back to the steps" from the data to sign turned step 3 Done, and only step 3: Now is step 4, the offline wallet\'s step, so P-69 "Use the Offline wallet now." leads the page. The filled key is its own next action, "Scan the signed transaction", and "Show the data to sign" stays as an outline key.'),
        fphone(lab(R, 4, 'Offline wallet: progress page'), progress(R, 4, 'off', 'Sign the transaction'), **OFF),
        fphone(lab(R, 4, 'Offline wallet: step page (signing review)'), review_page(R, 4, P13_OFF), **OFF),
        fphone(lab(R, 4, 'Transmitter wallet: progress page'), progress(R, 4, 'tx', P57_SCAN_SIGNED, again=DRAFT['P-77-data']), **TX)),
    row(cap(R, 5, 'The offline phone signed. Its filled key shows the signed transaction (the full hash under the code; Copy shows P-24). On the Transmitter the list still has Now on step 4 (it did not see the signature); its filled key "Scan the signed transaction" opens this step\'s scan page. The Transmit paste field also takes a hex <code>tx_blob</code> from another tool (planned; not built yet).'),
        fphone(lab(R, 5, 'Offline wallet: progress page'), progress(R, 5, 'off', DRAFT['P-77-signed']), **OFF),
        fphone(lab(R, 5, 'Offline wallet: step page'), stephead(R, 5, 'both', 'off') + handoff('Signed transaction', NET, [P12_1, P12_2[R]], 13, view='text', copied=True, signed=True, raw='signed-R1', route=R) + back(), **OFF),
        fphone(lab(R, 5, 'Transmitter wallet: step page (scan)'), stephead(R, 5, 'both', 'tx') + scan('the signed transaction', DRAFT['P-73-tx-signed']) + back(), **TX),
        fphone(lab(R, 5, 'Transmitter wallet: step page (paste hex)'), stephead(R, 5, 'both', 'tx') + scan('the signed transaction', DRAFT['P-73-tx-signed'], pasted='hex') + back(), **TX)),
    row(cap(R, 6, 'The Transmitter read the signed transaction, so steps 1 to 5 are Done there at once (the read also proves the signature) and Now is step 6, which both phones take. The Transmitter\'s part is "Send the transaction"; it now shows the time limit against the ledger. The Transmit page shows the checks, every field, then Send alone. From a pasted hex blob the network is not checked: P-74 sits above the checks and the network line is P-82. Not built yet: today\'s app refuses a hex paste.'),
        fphone(lab(R, 6, 'Transmitter wallet: progress page'), progress(R, 6, 'tx', 'Send the transaction', window=CUR['R1-p6']), **TX),
        fphone(lab(R, 6, 'Transmitter wallet: step page (Transmit)'), transmit_page(R, 6, current=CUR['R1-t6']), **TX),
        fphone(lab(R, 6, 'Transmitter wallet: step page (Transmit, from hex)'), transmit_page(R, 6, hexed=True, current=CUR['R1-hex']), **TX)),
    row(cap(R, 6, 'The Transmitter sent; its outcome replaces its list. Now stays on step 6 for the offline phone\'s part. There, "Back to the steps" from the signed code turned step 5 Done and moved Now to step 6: "Record the result." is the filled key. The step page shows the kept transaction with the same hash as the outcome. "The transaction was sent" ends the round at once.'),
        fphone(lab(R, 6, 'Transmitter wallet: outcome'), outcome_page('validated'), **TX),
        fphone(lab(R, 6, 'Offline wallet: progress page'), progress(R, 6, 'off', DRAFT['P-83'], again=DRAFT['P-77-signed']), **OFF),
        fphone(lab(R, 6, 'Offline wallet: step page'), result_page(R), **OFF),
        phone(ENDED + 'Offline wallet: after "The transaction was sent"', new_tx_empty(), tabs='offline', active='New transaction', **OFF_NOTABS)),
    row(cap(R, 6, '"The transaction was not sent" asks first (P-61): the signed transaction can still be valid. Erase ends the round. "Start the request again" keeps the transaction and goes back to step 2 with a new request (next row).'),
        fphone(lab(R, 6, 'Offline wallet: step page, confirm'), stephead(R, 6, 'both', 'off') + erase_confirm(R), **OFF),
        phone(ENDED + 'Offline wallet: after Erase', new_tx_empty(), tabs='offline', active='New transaction', **OFF_NOTABS)),
    row(cap(R, 2, 'After "Start the request again": the same transaction, a new request. The retry checks decide when the data to sign comes back.'),
        fphone(lab(R, 2, 'Offline wallet: progress page'), progress(R, 2, 'off', P37, extra_keys=(P10_KEY,)), **OFF)),
    row(cap(R, 3, 'A refusal stays on its step page, the scanner stays on, and Now does not move.'),
        scan_refused(R, 3, 'off', 'the data to sign', P11, refusal(P16, P17_REQUEST), 'Offline wallet: step page, data refused', OFF)),
    row(cap(R, 5, 'The request scanned again here is the wrong kind of code (P-36).'),
        scan_refused(R, 5, 'tx', 'the signed transaction', DRAFT['P-73-tx-signed'], refusal(P36.format(a=PAYLOAD['r'], b=PAYLOAD['s'])), 'Transmitter wallet: step page, wrong code', TX)),
    row(cap(R, 6, 'Expired and Unknown are outcomes too: no Send, no resend key, and the offline phone\'s part of step 6 is how to go on.'),
        fphone(lab(R, 6, 'Transmitter wallet: outcome, expired'), outcome_page('expired'), **TX),
        fphone(lab(R, 6, 'Transmitter wallet: outcome, unknown'), outcome_page('unknown'), **TX)),
    row(cap(R, 6, 'One minute before an auto-lock the offline phone says so (P-58). A lock erases the kept transaction and the round, on either phone.'),
        fphone(lab(R, 6, 'Offline wallet: progress page, before the lock'), lock_notice() + progress(R, 6, 'off', DRAFT['P-83'], again=DRAFT['P-77-signed']), **OFF),
        phone(ENDED + 'Offline wallet: after the unlock', new_tx_empty(), tabs='offline', active='New transaction', **OFF_NOTABS),
        phone(ENDED + 'Transmitter wallet: after the unlock', scan('a code', DRAFT['P-73-tx-idle']), tabs='tx', active='Transmit', **TX_NOTABS)),
]

R = 'R2'
rows_tx = [
    row(cap(R, 2, 'The Transmitter made the unsigned transaction with live reads and wrote its time limit, which it shows from now on. Step 2 is Both: the Transmitter\'s part is "Show the unsigned transaction", the offline phone\'s part is the scan. The offline phone scans from its Sign tab, or takes the pasted text.'),
        fphone(lab(R, 2, 'Transmitter wallet: progress page'), progress(R, 2, 'tx', DRAFT['P-77-unsigned'], window=CUR['R2-p2']), **TX),
        fphone(lab(R, 2, 'Transmitter wallet: step page'), stephead(R, 2, 'both', 'tx') + handoff('Unsigned transaction', NET, [P33], 14, animated=True) + back(), **TX),
        fphone(lab(R, 2, 'Transmitter wallet: step page, Text view'), stephead(R, 2, 'both', 'tx') + handoff('Unsigned transaction', NET, [P33], 14, view='text', raw='unsigned') + back(), **TX),
        phone(lab(R, 2, 'Offline wallet: Sign tab'), SIGN_READY, active='Sign', **OFF),
        fphone(lab(R, 2, 'Offline wallet: step page (paste)'), stephead(R, 2, 'both', 'off') + scan('the unsigned transaction', DRAFT['P-73-off-unsigned'], pasted='unsigned') + back(), **OFF)),
    row(cap(R, 3, 'The offline phone read the transaction, so steps 1 and 2 are Done there and Now is step 3. The signing review gives the time limit in ledgers ("Time limit: 150 ledgers"). On the Transmitter, "Back to the steps" from the unsigned code turned step 2 Done, and only step 2: Now is step 3, the offline wallet\'s step, so P-69 "Use the Offline wallet now." leads the page. The filled key is its own next action, "Scan the signed transaction", and "Show the unsigned transaction" stays as an outline key.'),
        fphone(lab(R, 3, 'Offline wallet: progress page'), progress(R, 3, 'off', 'Sign the transaction'), **OFF),
        fphone(lab(R, 3, 'Offline wallet: step page (signing review)'), review_page(R, 3, P13_TX_T.format(n=WINDOW[R])), **OFF),
        fphone(lab(R, 3, 'Transmitter wallet: progress page'), progress(R, 3, 'tx', P57_SCAN_SIGNED, again=DRAFT['P-77-unsigned'], window=CUR['R2-p3']), **TX)),
    row(cap(R, 3, 'The same payment with a destination tag, as a deposit to an exchange needs: the tag sits under Destination at the same size.'),
        fphone(lab(R, 3, 'Offline wallet: step page (signing review, with a tag)'), review_page(R, 3, P13_TX_T.format(n=WINDOW[R]), tag=TAG_EXAMPLE), **OFF)),
    row(cap(R, 2, 'The Text view of that tagged transaction has the same <code>DestinationTag</code>.'),
        fphone(lab(R, 2, 'Transmitter wallet: step page, Text view (with a tag)'), stephead(R, 2, 'both', 'tx') + handoff('Unsigned transaction', NET, [P33], 14, view='text', raw='unsigned-tag') + back(), **TX)),
    row(cap(R, 4, 'The offline phone signed, so step 3 is Done there and Now is step 4; its filled key shows the signed transaction. The Transmitter\'s list still has Now on step 3 (it did not see the signature); its filled key "Scan the signed transaction" opens this step\'s scan page.'),
        fphone(lab(R, 4, 'Offline wallet: progress page'), progress(R, 4, 'off', DRAFT['P-77-signed']), **OFF),
        fphone(lab(R, 4, 'Offline wallet: step page'), stephead(R, 4, 'both', 'off') + handoff('Signed transaction', NET, [P12_1, P12_2[R]], 15, route=R) + back(), **OFF),
        fphone(lab(R, 4, 'Transmitter wallet: step page (scan)'), stephead(R, 4, 'both', 'tx') + scan('the signed transaction', DRAFT['P-73-tx-signed']) + back(), **TX)),
    row(cap(R, 5, 'The Transmitter read the signed transaction, so steps 1 to 4 are Done there at once (the read also proves the signature) and Now is step 5, which both phones take. The Transmitter\'s part is "Send the transaction": the Transmit page shows the checks with the time limit, every field, then Send alone.'),
        fphone(lab(R, 5, 'Transmitter wallet: progress page'), progress(R, 5, 'tx', 'Send the transaction', window=CUR['R2-p5']), **TX),
        fphone(lab(R, 5, 'Transmitter wallet: step page (Transmit)'), transmit_page(R, 5, current=CUR['R2-t5']), **TX)),
    row(cap(R, 5, 'The Transmitter sent; its outcome replaces its list. Now stays on step 5 for the offline phone\'s part. There, "Back to the steps" from the signed code turned step 4 Done and moved Now to step 5: "Record the result." is the filled key. Both result keys end the round the same way: the Sign tab is ready again and the signing stays in "Signed by this wallet". Nothing to retry here: a new try is a new unsigned transaction.'),
        fphone(lab(R, 5, 'Transmitter wallet: outcome'), outcome_page('validated'), **TX),
        fphone(lab(R, 5, 'Offline wallet: progress page'), progress(R, 5, 'off', DRAFT['P-83'], again=DRAFT['P-77-signed']), **OFF),
        fphone(lab(R, 5, 'Offline wallet: step page'), result_page(R), **OFF),
        phone(ENDED + 'Offline wallet: Sign tab, ready', SIGN_READY, tabs='offline', active='Sign', **OFF_NOTABS),
        phone(ENDED + 'Offline wallet: Signed', signed_list(R), tabs='offline', active='Signed', **OFF_NOTABS)),
    row(cap(R, 2, 'A transaction for another network is refused; the scanner stays on.'),
        scan_refused(R, 2, 'off', 'the unsigned transaction', DRAFT['P-73-off-unsigned'], refusal(P16, P17_NETWORK.format(a='Testnet', b='Mainnet')), 'Offline wallet: step page, refused', OFF)),
    row(cap(R, 4, 'The unsigned text pasted here is refused (P-36); the field is cleared.'),
        scan_refused(R, 4, 'tx', 'the signed transaction', DRAFT['P-73-tx-signed'], refusal(P36_UNSIGNED), 'Transmitter wallet: step page, unsigned pasted', TX, pasted='unsigned')),
    row(cap(R, 5, 'Near the time limit (30 ledgers or fewer) the lamp turns caution. The words, the number and Send stay the same.'),
        fphone(lab(R, 5, 'Transmitter wallet: Transmit, near the time limit'), transmit_page(R, 5, current=CUR['R2-near']), **TX)),
    row(cap(R, 5, 'Expired and Unknown: no Send, no resend key; the offline phone\'s part of step 5 ends its side.'),
        fphone(lab(R, 5, 'Transmitter wallet: outcome, expired'), outcome_page('expired'), **TX),
        fphone(lab(R, 5, 'Transmitter wallet: outcome, unknown'), outcome_page('unknown'), **TX)),
    row(cap_ended('A lock on the offline phone keeps nothing: after the unlock the Sign scanner is ready, and the unsigned code can be scanned again.'),
        phone(ENDED + 'Offline wallet: after a lock and unlock', SIGN_READY, tabs='offline', active='Sign', **OFF_NOTABS)),
]

def code_row(caption, route, n, dev_show, dev_scan, title, scan_title, scan_line, raw, lines, seed, who_show, who_scan, kind_show):
    S = OFF if dev_show == 'off' else TX
    R = OFF if dev_scan == 'off' else TX
    sp = lambda body, label: fphone(lab(route, n, f'{who_show}: {label}'), stephead(route, n, 'both', dev_show) + body + back(), **S)
    return row(caption,
        sp(handoff(title, NET, lines, seed, route=route), 'step page, QR code (one frame)'),
        sp(handoff(title, NET, lines, seed, view='text', raw=raw, route=route), 'step page, Text'),
        sp(handoff(title, NET, lines, seed, animated=True, route=route), 'step page, animated QR code'),
        filmstrip(seed),
        fphone(lab(route, n, f'{who_scan}: step page, camera on'), stephead(route, n, 'both', dev_scan) + scan_live(scan_title, scan_line, 50) + back(), **R),
        fphone(lab(route, n, f'{who_scan}: step page, code read (then the progress page opens)'), stephead(route, n, 'both', dev_scan) + scan_live(scan_title, scan_line, 100) + back(), **R))

def code_row_compact(caption, route, n, dev_show, dev_scan, title, scan_title, scan_line, raw, lines, seed, who_show, who_scan):
    """A smaller code (critique 2 polish): the same four views as the full set (one QR code,
    Text, animated with Pause / Next frame and P-64, the receiver at 50 percent), as bare plates
    without the phone frame, step header or 'Back to the steps', which the full set shows once.
    The filmstrip and the 'read' frame are not repeated."""
    mini = lambda who, body: f'<div class="dev mini"><span class="who">{esc(who)}</span>{body}</div>'
    return row(caption,
        mini(lab(route, n, f'{who_show}: QR code'), handoff(title, NET, lines, seed, route=route)),
        mini(lab(route, n, f'{who_show}: Text'), handoff(title, NET, lines, seed, view='text', raw=raw, route=route)),
        mini(lab(route, n, f'{who_show}: animated'), handoff(title, NET, lines, seed, animated=True, route=route)),
        mini(lab(route, n, f'{who_scan}: camera on'), scan_live(scan_title, scan_line, 50)))

def codes_heading(text):
    return f'<h2 class="page" style="margin:8px 0 12px">{text}</h2>'

def write(fname, title, lead, rows):
    intro = (lead + ' Each phone\'s list moves only on a real action on that phone (a read with passing checks, a signature, a send, a result key, or coming back from showing a code, which finishes that hand-off step only), so no step ever shows Done before it happened; a list may lag behind the other phone\'s, never run ahead. When Now is the other phone\'s own step, "Use the … now." leads the page and the filled key is this phone\'s next action. Every row and frame label starts with the step the frame shows. Each step names who acts: one wallet (make, sign), or Both (every hand-off, where one wallet shows the code and the other scans it, and the last step, where the Transmitter sends and the offline wallet records the result). On a Both step each phone\'s header and filled key name its own part.' + ' Every string in the guide, the step pages, the switch and Copy is a <b>DRAFT (P-66 to P-86)</b> and is not approved. '
             'Approved strings are copied unchanged. Text and every paste field use raw JSON, never the QR encoding. '
             'The spine (../EXPERIENCE.md, "Round guide") wins on conflict. See also key-round-guide.html (the other start and the draft list).')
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
    code_row(cap('R1', 5, 'The signed transaction, every view. It is the largest code, so the animated QR code is the common case: one QR code, Text, animated with Pause and Next frame (P-64), the frames it loops through, then the Transmitter with the camera on and the read.'),
             'R1', 5, 'off', 'tx', 'Signed transaction', 'the signed transaction', DRAFT['P-73-tx-signed'], 'signed-R1', [P12_1, P12_2['R1']], 23, 'Offline wallet', 'Transmitter wallet', 'Offline'),
    code_row_compact(cap('R1', 2, 'The request, the same four views as plates: shown by the offline wallet, read by the Transmitter.'),
             'R1', 2, 'off', 'tx', 'Data to sign needed', 'a code', DRAFT['P-73-tx-idle'], 'request', [P9], 21, 'Offline wallet', 'Transmitter wallet'),
    code_row_compact(cap('R1', 3, 'The data to sign: shown by the Transmitter, read by the offline wallet.'),
             'R1', 3, 'tx', 'off', 'Data to sign', 'the data to sign', P11, 'data', [P57_DATA], 22, 'Transmitter wallet', 'Offline wallet'),
]
rows_tx += [codes_heading('The codes in every view'),
    code_row(cap('R2', 4, 'The signed transaction, every view, as on the offline-starts page.'),
             'R2', 4, 'off', 'tx', 'Signed transaction', 'the signed transaction', DRAFT['P-73-tx-signed'], 'signed-R2', [P12_1, P12_2['R2']], 25, 'Offline wallet', 'Transmitter wallet', 'Offline'),
    code_row_compact(cap('R2', 2, 'The unsigned transaction, the same four views as plates: shown by the Transmitter, read by the offline wallet.'),
             'R2', 2, 'tx', 'off', 'Unsigned transaction', 'the unsigned transaction', DRAFT['P-73-off-unsigned'], 'unsigned', [P33], 24, 'Transmitter wallet', 'Offline wallet'),
]
N1, N2 = len(DRAFT['R1']), len(DRAFT['R2'])
write('key-round-offline-starts.html', DRAFT['P-79-off'] + f' (Offline-builds, {N1} steps)',
      'The offline wallet makes the transaction and asks the Transmitter only for what it cannot know (Sequence, Fee, ledger index). It signs; the Transmitter sends; the offline wallet records the result.', rows_off)
write('key-round-transmitter-starts.html', DRAFT['P-79-tx'] + f' (Transmitter-builds, {N2} steps)',
      'The synced Transmitter makes the whole unsigned transaction with live reads. The offline wallet checks every field and signs; the Transmitter sends; the offline wallet records the result.', rows_tx)

index_rows = [
    row('<b>Two flows, by who starts.</b> Each has its own page, with every step on both phones.',
        f'<div class="dev">{plate("Pages", f"<p><a href=\"key-round-offline-starts.html\">{esc(DRAFT[chr(80)+chr(45)+chr(55)+chr(57)+chr(45)+chr(111)+chr(102)+chr(102)])}</a> ({N1} steps)</p><p><a href=\"key-round-transmitter-starts.html\">{esc(DRAFT[chr(80)+chr(45)+chr(55)+chr(57)+chr(45)+chr(116)+chr(120)])}</a> ({N2} steps)</p>")}</div>',
        f'<div class="dev">{drafts_table()}</div>'),
]
write('key-round-guide.html', 'Round guide: index and draft strings',
      'Owner feedback 2026-11-15: round pages are task screens with no tab bar (focus mode); the "Scan n of 3" caption is replaced by a step guide that names the device for every step; the round has a progress page and one page per step; every hand-off plate has a QR / Text switch and Copy; the flows are split by who starts.', index_rows)
