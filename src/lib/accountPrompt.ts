/** Ask for an account before opening `path` (from anywhere in the app). */
export const ACCOUNT_EVENT = 'studypath:account-needed';

export function askForAccount(path?: string) {
  window.dispatchEvent(new CustomEvent(ACCOUNT_EVENT, { detail: path }));
}
