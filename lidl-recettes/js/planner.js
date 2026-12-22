import {
  getBreakfastSlotCount,
  getMainSlotCount,
  getMainSlotsPerDay,
  getServingsPerBreakfast,
  getServingsPerMainSlot,
  getServingsPerSnack,
  getSnackSlotCount,
} from './meal-structure.js';
import {
  computeMealProteinTarget,
  computeMealTargetKcal,
  fitsMealTarget,
  getPortionKcal,
  getPortionProtein,
} from './nutrition.js';
import { CATEGORIES, fitsTimeLimit, MEAL_TYPES, RECIPES, RECIPES_BY_ID } from './recipes.js';
import { EMPTY_PREFERENCES, RECENT_HISTORY_LENGTHS } from './preferences.js';
import { buildShoppingList, computePortionCost, createPurchaseTracker } from './shopping-list.js';
import { getStoreSetup, listMissingIngredients } from './store-setup.js';

export const DIETS = Object.freeze({
  OMNIVORE: 'omnivore',
  PESCETARIAN: 'pescetarien',
  VEGETARIAN: 'vegetarien',
});

export const PLAN_KINDS = Object.freeze({
  MAIN: 'main',
  BREAKFAST: 'breakfast',
  SNACK: 'snack',
});

const MEAL_TYPE_BY_KIND = Object.freeze({
  [PLAN_KINDS.MAIN]: MEAL_TYPES.MAIN,
  [PLAN_KINDS.BREAKFAST]: MEAL_TYPES.BREAKFAST,
  [PLAN_KINDS.SNACK]: MEAL_TYPES.SNACK,
});

const PLAN_KEY_BY_KIND = Object.freeze({
  [PLAN_KINDS.MAIN]: 'mainRecipeIds',
  [PLAN_KINDS.BREAKFAST]: 'breakfastRecipeIds',
  [PLAN_KINDS.SNACK]: 'snackRecipeIds',
});

// Le petit-déjeuner et la collation sont les mêmes toute la semaine.
const WEEKLY_KINDS = Object.freeze([PLAN_KINDS.BREAKFAST, PLAN_KINDS.SNACK]);

export const PRIORITIES = Object.freeze({
  PRICE: 'prix',
  BALANCED: 'equilibre',
  VARIETY: 'variete',
});

// Pondérations mesurées sur 12 semaines d'affilée, 40 fois (1 pers., 3 repas + collation, 20 min,
// restes reportés) : prix ≈ 42 € par semaine et 75 plats différents sur 84 ; équilibre ≈ 44 €, 78 plats ;
// variété ≈ 45 €, 81 plats. Avant la mémoire longue, « prix » ne sortait que 40 plats différents.
// Le surcoût réel au ticket pousse à finir les paquets entamés, l'aléa et l'historique apportent la variété.
// Le bonus protéines suit la priorité : quand le prix compte peu, un bonus fort pousserait
// toujours vers les mêmes viandes et poissons chers, au détriment du prix et de la variété.
const SCORING_WEIGHTS_BY_PRIORITY = Object.freeze({
  [PRIORITIES.PRICE]: { marginalCost: 2.2, randomness: 3, protein: 8 },
  [PRIORITIES.BALANCED]: { marginalCost: 1.7, randomness: 4, protein: 6 },
  [PRIORITIES.VARIETY]: { marginalCost: 1.3, randomness: 4.5, protein: 3 },
});
const REPEATED_RECIPE_PENALTY = 10;
const CATEGORY_BALANCE_WEIGHT = 2;
const CHEAPNESS_WEIGHT = 1.5;
const CALORIE_GAP_WEIGHT = 6;
// Un plat aimé doit revenir plus souvent sans écraser le prix ni les calories.
const LIKED_RECIPE_BONUS = 5;
// Au-delà de 1,5 fois la cible d'un repas, plus de protéines n'apporte rien de plus.
const PROTEIN_SCORE_CAP = 1.5;
// Un plat déjà servi est très pénalisé, puis de moins en moins à mesure qu'il recule dans
// l'historique : sans cette mémoire dégressive, les mêmes plats bon marché gagnent chaque semaine.
const RECENT_RECIPE_PENALTY = 12;
// Un plat aimé peut revenir plus tôt que les autres.
const LIKED_RECENT_PENALTY_SHARE = 0.5;
// Coup de pouce aux dernières recettes ajoutées tant qu'elles n'ont pas été servies : sinon les
// anciens plats, souvent moins chers, repoussent les nouveautés de plusieurs semaines.
const UNSERVED_NEW_RECIPE_BONUS = 3;
// Sans ce frein, le prix remplit la semaine de pâtes.
const REPEATED_STARCH_PENALTY = 2.5;

