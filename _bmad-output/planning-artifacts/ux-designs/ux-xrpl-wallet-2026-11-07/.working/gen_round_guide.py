"""Round guide mock (owner feedback 2026-11-15): the step strip with the device on
every step, the QR / Text switch and the Copy key on every hand-off plate.

Reuses the primitives and CSS of gen_mocks.py (only its definitions run, never its
page writes). Every draft string is in DRAFT below, so the mock and the spine's
P-66..P-72 rows read from one place. Approved strings are copied, never reworded.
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
P12_2 = 'This transaction is valid until ledger 91204377. That is approximately 10 minutes after 14:02.'
P24 = 'WARNING: This signed transaction is valid until ledger 91204377. Until then, a person who has it can send it.'
P33 = 'Scan this code with the offline wallet. Then scan the signed code from the offline wallet.'
P57_DATA = 'Scan this code with the offline wallet.'
P3 = 'Sign a transaction from your Transmitter wallet'

# ---------- drafts (NOT approved; ASD-STE100) ----------
DRAFT = {
    'P-66': 'Steps',
    'P-67-done': 'Done',
    'P-67-now': 'Now',
    'P-68-off': 'Offline wallet',
    'P-68-tx': 'Transmitter wallet',
    'R1': ['Make the transaction.', 'Scan the request.', 'Scan the data to sign.', 'Sign the transaction.',
           'Scan the signed transaction.', 'Send the transaction.'],
    'R1-dev': ['off', 'tx', 'off', 'off', 'tx', 'tx'],
    'R2': ['Make the transaction.', 'Scan the unsigned transaction.', 'Sign the transaction.',
           'Scan the signed transaction.', 'Send the transaction.'],
    'R2-dev': ['tx', 'off', 'off', 'tx', 'tx'],
    'P-69': 'Use the {device} now.',
    'P-70-qr': 'QR code',
    'P-70-text': 'Text',
    'P-71-key': 'Copy the text',
    'P-71-done': 'The app copied the text.',
    'P-72': 'This text has the same data as the code. If you cannot scan the code, paste this text in the other wallet.',
    'P-74-tx': 'This transaction does not name a network. The app sends it on {net}.',
    'P-74-off': 'This transaction does not name a network. The app signs it for {net}.',
    'P-73-tx-idle': 'Scan a code from the offline wallet.',
    'P-73-tx-signed': 'Scan the signed transaction from the offline wallet.',
    'P-73-off-unsigned': 'Scan the unsigned transaction from the Transmitter wallet.',
}

EXTRA_CSS = """
.guide{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.guide li{display:grid;grid-template-columns:1.25rem 1fr auto;gap:4px 8px;align-items:baseline;padding:5px 8px;border-radius:2px;color:var(--ink)}
.guide li .n{font-family:"Azeret Mono",ui-monospace,monospace;font-size:.75rem;color:var(--muted)}
.guide li .dv{font-weight:600;font-size:.625rem;letter-spacing:.12em;text-transform:uppercase;border:1px solid var(--edge);border-radius:1px;padding:0 5px;line-height:1.4;white-space:nowrap}
.guide li .lb{min-width:0;overflow-wrap:anywhere}
.guide li .mk{font-weight:600;font-size:.625rem;letter-spacing:.14em;text-transform:uppercase}
.guide li.done{color:var(--muted)}
.guide li.done .lb{text-decoration:none}
.guide li.now{background:var(--recess);box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14);font-weight:600}
.guide li.now .mk{background:var(--key);color:var(--key-legend);padding:1px 6px;border-radius:1px}
.guide li .dv{grid-column:2;justify-self:start}.guide li .lb{grid-column:2}.guide li .mk{grid-row:1;grid-column:3}
.handover{font-weight:600;font-size:1rem;line-height:1.25;margin:0}
.seg{display:inline-grid;grid-template-columns:1fr 1fr;border:1px solid var(--edge);border-radius:2px;overflow:hidden;align-self:flex-start}
.seg span{font-weight:600;font-size:.6875rem;letter-spacing:.12em;text-transform:uppercase;padding:5px 14px;text-align:center;color:var(--ink);background:var(--plate)}
.seg span.on{background:var(--key);color:var(--key-legend)}
.raw{font-family:"Azeret Mono",ui-monospace,monospace;font-size:.75rem;line-height:1.45;background:var(--recess);border-radius:2px;padding:8px 10px;box-shadow:inset 0 1px 2px 0 rgb(0 0 0/.14);overflow-wrap:anywhere;margin:0;white-space:pre-wrap;max-height:11rem;overflow:auto}
.copied{font-size:.75rem;color:var(--t-live);margin:0}
.note{font-size:.75rem;color:var(--muted);margin:0;border-left:2px solid var(--scribe);padding-left:8px}
"""

def guide(route, now):
    """route 'R1' or 'R2'; now = 1-based current step; steps before it are done."""
    labels, devs = DRAFT[route], DRAFT[route + '-dev']
    total = len(labels)
    lis = ''
    for i, (lb, dv) in enumerate(zip(labels, devs), 1):
        st = 'done' if i < now else 'now' if i == now else ''
        mk = DRAFT['P-67-done'] if st == 'done' else DRAFT['P-67-now'] if st == 'now' else ''
        cur = ' aria-current="step"' if st == 'now' else ''
        lis += (f'<li class="{st}"{cur}><span class="n" aria-label="Step {i} of {total}.">{i}</span>'
                f'<span class="dv">{esc(DRAFT["P-68-" + dv])}</span><span class="lb">{esc(lb)}</span>'
                f'<span class="mk">{esc(mk)}</span></li>')
    return plate(DRAFT['P-66'], f'<ol class="guide">{lis}</ol>', h='h2')

def handover(dev):
    name = DRAFT['P-68-' + dev]
    return f'<p class="handover" tabindex="-1">{esc(DRAFT["P-69"].format(device=name))}</p>'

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
  "ledgerIndex": 91204227,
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
  "LastLedgerSequence": 91204245,
  "SigningPubKey": "",
  "xrplBench": {
    "network": "mainnet",
    "ledgerIndex": 91204227
  }
}""",
 'signed': """{
  "TransactionType": "Payment",
  "Account": "rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe",
  "Destination": "rVffW5eKRkmfGde2MSmMYHjkvsdpQFHmC",
  "Amount": "25000000",
  "Fee": "12",
  "Sequence": 4127,
  "LastLedgerSequence": 91204377,
  "SigningPubKey": "ED5F5AC8B98974A3CA843326D9B88CEBD0560177B973EE0B149F782CFAA06DC66A",
  "TxnSignature": "8D3F…0C07",
  "xrplBench": {
    "network": "mainnet"
  }
}""",
}

