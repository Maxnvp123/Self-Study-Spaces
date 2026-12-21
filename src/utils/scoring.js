export const AVAILABILITY_SCORES = {
  Uncrowded: 10,
  Moderate: 6,
  Crowded: 2,
};

export const AVAILABILITY_OPTIONS = [
  {
    value: 'Uncrowded',
    label: 'Uncrowded',
    points: 10,
    hint: 'Plenty of open seats',
    pillClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    activeButtonClass:
      'bg-emerald-600 text-white border-emerald-600 shadow-sm dark:bg-emerald-500 dark:border-emerald-500 dark:text-slate-950',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
  },
  {
    value: 'Moderate',
    label: 'Moderate',
    points: 6,
    hint: 'Some seats available',
    pillClass:
      'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    activeButtonClass:
      'bg-amber-500 text-white border-amber-500 shadow-sm dark:bg-amber-400 dark:border-amber-400 dark:text-slate-950',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
  },
  {
    value: 'Crowded',
    label: 'Crowded',
    points: 2,
    hint: 'Hard to find a spot',
    pillClass:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    activeButtonClass:
      'bg-rose-600 text-white border-rose-600 shadow-sm dark:bg-rose-500 dark:border-rose-500 dark:text-white',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
  },
];

export const AMENITY_OPTIONS = [
  'Silent Zone',
  'Power Outlets',
  'Natural Light',
  'Group Friendly',
  'Late Night',
];

export const FILTER_OPTIONS = ['All Spots', 'Uncrowded Now', ...AMENITY_OPTIONS];

export const SORT_OPTIONS = [
  { value: 'totalScore', label: 'Highest Total Score (/50)' },
  { value: 'wifi', label: 'Best Wi-Fi' },
  { value: 'comfort', label: 'Most Comfortable' },
  { value: 'convenience', label: 'Best Convenience' },
  { value: 'reviews', label: 'Most Reviewed' },
];

export function getAvailabilityScore(status) {
  return AVAILABILITY_SCORES[status] ?? 6;
}

export function getAvailabilityMeta(status) {
  return (
    AVAILABILITY_OPTIONS.find((opt) => opt.value === status) ||
    AVAILABILITY_OPTIONS[1]
  );
}

export function calculateReviewTotal({
  convenience,
  light,
  wifi,
  availableStatus,
  comfort,
}) {
  return (
    Number(convenience) +
    Number(light) +
    Number(wifi) +
    getAvailabilityScore(availableStatus) +
    Number(comfort)
  );
}

export function getVerdict(score) {
  const numericScore = Number(score) || 0;
  if (numericScore >= 40) {
    return {
      label: 'Highly Recommended!',
      tier: 'highly-recommended',
      badgeClass:
        'bg-[#FFF1F2] text-[#D61F2C] border-[#FECDD3] dark:bg-[#FB7185]/15 dark:text-[#FB7185] dark:border-[#FB7185]/30',
      accentText: 'text-[#D61F2C] dark:text-[#FB7185]',
    };
  }
  if (numericScore >= 30) {
    return {
      label: 'Recommended',
      tier: 'recommended',
      badgeClass:
        'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
      accentText: 'text-emerald-700 dark:text-emerald-300',
    };
  }
  if (numericScore >= 20) {
    return {
      label: 'Decent Backup',
      tier: 'decent-backup',
      badgeClass:
        'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
      accentText: 'text-amber-700 dark:text-amber-300',
    };
  }
  return {
    label: 'Skip if Possible',
    tier: 'skip',
    badgeClass:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    accentText: 'text-slate-600 dark:text-slate-300',
  };
}

export function roundOneDecimal(num) {
  return Math.round(num * 10) / 10;
}

export function formatScore(value) {
  const rounded = roundOneDecimal(Number(value) || 0);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function computeSpotMetrics(reviews = []) {
  if (!reviews.length) {
    return {
      totalScore: 0,
      convenience: 0,
      light: 0,
      wifi: 0,
      comfort: 0,
      availabilityScore: 0,
      availableStatus: 'Moderate',
      reviewCount: 0,
      verdict: getVerdict(0),
    };
  }

  const count = reviews.length;
  let sumConvenience = 0;
  let sumLight = 0;
  let sumWifi = 0;
  let sumComfort = 0;
  let sumAvailability = 0;
  let sumTotal = 0;

  const statusCounts = {
    Uncrowded: 0,
    Moderate: 0,
    Crowded: 0,
  };

  // Sort copy by most recent first for tie-breaking
  const sortedByRecent = [...reviews].sort(
    (a, b) =>
      new Date(b.updatedAt || b.createdAt).getTime() -
      new Date(a.updatedAt || a.createdAt).getTime()
  );

  for (const rev of reviews) {
    const availPts = getAvailabilityScore(rev.availableStatus);
    sumConvenience += Number(rev.convenience);
    sumLight += Number(rev.light);
    sumWifi += Number(rev.wifi);
    sumComfort += Number(rev.comfort);
    sumAvailability += availPts;
    sumTotal += calculateReviewTotal(rev);
    if (statusCounts[rev.availableStatus] !== undefined) {
      statusCounts[rev.availableStatus] += 1;
    }
  }

  // Pick majority status; break ties using the most recent review's status
  const maxCount = Math.max(...Object.values(statusCounts));
  const tiedStatuses = Object.keys(statusCounts).filter(
    (s) => statusCounts[s] === maxCount
  );
  let availableStatus = sortedByRecent[0]?.availableStatus || 'Moderate';
  if (tiedStatuses.length === 1) {
    availableStatus = tiedStatuses[0];
  } else {
    const mostRecentTied = sortedByRecent.find((r) =>
      tiedStatuses.includes(r.availableStatus)
    );
    if (mostRecentTied) {
      availableStatus = mostRecentTied.availableStatus;
    }
  }

  const totalScore = roundOneDecimal(sumTotal / count);
  const convenience = roundOneDecimal(sumConvenience / count);
  const light = roundOneDecimal(sumLight / count);
  const wifi = roundOneDecimal(sumWifi / count);
  const comfort = roundOneDecimal(sumComfort / count);
  const availabilityScore = roundOneDecimal(sumAvailability / count);

  return {
    totalScore,
    convenience,
    light,
    wifi,
    comfort,
    availabilityScore,
    availableStatus,
    reviewCount: count,
    verdict: getVerdict(totalScore),
  };
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay} days ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}
