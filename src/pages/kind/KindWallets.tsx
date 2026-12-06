import { useEffect, useState, type ReactNode } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { WalletTab } from '@/pages/tabs/WalletTab'
import { WalletScreens } from '@/pages/WalletScreens'
import { useRoute } from '@/hooks/useRoute'
import { isTaskRoute } from '@/lib/route'
import { clearConfigureFocusReturn } from '@/lib/configure-launch'
import { peekKindChanged } from '@/lib/kind-change-result'
import type { KeyWalletMeta, TransmitterMeta, WalletMeta } from '@/lib/crypto/keystore'
import { HistoryTab } from '@/pages/tabs/HistoryTab'
import { useAccountLiveUpdates } from '@/hooks/useAccountLiveUpdates'
import { TransmitScreen } from './TransmitScreen'
import { TransmitterAccount } from './TransmitterAccount'
import { OFFLINE_SCREENS, TRANSMITTER_SCREENS } from '@/lib/wallet-kind-words'
import { OfflineReceive } from './OfflineReceive'
import { OfflineNewTransaction } from './OfflineNewTransaction'
import { OfflineSigned } from './OfflineSigned'
import { OfflineSign } from './OfflineSign'
import { TransmitterNewTransaction } from './TransmitterNewTransaction'
import { useRoundFocus } from '@/store/round-focus'

const SETTINGS = { value: 'wallet', label: 'Local settings' } as const

/**
 * The shell both non-Online kinds share: their own selector, Local settings last,
 * and the routed task screens in place of the tabs. It mounts no ledger hook
 * itself (OS-FR-1, CAP-1). An Offline Wallet's screens never ask the pool for a
 * client; a Transmitter's Transmit asks for one only to answer a request or to
 * send (story 6), and its Synced screens read through their own hooks — one
 * narrow, scoped exception (story 19, CAP-23): the validity-window strip's own
 * polling hook, mounted only while the strip itself is on screen (a round in
 * progress past the points round-guide.md names, or the Transmit page), never
 * app-wide or Transmit-screen-wide.
 *
 * Focus mode (round-guide.md "Focus mode", story 17): while a round view is
 * mounted and active (`useRoundFocus()`), the function selector (`TabsList`) is
 * hidden — `AppHeader`'s "Back to Wallet" is the only way out — but `Tabs`/
 * `TabsContent` stay mounted underneath, so the round's own tab selection
 * survives a focus-mode entry/exit. "Back to Wallet" always lands on Local
 * settings (`SETTINGS.value`), never the round's own tab, so each round-hosting
 * panel's `render` is handed `onBack` to pass down to its screen.
 */
function KindShell({
  wallet,
  first,
  count,
  panels,
}: {
  wallet: WalletMeta
  first: string
  count: 5 | 2
  panels: ReadonlyArray<{
    value: string
    label: string
    render: (onBack: () => void) => ReactNode
  }>
}) {
  const route = useRoute()
  const focus = useRoundFocus()
  // A task screen returns to the tab that opened it: Local settings.
  // A change of kind that just made this Wallet Offline lands on Local settings, with its result (OS-FR-5).
  const [tab, setTab] = useState<string>(isTaskRoute(route) || peekKindChanged(wallet.id) !== null ? SETTINGS.value : first)
  useEffect(() => clearConfigureFocusReturn, [])
  if (isTaskRoute(route)) return <WalletScreens route={route} />
  // A screen that went away (a Transmitter's Sync removed) falls back to the first one.
  const value = tab === SETTINGS.value || panels.some((p) => p.value === tab) ? tab : first
  const onBack = () => setTab(SETTINGS.value)
  return (
    <Tabs value={value} onValueChange={setTab}>
      {/* `data-testid`: a routed screen (Transmit, Sign) can carry its own switch (the round
          scan plate, story 16), so a test distinguishes the wallet's own function selector. */}
      {!focus && (
        <TabsList count={count} data-testid="kind-nav">
          {panels.map((p) => (
            <TabsTrigger key={p.value} value={p.value}>
              {p.label}
            </TabsTrigger>
          ))}
          <TabsTrigger value={SETTINGS.value}>{SETTINGS.label}</TabsTrigger>
        </TabsList>
      )}
      {panels.map((p) => (
        <TabsContent key={p.value} value={p.value}>
          {p.render(onBack)}
        </TabsContent>
      ))}
      <TabsContent value={SETTINGS.value}>
        <WalletTab key={wallet.id} wallet={wallet} />
      </TabsContent>
    </Tabs>
  )
}

/**
 * An Offline Wallet, a signer (OS-FR-1): New transaction, Sign, Receive, Signed and
 * Local settings, with no balance or history. It never reads from or sends to the
 * ledger. New transaction (the Offline-builds round, stories 6 to 8), Sign (the
 * Transmitter-builds route, story 9), Receive and Signed (the signed list, story 7).
 */
export function OfflineWallet({ wallet }: { wallet: KeyWalletMeta }) {
  const s = OFFLINE_SCREENS
  return (
    <KindShell
      wallet={wallet}
      first="new-transaction"
      count={5}
      panels={[
        {
          value: 'new-transaction',
          label: s.newTransaction.label,
          render: (onBack) => <OfflineNewTransaction wallet={wallet} onBack={onBack} />,
        },
        {
          value: 'sign',
          label: s.signFromTransmitter.label,
          render: (onBack) => <OfflineSign wallet={wallet} onBack={onBack} />,
        },
        {
          value: 'receive',
          label: s.receive.label,
          render: () => <OfflineReceive wallet={wallet} />,
        },
        {
          value: 'signed',
          label: s.signed.label,
          render: () => <OfflineSigned wallet={wallet} />,
        },
      ]}
    />
  )
}

/**
 * A Transmitter Wallet, a carrier (OS-FR-1, OS-FR-3, OS-FR-4). Unsynced: Transmit
 * and Local settings. Synced: Transmit, Account, History, New transaction and Local
 * settings; the screens change on the next render after a Sync change. Account and
 * History are read-only views of the Synced address. New transaction Builds an
 * Unsigned Transaction for the offline wallet (story 9). Nothing here signs.
 */
export function TransmitterWallet({ wallet }: { wallet: TransmitterMeta }) {
  const s = TRANSMITTER_SCREENS
  const address = wallet.address
  const transmit = {
    value: 'transmit',
    label: s.transmit.label,
    render: (onBack: () => void) => <TransmitScreen wallet={wallet} onBack={onBack} />,
  }
  return (
    <>
      {/* Live account updates only for a Synced address; an unsynced one mounts nothing that reads. */}
      {address && <LiveUpdates wallet={wallet} address={address} />}
      <KindShell
        wallet={wallet}
        first="transmit"
        count={address ? 5 : 2}
        panels={
          address
            ? [
                transmit,
                {
                  value: 'account',
                  label: s.account.label,
                  render: () => <TransmitterAccount wallet={wallet} address={address} />,
                },
                {
                  value: 'history',
                  label: s.history.label,
                  render: () => (
                    <>
                      <h1 className="sr-only">{s.history.title}</h1>
                      <HistoryTab />
                    </>
                  ),
                },
                {
                  value: 'new-transaction',
                  label: s.newTransaction.label,
                  render: (onBack) => <TransmitterNewTransaction wallet={wallet} address={address} onBack={onBack} />,
                },
              ]
            : [transmit]
        }
      />
    </>
  )
}

function LiveUpdates({ wallet, address }: { wallet: TransmitterMeta; address: string }) {
  useAccountLiveUpdates(wallet.network, address, wallet.node)
  return null
}