def handoff(title, net, lines, seed, view='qr', copied=False, signed=False, animated=False, extra='', raw='request'):
    seg = (f'<div class="seg" role="tablist" aria-label="{esc(title)}">'
           f'<span role="tab" class="{"on" if view == "qr" else ""}" aria-selected="{str(view == "qr").lower()}">{esc(DRAFT["P-70-qr"])}</span>'
           f'<span role="tab" class="{"on" if view == "text" else ""}" aria-selected="{str(view == "text").lower()}">{esc(DRAFT["P-70-text"])}</span></div>')
    if view == 'qr':
        face = qr(seed, f'QR code: {title.lower()} for {net}')
        if animated:
            face += keys(k('Pause', 'out sm'), k('Next frame', 'out sm'))
    else:
        face = f'<pre class="raw" aria-label="Text of the code">{esc(RAW[raw])}</pre><p class="cap2">{esc(DRAFT["P-72"])}</p>'
    cp = keys(k(DRAFT['P-71-key'], 'out sm'))
    if copied:
        cp += f'<p class="copied" role="status">{esc(DRAFT["P-71-done"])}</p>'
        if signed:
            cp += alert('caution', 'Warning', esc(P24))
    ls = ''.join(f'<p class="cap2" style="color:var(--ink)">{esc(x)}</p>' for x in lines)
    return plate('', f'<h2 class="title">{esc(title)}</h2>{stamps_net(net)}{seg}{face}{cp}{ls}{extra}')

