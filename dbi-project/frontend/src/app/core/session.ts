const KEY = 'flowershop.email';

/** Remembers the guest's e-mail so "My orders" and checkout can prefill it. */
export function getSavedEmail(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveEmail(email: string): void {
  try {
    localStorage.setItem(KEY, email);
  } catch {
    /* storage can be blocked: ignore */
  }
}
