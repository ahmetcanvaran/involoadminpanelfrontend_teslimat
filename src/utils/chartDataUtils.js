// Utility functions for aggregating follower timeline data

/**
 * Aggregate daily data into weekly data
 * @param {Array} dailyData - Array of daily follower data
 * @returns {Array} Weekly aggregated data
 */
export const aggregateToWeekly = (dailyData) => {
  if (!dailyData || dailyData.length === 0) return [];
  
  // Sort data by date
  const sortedData = [...dailyData].sort((a, b) => new Date(a.date) - new Date(b.date));
  
  const weeklyData = [];
  let currentWeek = [];
  let weekStartDate = null;
  
  sortedData.forEach((day) => {
    const date = new Date(day.date);
    const dayOfWeek = date.getDay();
    
    // Start new week on Monday (1) or if it's the first item
    if (dayOfWeek === 1 || currentWeek.length === 0) {
      if (currentWeek.length > 0) {
        // Process previous week
        weeklyData.push(processWeekData(currentWeek, weekStartDate));
      }
      currentWeek = [day];
      weekStartDate = day.date;
    } else {
      currentWeek.push(day);
    }
  });
  
  // Process last week
  if (currentWeek.length > 0) {
    weeklyData.push(processWeekData(currentWeek, weekStartDate));
  }
  
  return weeklyData;
};

/**
 * Process week data to create aggregated weekly entry
 */
const processWeekData = (weekDays, startDate) => {
  const totalNewFollows = weekDays.reduce((sum, day) => sum + (day.new_follows || 0), 0);
  const totalUnfollows = weekDays.reduce((sum, day) => sum + (day.unfollows || 0), 0);
  const totalChange = weekDays.reduce((sum, day) => sum + (day.change || 0), 0);

  // Use the last day's follower count as the week's ending follower count
  const lastDay = weekDays[weekDays.length - 1];

  // Format week label
  const start = new Date(startDate);
  const end = new Date(weekDays[weekDays.length - 1].date);
  const weekLabel = `${formatDateShort(start)} - ${formatDateShort(end)}`;

  return {
    date: startDate, // Use start date for sorting
    weekLabel,
    follower_count: lastDay.follower_count,
    real_follower_count: lastDay.real_follower_count, // Preserve real follower count
    new_follows: totalNewFollows,
    unfollows: totalUnfollows,
    change: totalChange,
    daysInWeek: weekDays.length
  };
};

/**
 * Aggregate daily data into monthly data
 * @param {Array} dailyData - Array of daily follower data
 * @returns {Array} Monthly aggregated data
 */
export const aggregateToMonthly = (dailyData) => {
  if (!dailyData || dailyData.length === 0) return [];
  
  // Sort data by date
  const sortedData = [...dailyData].sort((a, b) => new Date(a.date) - new Date(b.date));
  
  const monthlyData = {};
  
  sortedData.forEach((day) => {
    const date = new Date(day.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = {
        days: [],
        firstDate: day.date,
        year: date.getFullYear(),
        month: date.getMonth()
      };
    }
    
    monthlyData[monthKey].days.push(day);
  });
  
  // Convert to array and process
  return Object.entries(monthlyData).map(([monthKey, monthInfo]) => {
    const days = monthInfo.days;
    const totalNewFollows = days.reduce((sum, day) => sum + (day.new_follows || 0), 0);
    const totalUnfollows = days.reduce((sum, day) => sum + (day.unfollows || 0), 0);
    const totalChange = days.reduce((sum, day) => sum + (day.change || 0), 0);

    // Use the last day's follower count as the month's ending follower count
    const lastDay = days[days.length - 1];

    // Format month label
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthLabel = `${monthNames[monthInfo.month]} ${monthInfo.year}`;

    return {
      date: monthInfo.firstDate, // Use first date of month for sorting
      monthLabel,
      follower_count: lastDay.follower_count,
      real_follower_count: lastDay.real_follower_count, // Preserve real follower count
      new_follows: totalNewFollows,
      unfollows: totalUnfollows,
      change: totalChange,
      daysInMonth: days.length
    };
  }).sort((a, b) => new Date(a.date) - new Date(b.date));
};

/**
 * Format date for display
 */
