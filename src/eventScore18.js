// Share the exact K/D truncation rule between the live preview and the store ledger.
export const score18 = (e, m) =>
  e.rule === 'penta'
    ? Number(m.penta)
    : e.rule === 'kills'
      ? m.kills
      : Math.trunc((m.kills * 100) / Math.max(1, m.deaths)) / 100
