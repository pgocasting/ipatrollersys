// Top Performers ranking — single source of truth.
// Used by the I-Patroller "Top performers" dialog AND the Command Center rank
// badges, so both pages always show the same rank for a municipality.
import { collection, getDocs } from 'firebase/firestore';
import { fetchMunicipalWeeklyReport, calculateWeeklyActionCounts } from './weeklyReportLoader';

export const RANKING_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export const RANKING_MUNICIPALITIES = [
  "Abucay", "Bagac", "Balanga City", "Dinalupihan", "Hermosa",
  "Limay", "Mariveles", "Morong", "Orani", "Orion", "Pilar", "Samal"
];

const WEEKLY_MIN = 98; // 14 weekly patrols × 7 days

/**
 * Load the raw data the ranking needs for one month:
 * patrol counts (patrolData/{MM-YYYY}/municipalities) and the Command Center
 * weekly action counts per municipality.
 * @param {number} month 0-11
 * @param {number} year e.g. 2026
 * @returns {Promise<{ patrolItems: Array, actionData: Object<string, number[]> }>}
 */
export async function loadTopPerformersSource(db, month, year) {
  const monthYearId = `${String(month + 1).padStart(2, "0")}-${year}`;
  const monthYear = `${RANKING_MONTH_NAMES[month]}_${year}`;

  // Load patrol data AND Command Center action data IN PARALLEL (supports split docs)
  const [querySnapshot, ccResults] = await Promise.all([
    getDocs(collection(db, 'patrolData', monthYearId, 'municipalities')),
    Promise.all(RANKING_MUNICIPALITIES.map(async (municipality) => {
      try {
        const report = await fetchMunicipalWeeklyReport(db, municipality, monthYear);
        const { counts } = calculateWeeklyActionCounts(report.weeklyReportData, month, year);
        return { municipality, counts };
      } catch {
        return { municipality, counts: [0, 0, 0, 0] };
      }
    }))
  ]);

  const actionData = {};
  ccResults.forEach(({ municipality, counts }) => {
    actionData[municipality] = counts;
  });

  const patrolItems = [];
  querySnapshot.forEach((docSnap) => {
    const data = docSnap.data();
    if (data && data.municipality) {
      patrolItems.push({
        id: docSnap.id,
        municipality: data.municipality,
        district: data.district,
        data: data.data || []
      });
    }
  });

  return { patrolItems, actionData };
}

/**
 * Score and sort municipalities exactly like the Top Performers table.
 * @param {Array} patrolItems from loadTopPerformersSource
 * @param {Object} actionData from loadTopPerformersSource
 * @param {number} month 0-11
 * @param {number} year
 * @returns {Array} top 12, best first (index 0 = rank 1)
 */
