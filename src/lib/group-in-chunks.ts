/**
 * Splits a string into fixed-size chunks, the way a key fingerprint is grouped for
 * character-by-character comparison (`AddressDisplay.tsx`'s own serial-plate address,
 * groups of four; story 18's offline last-step summary reuses it for the transaction
 * hash in groups of eight and the Destination in groups of four). The last group is a
 * shorter remainder, never padded.
 */
export function groupsOf(value: string, size = 4): string[] {
  const out: string[] = []
  for (let i = 0; i < value.length; i += size) out.push(value.slice(i, i + size))
  return out
}
