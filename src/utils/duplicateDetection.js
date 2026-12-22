/**
 * Duplicate Study Space Detector
 *
 * Detects exact and near-duplicate Seattle University study spots as a student
 * types a new spot's Name, Building, or Floor.
 */

const STOP_WORDS = new Set([
  'the',
  'at',
  'in',
  'on',
  'of',
  'for',
  'and',
  'room',
  'area',
  'spot',
  'space',
  'study',
  'seattle',
  'university',
  'su',
]);

const ABBREVIATION_MAP = {
  bldg: 'building',
  bld: 'building',
  fl: 'floor',
  flr: 'floor',
  lib: 'library',
  ctr: 'center',
  cntr: 'center',
  stcn: 'student center',
  first: '1st',
  second: '2nd',
  third: '3rd',
  fourth: '4th',
  fifth: '5th',
  sixth: '6th',
  ground: '1st',
  lvl: 'floor',
  level: 'floor',
};

export function normalizeSpotText(text = '') {
  const cleaned = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[–—\-_/.,()&]/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((word) => ABBREVIATION_MAP[word] || word)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeSignificant(text = '') {
  const normalized = normalizeSpotText(text);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .filter((token) => token.length > 0 && !STOP_WORDS.has(token));
}

function tokenOverlapScore(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let shared = 0;
  for (const t of setA) {
    if (setB.has(t)) shared += 1;
  }
  // Dice coefficient works well when one name is slightly longer than the other
  return (2 * shared) / (setA.size + setB.size);
}

/**
 * Find potential duplicate spots from the existing directory.
 *
 * Returns an array of matches sorted by severity & similarity:
 *   { spot, severity: 'exact' | 'similar', reason: string, score: number }
 */
export function findDuplicateSpots(
  { name = '', building = '', floor = '' },
  existingSpots = []
) {
  const normName = normalizeSpotText(name);
  const normBuilding = normalizeSpotText(building);
  const normFloor = normalizeSpotText(floor);

  if (!normName && !normBuilding) return [];

  const nameTokens = tokenizeSignificant(name);
  const combinedInputTokens = tokenizeSignificant(
    `${name} ${building} ${floor}`
  );
  const matches = [];

  for (const spot of existingSpots) {
    const existingNormName = normalizeSpotText(spot.name);
    const existingNormBuilding = normalizeSpotText(spot.building);
    const existingNormFloor = normalizeSpotText(spot.floor);

    const existingNameTokens = tokenizeSignificant(spot.name);
    const existingCombinedTokens = tokenizeSignificant(
      `${spot.name} ${spot.building} ${spot.floor}`
    );

    // 1. Exact normalized name match
    if (normName && normName === existingNormName) {
      matches.push({
        spot,
        severity: 'exact',
        reason: 'Exact same spot name already exists',
        score: 1,
      });
      continue;
    }

    // 2. Reordered exact token match (e.g. "Casey Building 1st Floor" vs "1st Floor Casey Building")
    const nameSimilarity = tokenOverlapScore(nameTokens, existingNameTokens);
    const combinedSimilarity = tokenOverlapScore(
      combinedInputTokens,
      existingCombinedTokens
    );

    const sameBuilding =
      Boolean(normBuilding) &&
      Boolean(existingNormBuilding) &&
      (normBuilding === existingNormBuilding ||
        existingNormBuilding.includes(normBuilding) ||
        normBuilding.includes(existingNormBuilding));

    const sameFloor =
      Boolean(normFloor) &&
      Boolean(existingNormFloor) &&
      (normFloor === existingNormFloor ||
        tokenizeSignificant(floor).some((t) =>
          tokenizeSignificant(spot.floor).includes(t)
        ));

    if (normName.length >= 4 && nameSimilarity >= 0.9) {
      matches.push({
        spot,
        severity: 'exact',
        reason: 'Matches an existing study space name',
        score: 0.95,
      });
      continue;
    }

    if (sameBuilding && sameFloor && nameSimilarity >= 0.55) {
      matches.push({
        spot,
        severity: 'exact',
        reason: 'Same building, floor, and very similar name',
        score: 0.92,
      });
      continue;
    }

    // 3. Strong substring or high combined similarity
    const nameContained =
      normName.length >= 5 &&
      (existingNormName.includes(normName) ||
        normName.includes(existingNormName));

    if (nameContained || nameSimilarity >= 0.6 || combinedSimilarity >= 0.72) {
      matches.push({
        spot,
        severity: 'similar',
        reason: 'Very similar to an existing spot',
        score: Math.max(nameSimilarity, combinedSimilarity, nameContained ? 0.75 : 0),
      });
      continue;
    }

    // 4. Same building & floor (possible duplicate under a different nickname)
    if (sameBuilding && sameFloor) {
      matches.push({
        spot,
        severity: 'similar',
        reason: `Already listed in ${spot.building} (${spot.floor})`,
        score: 0.65,
      });
    }
  }

  return matches
    .sort((a, b) => {
      if (a.severity !== b.severity) {
        return a.severity === 'exact' ? -1 : 1;
      }
      return b.score - a.score;
    })
    .slice(0, 3);
}