def scan(title, line, pasted=None):
    val = esc(RAW[pasted]) if pasted else ''
    inner = (f'<span class="k out sm">Scan {esc(title)} with the camera</span>'
             f'<div class="field"><span class="legend">Or paste the text of {esc(title)}</span><div class="in" style="font-family:Azeret Mono,monospace;font-size:.7rem;overflow-wrap:anywhere;white-space:pre-wrap">{val}</div></div>'
             + (keys(k('Use the pasted text', 'sm')) if pasted else ''))
    return plate('', f'<h2 class="title">Scan {esc(title)}</h2><p class="cap2" style="color:var(--ink)">{esc(line)}</p><div class="scan">{inner}</div>')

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
rows = [
    row('<b>Route 1, step 2.</b> The offline phone shows the request. The guide says which device to use now. The QR / Text switch and Copy are on the plate. The scan plate for the answer is under it. The Transmitter has no guide yet: it does not know the round until it scans.',
        phone('Offline wallet (old phone)', guide('R1', 2) + handover('tx')
              + handoff('Data to sign needed', NET, [P9], 11, extra=keys(k(P10_KEY, 'out sm')))
              + scan('the data to sign', P11), tabs='offline', active='New transaction', wallet='Savings', kind='Offline'),
        phone('Transmitter wallet (daily phone)', scan('a code', DRAFT['P-73-tx-idle']), tabs='tx', active='Transmit', wallet='Carrier', kind='Transmitter')),
    row('<b>Route 1, step 3.</b> The Transmitter checked the request and shows the data to sign. Here the Text view is open: the same payload as text, and Copy. On the offline phone, the text is pasted in place of a scan.',
        phone('Transmitter wallet (daily phone)', guide('R1', 3) + handover('off')
              + handoff('Data to sign', NET, [P57_DATA], 12, view='text', raw='data'), tabs='tx', active='Transmit', wallet='Carrier', kind='Transmitter'),
        phone('Offline wallet (old phone)', guide('R1', 3) + scan('the data to sign', P11, pasted='data'), tabs='offline', active='New transaction', wallet='Savings', kind='Offline')),
    row('<b>Route 1, step 5.</b> Signed. Copy was pressed on the signed transaction: the app says it copied the text and shows the approved warning P-24, which stays on screen.',
        phone('Offline wallet (old phone)', guide('R1', 5) + handover('tx')
              + handoff('Signed transaction', NET, [P12_1, P12_2], 13, view='text', copied=True, signed=True, raw='signed'), tabs='offline', active='New transaction', wallet='Savings', kind='Offline'),
        phone('Transmitter wallet (daily phone)', guide('R1', 5) + scan('the signed transaction', DRAFT['P-73-tx-signed']), tabs='tx', active='Transmit', wallet='Carrier', kind='Transmitter')),
    row('<b>Route 2, step 2.</b> The Transmitter made the unsigned transaction. It is large, so the code is animated; Pause and Next frame stay. The offline phone shows no guide until it scans, because it cannot know the route before.',
        phone('Transmitter wallet (daily phone)', guide('R2', 2) + handover('off')
              + handoff('Unsigned transaction', NET, [P33], 14, animated=True), tabs='tx', active='New transaction', wallet='Carrier', kind='Transmitter'),
        phone('Offline wallet (old phone)', plate('', f'<h2 class="title">{esc(P3)}</h2>') + scan('the unsigned transaction', DRAFT['P-73-off-unsigned']), tabs='offline', active='Sign', wallet='Savings', kind='Offline')),
    row('<b>Pasted raw transaction on Transmit.</b> A signed hex tx_blob from another tool was pasted, not scanned. Hex names no network, so the Transmitter says it uses its own (P-74) above the field list, then Send as today. The Text view of the Unsigned plate shows the transaction JSON with the extra <code>xrplBench</code> field at the same level.',
        phone('Transmitter wallet (daily phone)', guide('R1', 6)
              + plate('', f'<h2 class="title">Signed transaction</h2>{stamps_net(NET)}'
                      + alert('caution', 'Caution', esc(DRAFT['P-74-tx'].format(net=NET)))
                      + fl([('TransactionType', 'Payment'), ('Account', 'rPT1…AYe'), ('Destination', 'rVff…HmC'), ('Amount', '25 XRP'), ('Fee', '0.000012 XRP'), ('Sequence', '4127'), ('LastLedgerSequence', '91204377')])
                      + keys(k('Send', 'commit'))), tabs='tx', active='Transmit', wallet='Carrier', kind='Transmitter'),
        phone('Transmitter wallet, Route 2 (daily phone)', guide('R2', 2) + handover('off')
              + handoff('Unsigned transaction', NET, [P33], 14, view='text', raw='unsigned'), tabs='tx', active='New transaction', wallet='Carrier', kind='Transmitter'),
        f'<div class="dev">{drafts_table()}</div>'),
]

intro = ('Owner feedback 2026-11-15 (PR #66 testing): the "Scan n of 3" caption is replaced by a step guide that names the device '
         'for every step, and every hand-off plate gets a QR / Text switch and a Copy key. Text and every paste field use raw JSON, never the QR encoding. <b>Every string in the guide, the switch '
         'and Copy is a DRAFT (P-66 to P-74) and is not approved.</b> Approved strings are copied unchanged. The spine '
         '(../EXPERIENCE.md, "Round guide") wins on conflict.')
doc = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
       f'<title>Round guide</title><style>{ns["CSS"]}{EXTRA_CSS}</style></head><body><h1 class="page">Round guide and raw text (drafts)</h1>'
       f'<p class="intro">{intro}</p>{"".join(rows)}</body></html>')
(OUT / 'key-round-guide.html').write_text(doc)
print('wrote', OUT / 'key-round-guide.html')
