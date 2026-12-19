export interface UserPreferences {
  notifications_enabled: boolean;
  security_alerts: boolean;
  appearance: "pastel" | "high-contrast";
  compact_layout: boolean;
}

export function applyUserPreferences(preferences: UserPreferences) {
  localStorage.setItem("mec_appearance", preferences.appearance);
  localStorage.setItem("mec_compact_layout", String(preferences.compact_layout));
  document.documentElement.dataset.appearance = preferences.appearance;
  document.documentElement.dataset.compact = String(preferences.compact_layout);
}