const STARCH_BASE_BY_PRODUCT_ID = Object.freeze({
  spaghetti: 'pates',
  penne: 'pates',
  coquillettes: 'pates',
  tagliatelle: 'pates',
  gnocchi: 'gnocchi',
  nouilles: 'nouilles',
  riz: 'riz',
  semoule: 'cereales',
  boulgour: 'cereales',
  quinoa: 'cereales',
  'pomme-de-terre': 'pommes-de-terre',
  'pommes-rissolees': 'pommes-de-terre',
  'patate-douce': 'pommes-de-terre',
  tortilla: 'galettes',
  'pain-pita': 'galettes',
  'pain-burger': 'pain',
  'pain-complet': 'pain',
});

const HISTORY_KEY_BY_MEAL_TYPE = Object.freeze({
  [MEAL_TYPES.MAIN]: 'recent',
  [MEAL_TYPES.BREAKFAST]: 'recentBreakfasts',
  [MEAL_TYPES.SNACK]: 'recentSnacks',
});

function getPreferences(settings) {
  return settings.preferences ?? EMPTY_PREFERENCES;
}

const SLOT_COUNT_BY_KIND = Object.freeze({
  [PLAN_KINDS.MAIN]: getMainSlotCount,
  [PLAN_KINDS.BREAKFAST]: getBreakfastSlotCount,
  [PLAN_KINDS.SNACK]: getSnackSlotCount,
});

const SERVING_COUNT_BY_KIND = Object.freeze({
  [PLAN_KINDS.MAIN]: getServingsPerMainSlot,
  [PLAN_KINDS.BREAKFAST]: getServingsPerBreakfast,
  [PLAN_KINDS.SNACK]: getServingsPerSnack,
});

function getSlotCount(kind, settings) {
  return SLOT_COUNT_BY_KIND[kind](settings);
}

function getServingCount(kind, settings) {
  return SERVING_COUNT_BY_KIND[kind](settings);
}

function listRecipeIds(plan, kind) {
  const recipeIds = plan?.[PLAN_KEY_BY_KIND[kind]];
  return Array.isArray(recipeIds) ? recipeIds : [];
}

function hasBudget(settings) {
  return settings.weeklyBudget > 0;
}

// Un produit introuvable écarte la recette des prochains tirages seulement : les plats déjà
// prévus restent (les autres ingrédients sont peut-être déjà dans le panier).
export function isRecipeAllowed(recipe, settings) {
  return listMissingIngredients(recipe, getStoreSetup(settings)).length === 0 && isRecipeCompatible(recipe, settings);
}

function isRecipeCompatible(recipe, settings) {
  if (getPreferences(settings).disliked.includes(recipe.id)) {
    return false;
  }
  if (settings.withoutPork && recipe.containsPork) {
    return false;
  }
  if (!fitsTimeLimit(recipe, settings.maxPrepMinutes)) {
    return false;
  }
  if (settings.diet === DIETS.VEGETARIAN && recipe.category !== CATEGORIES.VEGETARIAN) {
    return false;
  }
  if (settings.diet === DIETS.PESCETARIAN && recipe.category === CATEGORIES.MEAT) {
    return false;
  }
  return fitsMealTarget(recipe.id, settings);
}

function listAllowedRecipes(kind, settings) {
  return RECIPES.filter((recipe) => recipe.mealType === MEAL_TYPE_BY_KIND[kind] && isRecipeAllowed(recipe, settings));
}