export function rankTopPerformers(patrolItems, actionData, month, year, { activeMin = 14, inactiveMax = 12 } = {}) {
  if (!patrolItems || patrolItems.length === 0) {
    return [];
  }

  // Determine which period we're in
  const isNovDec2025 = year === 2025 && (month === 10 || month === 11);
  const isMarchToOctober2025 = year === 2025 && month >= 2 && month <= 9;
  const isJan2026OrLater = year >= 2026;

  return patrolItems
    .filter(item => item && (item.municipality || item.id))
    .map(item => {
      const dailyData = Array.isArray(item.data) ? item.data : [];

      // Active Days = days with >= 14 patrols (same as Daily Counts tab)
      const activeDays = dailyData.filter(count => count >= activeMin).length;
      const inactiveDays = dailyData.filter(count => count <= inactiveMax && count > 0).length;
      const totalDays = dailyData.length;

      // Total Patrols (sum of all daily patrols)
      const totalPatrols = dailyData.reduce((sum, count) => sum + (count || 0), 0);

      // Action Taken counts from Command Center for this month/year
      const municipalityActionCounts = (actionData && actionData[item.municipality]) || [0, 0, 0, 0];

      let rawPercentage; // Uncapped value — used for sorting

      if (isJan2026OrLater) {
        // Jan 2026 onwards: Overall % = (Total Attended / Total Minimum) × 100, capped at 100%
        const totalAttended = municipalityActionCounts.slice(0, 4).reduce((sum, attended) => sum + (attended || 0), 0);
        const totalMinimum = WEEKLY_MIN * 4; // 98 × 4 = 392
        rawPercentage = Math.min(Math.floor((totalAttended / totalMinimum) * 100), 100);
      } else if (isNovDec2025) {
        // Nov–Dec 2025: average of 4 weekly efficiencies (each capped per week at 100)
        const weeklyEfficiency = [];
        for (let week = 0; week < 4; week++) {
          const attended = municipalityActionCounts[week] || 0;
          weeklyEfficiency.push(Math.min(Math.floor((attended / WEEKLY_MIN) * 100), 100));
        }
        rawPercentage = Math.round(weeklyEfficiency.reduce((sum, e) => sum + e, 0) / 4);
      } else if (isMarchToOctober2025) {
        // March–Oct 2025: based on total patrols vs expected max
        const expectedMaxPatrols = totalDays * activeMin;
        rawPercentage = expectedMaxPatrols > 0 ? Math.round((totalPatrols / expectedMaxPatrols) * 100) : 0;
      } else {
        // Legacy months: sum of 4 weekly efficiencies (each capped at 100 per week)
        const weeklyEfficiency = [];
        for (let week = 0; week < 4; week++) {
          const weekStart = week * 7;
          if (weekStart < totalDays) {
            const attended = municipalityActionCounts[week] || 0;
            weeklyEfficiency.push(Math.min(Math.floor((attended / WEEKLY_MIN) * 100), 100));
          } else {
            weeklyEfficiency.push(0);
          }
        }
        rawPercentage = weeklyEfficiency.reduce((sum, e) => sum + e, 0);
      }

      rawPercentage = Math.max(0, Number(rawPercentage) || 0);

      // activePercentage = display value, capped at 100%
      const activePercentage = Math.min(rawPercentage, 100);
      const activeDaysScore = totalDays > 0 ? Math.min(Math.round((activeDays / totalDays) * 100), 100) : 0;

      // Total weekly attendance (Week 1 + Week 2 + Week 3 + Week 4)
      const totalWeeklyAttendance = municipalityActionCounts.slice(0, 4).reduce((sum, attended) => sum + (attended || 0), 0);

      return {
        ...item,
        activeDays,
        activeDaysScore,
        inactiveDays,
        totalDays,
        activePercentage,   // capped at 100 — for display
        rawPercentage,      // uncapped — for sorting
        totalPatrols,
        totalWeeklyAttendance
      };
    })
    .sort((a, b) => {
      // March–Oct 2025: total patrols first; all others: rawPercentage first
      if (isMarchToOctober2025) {
        if (b.totalPatrols !== a.totalPatrols) return b.totalPatrols - a.totalPatrols;
        if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
        return b.rawPercentage - a.rawPercentage;
      }
      if (b.rawPercentage !== a.rawPercentage) return b.rawPercentage - a.rawPercentage;
      if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
      return b.totalPatrols - a.totalPatrols;
    })
    .slice(0, 12); // Top 12 performers
}

const normalizeName = (name) => String(name || '').toLowerCase().replace(/\s+city$/i, '').trim();

/**
 * Convenience: load + rank, returning a lookup of municipality → rank (1-based).
 * Lookup keys are normalized (lowercase, without " City"); use getMunicipalityRank().
 */
export async function loadMunicipalityRanks(db, month, year, options) {
  const { patrolItems, actionData } = await loadTopPerformersSource(db, month, year);
  const ranked = rankTopPerformers(patrolItems, actionData, month, year, options);
  const ranks = {};
  ranked.forEach((item, index) => {
    ranks[normalizeName(item.municipality)] = { rank: index + 1, total: ranked.length, percentage: item.activePercentage };
  });
  return ranks;
}

/** Look up a municipality's rank info from loadMunicipalityRanks() output. */
export function getMunicipalityRank(ranks, municipality) {
  return (ranks && ranks[normalizeName(municipality)]) || null;
}
