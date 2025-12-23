// Utility functions for transforming media data for charts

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
 * Get period key based on date and interval
 */
const getPeriodKey = (date, interval) => {
  const year = date.getFullYear();
  const month = date.getMonth();

  switch (interval) {
    case 'daily':
      return date.toISOString().split('T')[0];

    case 'weekly':
      // Get week start (Monday) and end (Sunday)
      const weekStart = new Date(date);
      const dayOfWeek = date.getDay();
      const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      weekStart.setDate(diff);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      return `${formatDateShort(weekStart)} - ${formatDateShort(weekEnd)}`;

    case 'monthly':
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${monthNames[month]} ${year}`;

    default:
      return date.toISOString().split('T')[0];
  }
};

/**
 * Get first and last data dates from media list
 */
const getMediaDateRange = (mediaList) => {
  const validDates = mediaList
    .filter(media => media.timestamp)
    .map(media => new Date(media.timestamp))
    .sort((a, b) => a - b);

  if (validDates.length === 0) return { firstDataDate: null, lastDataDate: null };

  return {
    firstDataDate: validDates[0],
    lastDataDate: validDates[validDates.length - 1]
  };
};

/**
 * Get period start and end dates from a period key
 */
const getPeriodDateRange = (periodKey, interval) => {
  if (interval === 'weekly') {
    // Parse week range (e.g., "16/12 - 22/12")
    const parts = periodKey.split(' - ');
    if (parts.length === 2) {
      const [startDay, startMonth] = parts[0].split('/').map(Number);
      const [endDay, endMonth] = parts[1].split('/').map(Number);

      // Determine the year - assume current year, but handle year boundary
      const now = new Date();
      let year = now.getFullYear();

      // If start month is December and end month is January, start is previous year
      if (startMonth === 12 && endMonth === 1) {
        const startDate = new Date(year - 1, startMonth - 1, startDay);
        const endDate = new Date(year, endMonth - 1, endDay);
        return { startDate, endDate };
      }

      // If we're in January and looking at December dates, they're from last year
      if (now.getMonth() === 0 && startMonth === 12) {
        year = year - 1;
      }

      const startDate = new Date(year, startMonth - 1, startDay);
      const endDate = new Date(year, endMonth - 1, endDay);
      return { startDate, endDate };
    }
  }

  if (interval === 'monthly') {
    // Parse month (e.g., "Jan 2024")
    const [monthName, year] = periodKey.split(' ');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = monthNames.indexOf(monthName);
    if (monthIndex !== -1 && year) {
      const startDate = new Date(parseInt(year), monthIndex, 1);
      const endDate = new Date(parseInt(year), monthIndex + 1, 0); // Last day of month
      return { startDate, endDate };
    }
  }

  return null;
};

/**
 * Calculate effective calendar days for a period, accounting for:
 * - Current period (cap at today)
 * - First period in dataset (start from first day with data)
 * - Last period in dataset (cap at last day with data or today)
 */
const getEffectiveCalendarDays = (periodKey, interval, firstDataDate, lastDataDate) => {
  const periodRange = getPeriodDateRange(periodKey, interval);
  if (!periodRange) {
    // Fallback to simple calculation
    if (interval === 'weekly') return 7;
    if (interval === 'monthly') {
      const [monthName, year] = periodKey.split(' ');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthIndex = monthNames.indexOf(monthName);
      if (monthIndex !== -1 && year) {
        return new Date(parseInt(year), monthIndex + 1, 0).getDate();
      }
    }
    return 1;
  }

  let { startDate, endDate } = periodRange;
  const today = new Date();
  today.setHours(23, 59, 59, 999); // End of today

  // Adjust start date if this is the first period and data starts mid-period
  if (firstDataDate && firstDataDate > startDate) {
    startDate = new Date(firstDataDate);
  }

  // Adjust end date if this period extends beyond today or last data date
  const effectiveEndDate = lastDataDate && lastDataDate < today ? lastDataDate : today;
  if (endDate > effectiveEndDate) {
    endDate = new Date(effectiveEndDate);
  }

  // Calculate days between adjusted start and end (inclusive)
  const diffTime = endDate.getTime() - startDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

  return Math.max(1, diffDays); // At least 1 day
};

/**
 * Aggregate media data by day for engagement timeline
 * @param {Array} mediaList - Array of media items with metrics
 * @returns {Array} Daily aggregated engagement data
 */
export const aggregateEngagementByDay = (mediaList) => {
  if (!mediaList || mediaList.length === 0) return [];

  const dailyData = {};

  mediaList.forEach(media => {
    if (!media.timestamp || !media.metrics) return;

    const date = new Date(media.timestamp).toISOString().split('T')[0];

    if (!dailyData[date]) {
      dailyData[date] = {
        date,
        likes: 0,
        comments: 0,
        saves: 0,
        shares: 0,
        views: 0,
        total_engagement: 0,
        post_count: 0,
        total_value: 0,
        total_engagement_rate: 0  // Sum of backend engagement rates
      };
    }

    dailyData[date].likes += media.metrics.likes || 0;
    dailyData[date].comments += media.metrics.comments || 0;
    dailyData[date].saves += media.metrics.saves || 0;
    dailyData[date].shares += media.metrics.shares || 0;
    dailyData[date].views += media.metrics.views || 0;
    dailyData[date].total_engagement += media.metrics.engagement ||
      ((media.metrics.likes || 0) + (media.metrics.comments || 0) +
       (media.metrics.saves || 0) + (media.metrics.shares || 0));
    dailyData[date].post_count += 1;
    dailyData[date].total_value += media.calculated_metrics?.estimated_value_euros || 0;

    // Use backend's calculated engagement_rate
    dailyData[date].total_engagement_rate += media.calculated_metrics?.engagement_rate || 0;
  });

  // Calculate average engagement rate from backend values for each day
  Object.values(dailyData).forEach(day => {
    day.engagement_rate = day.post_count > 0
      ? (day.total_engagement_rate / day.post_count).toFixed(2)
      : 0;
  });

  return Object.values(dailyData).sort((a, b) => new Date(a.date) - new Date(b.date));
};

/**
 * Aggregate media value by content type over time
 * @param {Array} mediaList - Array of media items
 * @returns {Array} Daily value data by content type
 */
export const aggregateValueByContentType = (mediaList) => {
  if (!mediaList || mediaList.length === 0) return [];
  
  const dailyValue = {};
  
  mediaList.forEach(media => {
    if (!media.timestamp) return;
    
    const date = new Date(media.timestamp).toISOString().split('T')[0];
    const contentType = media.media_product_type || media.media_type || 'UNKNOWN';
    
    if (!dailyValue[date]) {
      dailyValue[date] = {
        date,
        feed_value: 0,
        reels_value: 0,
        carousel_value: 0,
        other_value: 0,
        total_value: 0
      };
    }
    
    const value = media.calculated_metrics?.estimated_value_euros || 0;
    
    switch (contentType.toUpperCase()) {
      case 'FEED':
      case 'IMAGE':
        dailyValue[date].feed_value += value;
        break;
      case 'REELS':
      case 'VIDEO':
        dailyValue[date].reels_value += value;
        break;
      case 'CAROUSEL_ALBUM':
        dailyValue[date].carousel_value += value;
        break;
      default:
        dailyValue[date].other_value += value;
    }
    
    dailyValue[date].total_value += value;
  });
  
  return Object.values(dailyValue).sort((a, b) => new Date(a.date) - new Date(b.date));
};

/**
 * Aggregate performance by content type for comparison
 * @param {Array} mediaList - Array of media items
 * @param {string} interval - 'daily', 'weekly', or 'monthly'
 * @returns {Array} Performance data grouped by period and content type
 */
export const aggregateContentTypePerformance = (mediaList, interval = 'weekly') => {
  if (!mediaList || mediaList.length === 0) return [];

  // Get date range for effective calendar days calculation
  const { firstDataDate, lastDataDate } = getMediaDateRange(mediaList);

  const periodData = {};

  mediaList.forEach(media => {
    if (!media.timestamp || !media.metrics) return;

    const date = new Date(media.timestamp);
    const periodKey = getPeriodKey(date, interval);
    const contentType = media.media_product_type || media.media_type || 'UNKNOWN';

    if (!periodData[periodKey]) {
      periodData[periodKey] = {
        period: periodKey,
        feed_engagement: 0,
        feed_count: 0,
        feed_views: 0,
        reels_engagement: 0,
        reels_count: 0,
        reels_views: 0,
        carousel_engagement: 0,
        carousel_count: 0,
        carousel_views: 0,
        calendar_days: getEffectiveCalendarDays(periodKey, interval, firstDataDate, lastDataDate)
      };
    }

    const engagement = media.calculated_metrics?.engagement_rate || 0;
    const views = media.metrics.views || 0;

    switch (contentType.toUpperCase()) {
      case 'FEED':
      case 'IMAGE':
        periodData[periodKey].feed_engagement += engagement;
        periodData[periodKey].feed_count += 1;
        periodData[periodKey].feed_views += views;
        break;
      case 'REELS':
      case 'VIDEO':
        periodData[periodKey].reels_engagement += engagement;
        periodData[periodKey].reels_count += 1;
        periodData[periodKey].reels_views += views;
        break;
      case 'CAROUSEL_ALBUM':
        periodData[periodKey].carousel_engagement += engagement;
        periodData[periodKey].carousel_count += 1;
        periodData[periodKey].carousel_views += views;
        break;
    }
  });

  // Calculate averages
  Object.values(periodData).forEach(period => {
    if (period.feed_count > 0) {
      period.feed_engagement = (period.feed_engagement / period.feed_count).toFixed(2);
    }
    if (period.reels_count > 0) {
      period.reels_engagement = (period.reels_engagement / period.reels_count).toFixed(2);
    }
    if (period.carousel_count > 0) {
      period.carousel_engagement = (period.carousel_engagement / period.carousel_count).toFixed(2);
    }
  });

  return Object.values(periodData).sort((a, b) => {
    // Sort by date if periods are date strings
    const dateA = new Date(a.period.split(' - ')[0] || a.period);
    const dateB = new Date(b.period.split(' - ')[0] || b.period);
    return dateA - dateB;
  });
};

/**
 * Aggregate post frequency and performance correlation
 * @param {Array} mediaList - Array of media items
 * @param {string} interval - 'daily', 'weekly', or 'monthly'
 * @returns {Array} Frequency and performance data by period
 */
export const aggregatePostFrequencyPerformance = (mediaList, interval = 'weekly') => {
  if (!mediaList || mediaList.length === 0) return [];

  // Get date range for effective calendar days calculation
  const { firstDataDate, lastDataDate } = getMediaDateRange(mediaList);

  const periodData = {};

  mediaList.forEach(media => {
    if (!media.timestamp || !media.metrics) return;

    const date = new Date(media.timestamp);
    const periodKey = getPeriodKey(date, interval);

    if (!periodData[periodKey]) {
      periodData[periodKey] = {
        period: periodKey,
        post_count: 0,
        total_engagement_rate: 0,
        total_reach: 0,
        total_value: 0,
        total_views: 0,
        calendar_days: getEffectiveCalendarDays(periodKey, interval, firstDataDate, lastDataDate)
      };
    }

    periodData[periodKey].post_count += 1;
    periodData[periodKey].total_engagement_rate += media.calculated_metrics?.engagement_rate || 0;
    periodData[periodKey].total_reach += media.metrics.reach || 0;
    periodData[periodKey].total_value += media.calculated_metrics?.estimated_value_euros || 0;
    periodData[periodKey].total_views += media.metrics.views || 0;
  });

  // Calculate averages
  Object.values(periodData).forEach(period => {
    const daysForAverage = period.calendar_days || 1;

    if (period.post_count > 0) {
      period.avg_engagement_rate = (period.total_engagement_rate / period.post_count).toFixed(2);
      period.avg_reach = Math.round(period.total_reach / period.post_count);
      period.avg_daily_posts = (period.post_count / daysForAverage).toFixed(1);
    } else {
      period.avg_engagement_rate = 0;
      period.avg_reach = 0;
      period.avg_daily_posts = 0;
    }
  });

  return Object.values(periodData).sort((a, b) => {
    const dateA = new Date(a.period.split(' - ')[0] || a.period);
    const dateB = new Date(b.period.split(' - ')[0] || b.period);
    return dateA - dateB;
  });
};

/**
 * Transform media list for sparkline charts
 * @param {Array} mediaList - Array of media items
 * @param {string} metric - Metric to extract (views, engagement_rate, value)
 * @param {number} limit - Number of recent items to include
 * @returns {Array} Simple array of values for sparkline
 */
export const getMediaSparklineData = (mediaList, metric = 'engagement_rate', limit = 7) => {
  if (!mediaList || mediaList.length === 0) return [];
  
  const sortedMedia = [...mediaList]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit)
    .reverse();
  
  return sortedMedia.map(media => {
    switch (metric) {
      case 'views':
        return media.metrics?.views || 0;
      case 'engagement_rate':
        return media.calculated_metrics?.engagement_rate || 0;
      case 'value':
        return media.calculated_metrics?.estimated_value_euros || 0;
      default:
        return 0;
    }
  });
};

/**
 * Aggregate data by interval (wrapper function)
 */
export const aggregateMediaDataByInterval = (mediaList, dataType, interval) => {
  switch (dataType) {
    case 'engagement':
      const dailyEngagement = aggregateEngagementByDay(mediaList);
      return interval === 'daily' ? dailyEngagement : aggregatePeriods(dailyEngagement, interval, 'engagement');

    case 'value':
      const dailyValue = aggregateValueByContentType(mediaList);
      return interval === 'daily' ? dailyValue : aggregatePeriods(dailyValue, interval, 'value');

    case 'contentType':
      return aggregateContentTypePerformance(mediaList, interval);

    case 'frequency':
      return aggregatePostFrequencyPerformance(mediaList, interval);

    default:
      return [];
  }
};

/**
 * Aggregate daily data into weekly or monthly periods
 */
const aggregatePeriods = (dailyData, interval, dataType) => {
  if (!dailyData || dailyData.length === 0) return [];

  // Find the date range of the data
  const sortedDates = dailyData
    .map(day => new Date(day.date))
    .sort((a, b) => a - b);
  const firstDataDate = sortedDates[0];
  const lastDataDate = sortedDates[sortedDates.length - 1];

  const periodData = {};

  dailyData.forEach(day => {
    const date = new Date(day.date);
    const periodKey = getPeriodKey(date, interval);

    if (!periodData[periodKey]) {
      periodData[periodKey] = { ...day, period: periodKey, days_with_data: 0 };
      // Reset values for aggregation
      Object.keys(day).forEach(key => {
        if (typeof day[key] === 'number') {
          periodData[periodKey][key] = 0;
        }
      });
      // Set the effective calendar days for this period (accounting for partial periods)
      periodData[periodKey].calendar_days = getEffectiveCalendarDays(
        periodKey,
        interval,
        firstDataDate,
        lastDataDate
      );
    }

    // Sum up values
    Object.keys(day).forEach(key => {
      if (typeof day[key] === 'number') {
        periodData[periodKey][key] += day[key];
      }
    });

    periodData[periodKey].days_with_data += 1;
  });

  // Calculate averages where needed
  Object.values(periodData).forEach(period => {
    // Use effective calendar days for averaging
    const daysForAverage = period.calendar_days || period.days_with_data || 1;

    // Calculate average engagement rate using total posts
    if (period.post_count > 0 && period.total_engagement_rate) {
      // Average engagement rate = sum of all post engagement rates / number of posts
      // This gives a true average engagement rate across all posts in the period
      period.engagement_rate = (period.total_engagement_rate / period.post_count).toFixed(2);
    } else {
      period.engagement_rate = 0;
    }

    // For weekly/monthly, calculate average daily posts using effective calendar days
    if (daysForAverage > 0 && dataType === 'engagement') {
      period.avg_daily_posts = (period.post_count / daysForAverage).toFixed(1);
    }

    // Keep days for backward compatibility (now represents effective calendar days)
    period.days = daysForAverage;
  });

  return Object.values(periodData).sort((a, b) => {
    const dateA = new Date(a.date || a.period.split(' - ')[0]);
    const dateB = new Date(b.date || b.period.split(' - ')[0]);
    return dateA - dateB;
  });
};