// On vise la cible du repas plutôt que le plat le plus léger : manger trop peu
// fait fondre le muscle et rend le régime difficile à tenir.
function computeCalorieGapPenalty(candidate, settings) {
  const mealTargetKcal = computeMealTargetKcal(settings, candidate.mealType);
  if (mealTargetKcal === null) {
    return 0;
  }
  return (Math.abs(getPortionKcal(candidate.id, settings) - mealTargetKcal) / mealTargetKcal) * CALORIE_GAP_WEIGHT;
}

function computeProteinBonus(candidate, settings, proteinWeight) {
  const mealProteinTarget = computeMealProteinTarget(settings, candidate.mealType);
  if (!mealProteinTarget) {
    return 0;
  }
  return Math.min(PROTEIN_SCORE_CAP, getPortionProtein(candidate.id, settings) / mealProteinTarget) * proteinWeight;
}

function findHistoryIndex(candidate, preferences) {
  return (preferences[HISTORY_KEY_BY_MEAL_TYPE[candidate.mealType]] ?? []).indexOf(candidate.id);
}

function computeNoveltyBonus(candidate, preferences) {
  return candidate.isNew && findHistoryIndex(candidate, preferences) === -1 ? UNSERVED_NEW_RECIPE_BONUS : 0;
}

function computeRecentPenalty(candidate, preferences) {
  const historyIndex = findHistoryIndex(candidate, preferences);
  if (historyIndex === -1) {
    return 0;
  }
  const freshness = 1 - historyIndex / RECENT_HISTORY_LENGTHS[HISTORY_KEY_BY_MEAL_TYPE[candidate.mealType]];
  const likedShare = preferences.liked.includes(candidate.id) ? LIKED_RECENT_PENALTY_SHARE : 1;
  return RECENT_RECIPE_PENALTY * freshness * likedShare;
}

function findStarchBase(recipe) {
  const starchProductId = Object.keys(STARCH_BASE_BY_PRODUCT_ID).find((productId) => productId in recipe.ingredients);
  return STARCH_BASE_BY_PRODUCT_ID[starchProductId] ?? null;
}

function computeStarchPenalty(candidate, chosenRecipes) {
  const candidateBase = findStarchBase(candidate);
  if (candidateBase === null) {
    return 0;
  }
  return chosenRecipes.filter((recipe) => findStarchBase(recipe) === candidateBase).length * REPEATED_STARCH_PENALTY;
}

function scoreCandidate({ candidate, chosenRecipes, random, settings, preferCheap, purchaseTracker, servingCount }) {
  const marginalCost = purchaseTracker.computeMarginalCost(candidate.id, servingCount);
  const weights = SCORING_WEIGHTS_BY_PRIORITY[settings.priority] ?? SCORING_WEIGHTS_BY_PRIORITY[PRIORITIES.PRICE];
  const repetitionCount = chosenRecipes.filter((recipe) => recipe.id === candidate.id).length;
  const sameCategoryShare = chosenRecipes.length === 0
    ? 0
    : chosenRecipes.filter((recipe) => recipe.category === candidate.category).length / chosenRecipes.length;
  const cheapnessPenalty = preferCheap ? computePortionCost(candidate.id, settings) * CHEAPNESS_WEIGHT : 0;
  const preferences = getPreferences(settings);
  const preferenceScore = (preferences.liked.includes(candidate.id) ? LIKED_RECIPE_BONUS : 0)
    + computeNoveltyBonus(candidate, preferences)
    - computeRecentPenalty(candidate, preferences);

  return random() * weights.randomness
    + preferenceScore
    + computeProteinBonus(candidate, settings, weights.protein)
    - marginalCost * weights.marginalCost
    - repetitionCount * REPEATED_RECIPE_PENALTY
    - sameCategoryShare * CATEGORY_BALANCE_WEIGHT
    - computeStarchPenalty(candidate, chosenRecipes)
    - cheapnessPenalty
    - computeCalorieGapPenalty(candidate, settings);
}

