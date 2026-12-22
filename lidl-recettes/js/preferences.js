// Longueur de l'historique, du plus récent au plus ancien : douze semaines de plats, et assez de
// petits-déjeuners et de collations pour qu'ils tournent sans épuiser le choix compatible.
export const RECENT_HISTORY_LENGTHS = Object.freeze({ recent: 84, recentBreakfasts: 10, recentSnacks: 12 });

export const EMPTY_PREFERENCES = Object.freeze({
  liked: Object.freeze([]),
  disliked: Object.freeze([]),
  recent: Object.freeze([]),
  recentBreakfasts: Object.freeze([]),
  recentSnacks: Object.freeze([]),
});

function keepKnownIds(rawIds, knownRecipeIds) {
  return Array.isArray(rawIds) ? [...new Set(rawIds.filter((recipeId) => knownRecipeIds.has(recipeId)))] : [];
}

function keepKnownHistory(rawPreferences, historyKey, knownRecipeIds) {
  return keepKnownIds(rawPreferences[historyKey], knownRecipeIds).slice(0, RECENT_HISTORY_LENGTHS[historyKey]);
}

export function normalizePreferences(savedPreferences, knownRecipeIds) {
  const rawPreferences = savedPreferences !== null && typeof savedPreferences === 'object' ? savedPreferences : {};
  return {
    liked: keepKnownIds(rawPreferences.liked, knownRecipeIds),
    disliked: keepKnownIds(rawPreferences.disliked, knownRecipeIds),
    recent: keepKnownHistory(rawPreferences, 'recent', knownRecipeIds),
    recentBreakfasts: keepKnownHistory(rawPreferences, 'recentBreakfasts', knownRecipeIds),
    recentSnacks: keepKnownHistory(rawPreferences, 'recentSnacks', knownRecipeIds),
  };
}

export function toggleLiked(preferences, recipeId) {
  const isLiked = preferences.liked.includes(recipeId);
  return {
    ...preferences,
    liked: isLiked ? preferences.liked.filter((likedId) => likedId !== recipeId) : [...preferences.liked, recipeId],
    disliked: preferences.disliked.filter((dislikedId) => dislikedId !== recipeId),
  };
}

export function markDisliked(preferences, recipeId) {
  return {
    ...preferences,
    liked: preferences.liked.filter((likedId) => likedId !== recipeId),
    disliked: [...new Set([...preferences.disliked, recipeId])],
  };
}

export function clearDisliked(preferences) {
  return { ...preferences, disliked: [] };
}

function prependToHistory(preferences, historyKey, servedRecipeIds) {
  const recipeIds = [...new Set([...(servedRecipeIds ?? []).filter(Boolean), ...(preferences[historyKey] ?? [])])];
  return recipeIds.slice(0, RECENT_HISTORY_LENGTHS[historyKey]);
}

export function rememberWeek(preferences, plan) {
  return {
    ...preferences,
    recent: prependToHistory(preferences, 'recent', plan.mainRecipeIds),
    recentBreakfasts: prependToHistory(preferences, 'recentBreakfasts', plan.breakfastRecipeIds),
    recentSnacks: prependToHistory(preferences, 'recentSnacks', plan.snackRecipeIds),
  };
}
