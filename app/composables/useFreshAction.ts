/**
 * Some actions (TOTP, passkeys, Discord linking, admin edits) need a *recent* login and are
 * rejected with 428 A2014 otherwise. `run(action)` catches that, asks the user to confirm
 * their identity in the global re-auth dialog, and retries the action once.
 */

let settlePending: ((confirmed: boolean) => void) | null = null;

export function useReauthPrompt() {
  const open = useState("reauth-open", () => false);

  function request(): Promise<boolean> {
    settlePending?.(false);
    open.value = true;
    return new Promise<boolean>((resolve) => {
      settlePending = resolve;
    });
  }

  function settle(confirmed: boolean) {
    open.value = false;
    const resolve = settlePending;
    settlePending = null;
    resolve?.(confirmed);
  }

  return { open, request, settle };
}

export function useFreshAction() {
  const prompt = useReauthPrompt();

  /** Resolves `undefined` when the user cancels the re-authentication. */
  async function run<T>(action: () => Promise<T>): Promise<T | undefined> {
    try {
      return await action();
    } catch (error) {
      if (!isApiError(error, ApiErrorCode.RecentAuthRequired)) throw error;
      if (!(await prompt.request())) return undefined;
      return await action();
    }
  }

  return { run };
}