const formatDateShort = (date) => {
  const d = new Date(date);
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${day}/${month}`;
};

/**
 * Get appropriate chart data based on selected interval
 * @param {Array} rawData - Original daily data
 * @param {string} interval - 'daily', 'weekly', or 'monthly'
 * @returns {Array} Processed data for the selected interval
 */
export const getChartDataByInterval = (rawData, interval) => {
  if (!rawData || rawData.length === 0) return [];
  
  switch (interval) {
    case 'weekly':
      return aggregateToWeekly(rawData);
    case 'monthly':
      return aggregateToMonthly(rawData);
    case 'daily':
    default:
      return [...rawData].sort((a, b) => new Date(a.date) - new Date(b.date));
  }
};

/**
 * Get date key for display based on interval
 * @param {string} interval - 'daily', 'weekly', or 'monthly'
 * @returns {string} The appropriate date key to use
 */
export const getDateKeyByInterval = (interval) => {
  switch (interval) {
    case 'weekly':
      return 'weekLabel';
    case 'monthly':
      return 'monthLabel';
    case 'daily':
    default:
      return 'date';
  }
};

/**
 * Extend chart data to include entries up to today's date
 * @param {Array} data - Array of data with date field
 * @param {string} dateKey - The key containing the date value ('date', 'weekLabel', 'monthLabel')
 * @param {string} interval - 'daily', 'weekly', or 'monthly'
 * @returns {Array} Extended data array with entries up to today
 */
export const extendDataToToday = (data, dateKey = 'date', interval = 'daily') => {
  if (!data || data.length === 0) return [];

  // Sort data by date
  const sortedData = [...data].sort((a, b) => {
    const dateA = new Date(a.date || a[dateKey]);
    const dateB = new Date(b.date || b[dateKey]);
    return dateA - dateB;
  });

  // Get the last data point date
  const lastDataPoint = sortedData[sortedData.length - 1];
  const lastDate = new Date(lastDataPoint.date || lastDataPoint[dateKey]);

  // Get today's date (start of day)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // If the last data point is today or in the future, no need to extend
  if (lastDate >= today) {
    return sortedData;
  }

  // Create extended data based on interval
  const extendedData = [...sortedData];

  if (interval === 'daily') {
    // Add daily entries from last date to today
    let currentDate = new Date(lastDate);
    currentDate.setDate(currentDate.getDate() + 1);

    while (currentDate <= today) {
      const dateStr = currentDate.toISOString().split('T')[0];
      extendedData.push({
        date: dateStr,
        [dateKey]: dateStr,
        // Add null values for numeric fields
        follower_count: null,
        new_follows: null,
        unfollows: null,
        change: null,
        likes: null,
        comments: null,
        saves: null,
        shares: null,
        engagement_rate: null,
        feed_value: null,
        reels_value: null,
        total_value: null,
        feed_follows: null,
        reels_follows: null,
        organic_follows: null,
        net_change: null,
        feed_pct: null,
        reels_pct: null,
        organic_pct: null,
        feed_engagement: null,
        reels_engagement: null,
        post_count: null,
        avg_engagement_rate: null
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }
  } else if (interval === 'weekly') {
    // For weekly, add one more week entry if we're past the last week
    const lastWeekEnd = new Date(lastDate);
    const daysUntilToday = Math.floor((today - lastWeekEnd) / (1000 * 60 * 60 * 24));

    if (daysUntilToday >= 7) {
      const newWeekStart = new Date(lastDate);
      newWeekStart.setDate(newWeekStart.getDate() + 7);
      const weekLabel = `${formatDateShort(newWeekStart)} - ${formatDateShort(today)}`;

      extendedData.push({
        date: newWeekStart.toISOString().split('T')[0],
        weekLabel: weekLabel,
        follower_count: null,
        new_follows: null,
        unfollows: null,
        change: null,
        feed_follows: null,
        reels_follows: null,
        organic_follows: null,
        net_change: null,
        feed_pct: null,
        reels_pct: null,
        organic_pct: null,
        total_follows: null
      });
    }
  } else if (interval === 'monthly') {
    // For monthly, check if we need to add current month
    const lastMonth = lastDate.getMonth();
    const lastYear = lastDate.getFullYear();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    if (currentYear > lastYear || (currentYear === lastYear && currentMonth > lastMonth)) {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthLabel = `${monthNames[currentMonth]} ${currentYear}`;
      const firstOfMonth = new Date(currentYear, currentMonth, 1);

      extendedData.push({
        date: firstOfMonth.toISOString().split('T')[0],
        monthLabel: monthLabel,
        follower_count: null,
        new_follows: null,
        unfollows: null,
        change: null,
        feed_follows: null,
        reels_follows: null,
        organic_follows: null,
        net_change: null,
        feed_pct: null,
        reels_pct: null,
        organic_pct: null,
        total_follows: null
      });
    }
  }

  return extendedData;
};