function pickBestRecipe({
  allowedRecipes,
  chosenRecipes,
  excludedRecipeIds,
  random,
  settings,
  preferCheap,
  purchaseTracker,
  servingCount,
}) {
  const freshCandidates = allowedRecipes.filter((recipe) => !excludedRecipeIds.has(recipe.id));
  const candidates = freshCandidates.length > 0 ? freshCandidates : allowedRecipes;
  let bestRecipe = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const candidate of candidates) {
    const candidateScore = scoreCandidate({ candidate, chosenRecipes, random, settings, preferCheap, purchaseTracker, servingCount });
    if (candidateScore > bestScore) {
      bestScore = candidateScore;
      bestRecipe = candidate;
    }
  }
  return bestRecipe;
}

// « Changer » tire au sort parmi les meilleurs candidats au lieu de prendre toujours le premier :
// les mieux notés restent favoris (prix, calories, protéines), mais le choix tourne vraiment.
const SWAP_POOL_SIZE = 16;
const SWAP_SCORE_TEMPERATURE = 2;

function pickVariedRecipe({ allowedRecipes, chosenRecipes, random, settings, preferCheap, purchaseTracker, servingCount }) {
  const rankedCandidates = allowedRecipes
    .map((candidate) => ({
      candidate,
      score: scoreCandidate({ candidate, chosenRecipes, random, settings, preferCheap, purchaseTracker, servingCount }),
    }))
    .sort((first, second) => second.score - first.score)
    .slice(0, SWAP_POOL_SIZE);
  if (rankedCandidates.length === 0) {
    return null;
  }
  const bestScore = rankedCandidates[0].score;
  const weights = rankedCandidates.map(({ score }) => Math.exp((score - bestScore) / SWAP_SCORE_TEMPERATURE));
  let draw = random() * weights.reduce((total, weight) => total + weight, 0);
  for (let index = 0; index < rankedCandidates.length; index += 1) {
    draw -= weights[index];
    if (draw <= 0) {
      return rankedCandidates[index].candidate;
    }
  }
  return rankedCandidates.at(-1).candidate;
}

// Les recettes déjà proposées pour ce créneau sont écartées tant qu'il reste d'autres choix.
function excludeAvoided(candidates, avoidedRecipeIds) {
  const freshCandidates = candidates.filter((recipe) => !avoidedRecipeIds.includes(recipe.id));
  return freshCandidates.length > 0 ? freshCandidates : candidates;
}

function createTrackerForPlan(plan, settings, { skippedKind = null, skippedMainSlotIndex = -1 } = {}) {
  const purchaseTracker = createPurchaseTracker(settings);
  for (const kind of Object.values(PLAN_KINDS)) {
    if (kind === skippedKind && kind !== PLAN_KINDS.MAIN) {
      continue;
    }
    listRecipeIds(plan, kind).forEach((recipeId, index) => {
      const isSkippedSlot = kind === PLAN_KINDS.MAIN && index === skippedMainSlotIndex;
      if (recipeId && !isSkippedSlot) {
        purchaseTracker.addRecipe(recipeId, getServingCount(kind, settings));
      }
    });
  }
  return purchaseTracker;
}

function fillMainSlots({ keptRecipeIds, settings, random, purchaseTracker }) {
  const allowedRecipes = listAllowedRecipes(PLAN_KINDS.MAIN, settings);
  const slotCount = getSlotCount(PLAN_KINDS.MAIN, settings);
  // Sans aucune recette autorisée, les plats déjà prévus restent : seules les cases vides le restent aussi.
  if (allowedRecipes.length === 0) {
    return Array.from({ length: slotCount }, (_unused, slotIndex) => keptRecipeIds[slotIndex] ?? null);
  }
  const servingCount = getServingCount(PLAN_KINDS.MAIN, settings);
  const chosenRecipes = keptRecipeIds.filter(Boolean).map((recipeId) => RECIPES_BY_ID.get(recipeId));
  chosenRecipes.forEach((recipe) => purchaseTracker.addRecipe(recipe.id, servingCount));
  const filledRecipeIds = [];
  for (let slotIndex = 0; slotIndex < slotCount; slotIndex += 1) {
    const keptRecipeId = keptRecipeIds[slotIndex];
    if (keptRecipeId) {
      filledRecipeIds.push(keptRecipeId);
      continue;
    }
    const pickedRecipe = pickBestRecipe({
      allowedRecipes,
      chosenRecipes,
      excludedRecipeIds: new Set(chosenRecipes.map((recipe) => recipe.id)),
      random,
      settings,
      preferCheap: hasBudget(settings),
      purchaseTracker,
      servingCount,
    });
    purchaseTracker.addRecipe(pickedRecipe.id, servingCount);
    chosenRecipes.push(pickedRecipe);
    filledRecipeIds.push(pickedRecipe.id);
  }
  return filledRecipeIds;
}

