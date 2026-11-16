export type AnalyticsPreference = "yes" | "no" | null;
export const ANALYTICS_PREFERENCE_KEY = "liars_analytics_consent";

/**
 * localStorage is optional (private browsing, blocked third-party storage, etc).
 * Do not throw while showing the public landing or tracking a conversion.
 */
export function readAnalyticsPreference(storage?: Pick<Storage, "getItem"> | null): AnalyticsPreference {
  if (!storage) return null;
  try {
    const value = storage.getItem(ANALYTICS_PREFERENCE_KEY);
    return value === "yes" || value === "no" ? value : null;
  } catch {
    return null;
  }
}

export function saveAnalyticsPreference(
  storage: Pick<Storage, "setItem"> | null | undefined,
  choice: Exclude<AnalyticsPreference, null>
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(ANALYTICS_PREFERENCE_KEY, choice);
    return true;
  } catch {
    return false;
  }
}
