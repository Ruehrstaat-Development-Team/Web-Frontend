/** Highest rank first; the API returns rank groups in random order. */
export const SQUADRON_RANK_ORDER: SquadronRank[] = ["ruehrer", "vize-ruehrer", "loeffler", "bruehwuerfel", "brei", "none"];

export function compareSquadronRank(a: SquadronRank, b: SquadronRank): number {
  const index = (rank: SquadronRank) => {
    const i = SQUADRON_RANK_ORDER.indexOf(rank);
    return i === -1 ? SQUADRON_RANK_ORDER.length : i;
  };
  return index(a) - index(b);
}