// Un seul petit-déjeuner et une seule collation pour la semaine : pas de décision à prendre,
// et les mêmes paquets (flocons, lait, fruits) sont finis au lieu d'en ouvrir d'autres.
function fillWeeklyRecipe({ kind, keptRecipeId, settings, random, purchaseTracker, excludedRecipeIds = new Set() }) {
  const slotCount = getSlotCount(kind, settings);
  if (slotCount === 0) {
    return [];
  }
  const servingCount = getServingCount(kind, settings) * slotCount;
  const weeklyRecipe = keptRecipeId
    ? RECIPES_BY_ID.get(keptRecipeId)
    : pickBestRecipe({
      allowedRecipes: listAllowedRecipes(kind, settings),
      chosenRecipes: [],
      excludedRecipeIds,
      random,
      settings,
      preferCheap: hasBudget(settings),
      purchaseTracker,
      servingCount,
    });
  if (!weeklyRecipe) {
    return [];
  }
  purchaseTracker.addRecipe(weeklyRecipe.id, servingCount);
  return Array.from({ length: slotCount }, () => weeklyRecipe.id);
}

function replaceMainRecipe(plan, slotIndex, recipeId) {
  return {
    ...plan,
    mainRecipeIds: plan.mainRecipeIds.map((currentRecipeId, index) => (index === slotIndex ? recipeId : currentRecipeId)),
  };
}

// Le total d'un candidat se déduit du ticket sans ce créneau plus son surcoût réel (paquets en plus),
// ce qui évite de reconstruire toute la liste de courses pour chaque recette essayée.
function findCheaperRecipe({ plan, slotIndex, settings, allowedRecipes, currentTotal }) {
  const servingCount = getServingCount(PLAN_KINDS.MAIN, settings);
  const totalWithoutSlot = buildShoppingList(replaceMainRecipe(plan, slotIndex, null), settings).totalToPay;
  const purchaseTracker = createTrackerForPlan(plan, settings, { skippedMainSlotIndex: slotIndex });
  let bestRecipeId = null;
  let bestTotal = currentTotal;
  for (const candidate of allowedRecipes) {
    if (plan.mainRecipeIds.includes(candidate.id)) {
      continue;
    }
    const candidateTotal = totalWithoutSlot + purchaseTracker.computeMarginalCost(candidate.id, servingCount);
    if (candidateTotal < bestTotal - 0.005) {
      bestRecipeId = candidate.id;
      bestTotal = candidateTotal;
    }
  }
  return bestRecipeId;
}

// Seuls les plats sont remplacés : ce sont eux qui pèsent sur le ticket, le petit-déjeuner coûte peu.
// Un plat déjà cuisiné n'est jamais remplacé : il a été mangé, et ses courses sont faites.
export function fitPlanToBudget(plan, settings, { lockedSlotIndexes = new Set() } = {}) {
  if (!hasBudget(settings)) {
    return plan;
  }
  const allowedRecipes = listAllowedRecipes(PLAN_KINDS.MAIN, settings);
  let adjustedPlan = plan;
  let currentTotal = buildShoppingList(adjustedPlan, settings).totalToPay;
  const slotsByCostDescending = plan.mainRecipeIds
    .map((recipeId, slotIndex) => ({ slotIndex, portionCost: computePortionCost(recipeId, settings) }))
    .filter(({ slotIndex }) => !lockedSlotIndexes.has(slotIndex))
    .sort((firstSlot, secondSlot) => secondSlot.portionCost - firstSlot.portionCost);

  for (const { slotIndex } of slotsByCostDescending) {
    if (currentTotal <= settings.weeklyBudget) {
      break;
    }
    const cheaperRecipeId = findCheaperRecipe({ plan: adjustedPlan, slotIndex, settings, allowedRecipes, currentTotal });
    if (cheaperRecipeId) {
      adjustedPlan = replaceMainRecipe(adjustedPlan, slotIndex, cheaperRecipeId);
      currentTotal = buildShoppingList(adjustedPlan, settings).totalToPay;
    }
  }
  return adjustedPlan;
}

