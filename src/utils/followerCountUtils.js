/**
 * Utility functions for calculating real follower counts from timeline data
 */

/**
 * Calculates real follower counts for each day in the timeline
 * by working backwards from the current follower count
 *
 * The follower_timeline data contains net changes (change field) for each day,
 * but not the actual real follower count. This function calculates the real
 * follower count for each historical day by working backwards from the current
 * known follower count.
 *
 * Algorithm:
 * 1. Start with the current (most recent) follower count
 * 2. For each day going backwards in time:
 *    previous_day_count = current_day_count - current_day_net_change
 *
 * Example:
 * Current follower count: 10,000
 * Day 3 (today): change = +150  → real_count = 10,000
 * Day 2: change = +50           → real_count = 10,000 - 150 = 9,850
 * Day 1: change = +100          → real_count = 9,850 - 50 = 9,800
 *
 * @param {Array} followerTimeline - Array of daily follower data with format:
 *   [{
 *     date: "2025-01-15",
 *     change: +50,          // Net change (new_follows - unfollows)
 *     new_follows: 75,
 *     unfollows: 25,
 *     follower_count: 1250  // NOTE: This is cumulative changes, NOT real count
 *   }, ...]
 * @param {number} currentFollowerCount - Current real follower count from profile_summary
 * @returns {Array} - Timeline with real_follower_count added to each entry
 */
export const calculateRealFollowerCounts = (followerTimeline, currentFollowerCount) => {
  // Validate inputs
  if (!followerTimeline || !Array.isArray(followerTimeline) || followerTimeline.length === 0) {
    console.warn('Invalid or empty follower timeline provided');
    return [];
  }

  if (!currentFollowerCount || typeof currentFollowerCount !== 'number' || currentFollowerCount < 0) {
    console.warn('Invalid current follower count provided:', currentFollowerCount);
    return followerTimeline; // Return original data without calculations
  }

  // Sort by date ascending (oldest first)
  const sorted = [...followerTimeline].sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return dateA - dateB;
  });

  // Calculate backwards from most recent to oldest
  let runningCount = currentFollowerCount;
  const result = [];

  // Iterate backwards through the sorted array (from newest to oldest)
  for (let i = sorted.length - 1; i >= 0; i--) {
    const dayData = sorted[i];

    // Add the real follower count for this day
    result.unshift({
      ...dayData,
      real_follower_count: runningCount
    });

    // For the next iteration (previous day), subtract the current day's change
    // This works because: previous_count = current_count - current_day_change
    runningCount = runningCount - (dayData.change || 0);
  }

  return result;
};

/**
 * Get the earliest calculated follower count from the timeline
 * Useful for displaying the starting follower count in the analysis period
 *
 * @param {Array} enrichedTimeline - Timeline with real_follower_count calculated
 * @returns {number|null} - The earliest follower count or null if not available
 */
export const getEarliestFollowerCount = (enrichedTimeline) => {
  if (!enrichedTimeline || enrichedTimeline.length === 0) {
    return null;
  }

  // Sort by date and get the first (oldest) entry
  const sorted = [...enrichedTimeline].sort((a, b) =>
    new Date(a.date) - new Date(b.date)
  );

  return sorted[0]?.real_follower_count || null;
};

/**
 * Calculate total follower growth over the entire timeline period
 *
 * @param {Array} enrichedTimeline - Timeline with real_follower_count calculated
 * @returns {Object} - { totalGrowth: number, percentageGrowth: number, startCount: number, endCount: number }
 */
export const calculateTimelineGrowth = (enrichedTimeline) => {
  if (!enrichedTimeline || enrichedTimeline.length === 0) {
    return {
      totalGrowth: 0,
      percentageGrowth: 0,
      startCount: 0,
      endCount: 0
    };
  }

  // Sort by date
  const sorted = [...enrichedTimeline].sort((a, b) =>
    new Date(a.date) - new Date(b.date)
  );

  const startCount = sorted[0]?.real_follower_count || 0;
  const endCount = sorted[sorted.length - 1]?.real_follower_count || 0;
  const totalGrowth = endCount - startCount;
  const percentageGrowth = startCount > 0 ? ((totalGrowth / startCount) * 100) : 0;

  return {
    totalGrowth,
    percentageGrowth,
    startCount,
    endCount
  };
};
