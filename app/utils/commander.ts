/** How commander names compare, as the API does it: Elite ignores case, and "CMDR" in front is the game's title. */
export function commanderKey(name: string): string {
  return name
    .trim()
    .replace(/^cmdr\s+/i, "")
    .toLowerCase();
}

/** Whether the journal's commander is one of the account's: the main one or one of the others. */
export function isOwnCommander(name: string, account: { cmdrName: string; altCmdrNames?: readonly string[] | null }): boolean {
  const key = commanderKey(name);
  return !!key && [account.cmdrName, ...(account.altCmdrNames ?? [])].some((own) => commanderKey(own) === key);
}