// Les plats sont choisis avant le petit-déjeuner et la collation : ceux-ci peuvent alors
// finir le pain, les œufs ou le fromage blanc déjà achetés pour les plats.
function fillEmptySlots(keptPlan, settings, random) {
  const purchaseTracker = createPurchaseTracker(settings);
  const filledPlan = {
    mainRecipeIds: fillMainSlots({ keptRecipeIds: keptPlan.mainRecipeIds, settings, random, purchaseTracker }),
    mainSlotsPerDay: getMainSlotsPerDay(settings),
  };
  for (const kind of WEEKLY_KINDS) {
    filledPlan[PLAN_KEY_BY_KIND[kind]] = fillWeeklyRecipe({
      kind,
      keptRecipeId: keptPlan[PLAN_KEY_BY_KIND[kind]]?.find(Boolean) ?? null,
      settings,
      random,
      purchaseTracker,
    });
  }
  return filledPlan;
}

function fillPlan(keptPlan, settings, random) {
  return fitPlanToBudget(fillEmptySlots(keptPlan, settings, random), settings);
}

export function generatePlan(settings, random = Math.random) {
  return fillPlan({ mainRecipeIds: [] }, settings, random);
}

function readSlotsPerDay(plan, settings) {
  return Number.isInteger(plan?.mainSlotsPerDay) && plan.mainSlotsPerDay > 0
    ? plan.mainSlotsPerDay
    : getMainSlotsPerDay(settings);
}

// Les créneaux sont rangés jour par jour : quand le nombre de plats par jour change,
// chaque plat reste sur son jour au lieu de glisser vers le jour suivant.
function remapMainSlotIndex(slotIndex, previousSlotsPerDay, settings) {
  const dayIndex = Math.floor(slotIndex / previousSlotsPerDay);
  const mealIndex = slotIndex % previousSlotsPerDay;
  const nextSlotsPerDay = getMainSlotsPerDay(settings);
  return dayIndex < settings.dayCount && mealIndex < nextSlotsPerDay ? dayIndex * nextSlotsPerDay + mealIndex : null;
}

function remapMainSlotsByDay(recipeIds, previousSlotsPerDay, settings) {
  const remappedRecipeIds = Array.from({ length: settings.dayCount * getMainSlotsPerDay(settings) }, () => null);
  recipeIds.forEach((recipeId, slotIndex) => {
    const nextSlotIndex = remapMainSlotIndex(slotIndex, previousSlotsPerDay, settings);
    if (nextSlotIndex !== null) {
      remappedRecipeIds[nextSlotIndex] = recipeId ?? null;
    }
  });
  return remappedRecipeIds;
}

// Donne, pour un créneau du plan (rangé peut-être autrement), son numéro avec les réglages actuels.
export function createMainSlotMapper(plan, settings) {
  const previousSlotsPerDay = readSlotsPerDay(plan, settings);
  return (slotIndex) => remapMainSlotIndex(slotIndex, previousSlotsPerDay, settings);
}

function remapMainSlotIndexes(slotIndexes, plan, settings) {
  const mapSlotIndex = createMainSlotMapper(plan, settings);
  return new Set([...slotIndexes].map(mapSlotIndex).filter((slotIndex) => slotIndex !== null));
}

function keepExistingMainRecipeIds(currentPlan, settings) {
  return keepAllowedMainRecipeIds(currentPlan, settings, () => true);
}

function keepAllowedMainRecipeIds(
  currentPlan,
  settings,
  isKept = (recipe) => isRecipeCompatible(recipe, settings),
  lockedSlotIndexes = new Set(),
) {
  const recipeIds = Array.isArray(currentPlan?.mainRecipeIds) ? currentPlan.mainRecipeIds : [];
  return remapMainSlotsByDay(recipeIds, readSlotsPerDay(currentPlan, settings), settings).map((recipeId, slotIndex) => {
    const recipe = RECIPES_BY_ID.get(recipeId);
    const isMainRecipe = recipe && recipe.mealType === MEAL_TYPES.MAIN;
    return isMainRecipe && (lockedSlotIndexes.has(slotIndex) || isKept(recipe)) ? recipeId : null;
  });
}

function keepAllowedWeeklyId(currentPlan, kind, settings, isKept = (recipe) => isRecipeCompatible(recipe, settings)) {
  const recipe = RECIPES_BY_ID.get(listRecipeIds(currentPlan, kind).find(Boolean));
  return recipe && recipe.mealType === MEAL_TYPE_BY_KIND[kind] && isKept(recipe) ? recipe.id : null;
}

// Reprise d'une semaine enregistrée : les réglages n'ont pas changé, seul le code a pu évoluer
// (prix, recettes, calculs). On garde donc chaque plat qui existe encore, sans refiltrer ni
// réajuster au budget ; seules les cases vides (recette supprimée) reçoivent un plat.
export function restorePlan(savedPlan, settings, random = Math.random) {
  const keptPlan = { mainRecipeIds: keepExistingMainRecipeIds(savedPlan, settings) };
  for (const kind of WEEKLY_KINDS) {
    keptPlan[PLAN_KEY_BY_KIND[kind]] = [keepAllowedWeeklyId(savedPlan, kind, settings, () => true)];
  }
  return fillEmptySlots(keptPlan, settings, random);
}

// Après un changement de réglage : les plats devenus incompatibles sont remplacés, les autres restent.
// Les plats déjà cuisinés (lockedSlotIndexes, numérotés comme dans currentPlan) ne bougent jamais.
// Le budget n'est réappliqué que s'il vient de changer, ou si le réglage a renchéri la semaine
// (plus de personnes, de jours…) : un réglage sans effet sur le prix (huile au placard)
// ne doit jamais remplacer des plats peut-être déjà achetés.
export function reconcilePlan(
  currentPlan,
  settings,
  random = Math.random,
  { previousTotalToPay = Number.POSITIVE_INFINITY, budgetChanged = false, lockedSlotIndexes = [] } = {},
) {
  const remappedLockedSlotIndexes = remapMainSlotIndexes(lockedSlotIndexes, currentPlan, settings);
  const keptPlan = {
    mainRecipeIds: keepAllowedMainRecipeIds(currentPlan, settings, undefined, remappedLockedSlotIndexes),
  };
  for (const kind of WEEKLY_KINDS) {
    keptPlan[PLAN_KEY_BY_KIND[kind]] = [keepAllowedWeeklyId(currentPlan, kind, settings)];
  }
  const filledPlan = fillEmptySlots(keptPlan, settings, random);
  if (!hasBudget(settings)) {
    return filledPlan;
  }
  const isCostlier = buildShoppingList(filledPlan, settings).totalToPay > previousTotalToPay;
  return budgetChanged || isCostlier
    ? fitPlanToBudget(filledPlan, settings, { lockedSlotIndexes: remappedLockedSlotIndexes })
    : filledPlan;
}

function swapWeeklyRecipe(currentPlan, kind, settings, random, avoidedRecipeIds) {
  const planKey = PLAN_KEY_BY_KIND[kind];
  const slotCount = getSlotCount(kind, settings);
  const currentRecipeIds = listRecipeIds(currentPlan, kind);
  const servingCount = getServingCount(kind, settings) * slotCount;
  const candidates = listAllowedRecipes(kind, settings).filter((recipe) => !currentRecipeIds.includes(recipe.id));
  const replacement = pickVariedRecipe({
    allowedRecipes: excludeAvoided(candidates, avoidedRecipeIds),
    chosenRecipes: [],
    random,
    settings,
    preferCheap: hasBudget(settings),
    purchaseTracker: createTrackerForPlan(currentPlan, settings, { skippedKind: kind }),
    servingCount,
  });
  if (!replacement || slotCount === 0) {
    return currentPlan;
  }
  return { ...currentPlan, [planKey]: Array.from({ length: slotCount }, () => replacement.id) };
}

// Avec un budget, on ne propose que des remplaçants qui tiennent dans le plafond ; s'il n'y en a
// aucun, on se limite aux moins chers pour que « Changer » ne fasse pas exploser le ticket.
const CHEAPEST_FALLBACK_COUNT = 3;

function listAffordableReplacements(candidates, currentPlan, slotIndex, settings, purchaseTracker) {
  if (!hasBudget(settings)) {
    return candidates;
  }
  const planWithoutSlot = {
    ...currentPlan,
    mainRecipeIds: currentPlan.mainRecipeIds.map((recipeId, index) => (index === slotIndex ? null : recipeId)),
  };
  const totalWithoutSlot = buildShoppingList(planWithoutSlot, settings).totalToPay;
  const servingCount = getServingCount(PLAN_KINDS.MAIN, settings);
  const candidatesWithTotal = candidates.map((candidate) => ({
    candidate,
    total: totalWithoutSlot + purchaseTracker.computeMarginalCost(candidate.id, servingCount),
  }));
  const affordableCandidates = candidatesWithTotal.filter(({ total }) => total <= settings.weeklyBudget);
  if (affordableCandidates.length > 0) {
    return affordableCandidates.map(({ candidate }) => candidate);
  }
  return candidatesWithTotal
    .sort((first, second) => first.total - second.total)
    .slice(0, CHEAPEST_FALLBACK_COUNT)
    .map(({ candidate }) => candidate);
}

export function swapMeal(currentPlan, kind, slotIndex, settings, random = Math.random, { avoidedRecipeIds = [] } = {}) {
  if (WEEKLY_KINDS.includes(kind)) {
    return swapWeeklyRecipe(currentPlan, kind, settings, random, avoidedRecipeIds);
  }
  const currentRecipeIds = currentPlan.mainRecipeIds;
  if (!Array.isArray(currentRecipeIds) || slotIndex < 0 || slotIndex >= currentRecipeIds.length) {
    return currentPlan;
  }
  const purchaseTracker = createTrackerForPlan(currentPlan, settings, { skippedMainSlotIndex: slotIndex });
  const otherRecipes = listAllowedRecipes(PLAN_KINDS.MAIN, settings)
    .filter((recipe) => recipe.id !== currentRecipeIds[slotIndex]);
  const recipesNotInPlan = otherRecipes.filter((recipe) => !currentRecipeIds.includes(recipe.id));
  // Avec peu de recettes compatibles, toutes peuvent déjà être au menu : on accepte alors
  // un plat servi un autre jour plutôt que de laisser « Changer » sans effet.
  const candidates = recipesNotInPlan.length > 0 ? recipesNotInPlan : otherRecipes;
  const replacement = pickVariedRecipe({
    allowedRecipes: listAffordableReplacements(excludeAvoided(candidates, avoidedRecipeIds), currentPlan, slotIndex, settings, purchaseTracker),
    chosenRecipes: currentRecipeIds
      .filter((_recipeId, index) => index !== slotIndex)
      .map((recipeId) => RECIPES_BY_ID.get(recipeId))
      .filter(Boolean),
    random,
    settings,
    preferCheap: hasBudget(settings),
    purchaseTracker,
    servingCount: getServingCount(PLAN_KINDS.MAIN, settings),
  });
  if (!replacement) {
    return currentPlan;
  }
  return {
    ...currentPlan,
    mainRecipeIds: currentRecipeIds.map((recipeId, index) => (index === slotIndex ? replacement.id : recipeId)),
  };
}
