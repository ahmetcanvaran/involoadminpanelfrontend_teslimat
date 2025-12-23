// Utility functions for attributing follower growth to media content

/**
 * Merge follower timeline data with media list to create attribution dataset
 * @param {Array} followerTimeline - Daily follower change data
 * @param {Array} mediaList - List of media posts with metrics
 * @returns {Array} Merged data with attribution calculations
 */
export const mergeFollowerMediaData = (followerTimeline, mediaList) => {
  if (!followerTimeline || !mediaList) return [];
  
  // Group media by date
  const mediaByDate = {};
  mediaList.forEach(media => {
    if (!media.timestamp) return;
    const date = new Date(media.timestamp).toISOString().split('T')[0];
    
    if (!mediaByDate[date]) {
      mediaByDate[date] = [];
    }
    
    mediaByDate[date].push({
      type: media.media_product_type || media.media_type || 'UNKNOWN',
      follows_generated: media.metrics?.follows_generated || 0,
      engagement_rate: media.calculated_metrics?.engagement_rate || 0,
      views: media.metrics?.views || 0,
      value: media.calculated_metrics?.estimated_value_euros || 0,
      timestamp: media.timestamp
    });
  });
  
  // Merge with follower timeline and calculate attribution
  const mergedData = followerTimeline.map(day => {
    const dayPosts = mediaByDate[day.date] || [];
    const attribution = calculateDayAttribution(day, dayPosts);
    
    return {
      date: day.date,
      follower_data: {
        new_follows: day.new_follows || 0,
        unfollows: day.unfollows || 0,
        net_change: day.change || 0,
        follower_count: day.follower_count || 0
      },
      media_data: {
        posts: dayPosts,
        total_posts: dayPosts.length
      },
      attribution
    };
  });
  
  return mergedData;
};

/**
 * Calculate follow attribution for a single day
 * @param {Object} dayData - Follower data for the day
 * @param {Array} posts - Media posts published that day
 * @returns {Object} Attribution breakdown by content type
 */
const calculateDayAttribution = (dayData, posts) => {
  const newFollows = dayData.new_follows || 0;
  
  // Initialize attribution object
  const attribution = {
    feed_follows: 0,
    reels_follows: 0,
    carousel_follows: 0,
    other_follows: 0,
    organic_follows: 0,
    total_media_follows: 0,
    attribution_confidence: 'high'
  };
  
  // If no posts, all follows are organic
  if (posts.length === 0) {
    attribution.organic_follows = newFollows;
    attribution.attribution_confidence = 'none';
    return attribution;
  }
  
  // Check for direct attribution data
  const postsWithFollows = posts.filter(p => p.follows_generated > 0);
  const totalDirectFollows = posts.reduce((sum, p) => sum + p.follows_generated, 0);
  
  if (totalDirectFollows > 0) {
    // Use direct attribution
    return distributeDirectFollows(posts, newFollows, totalDirectFollows);
  }
  
  // No direct attribution - use inference based on engagement
  return distributeByEngagement(posts, newFollows);
};

/**
 * Distribute follows when direct attribution data is available
 */
const distributeDirectFollows = (posts, newFollows, totalDirectFollows) => {
  const attribution = {
    feed_follows: 0,
    reels_follows: 0,
    carousel_follows: 0,
    other_follows: 0,
    organic_follows: 0,
    total_media_follows: 0,
    attribution_confidence: 'high'
  };
  
  // If total media follows exceed new follows, cap and distribute proportionally
  const scaleFactor = totalDirectFollows > newFollows ? 
    newFollows / totalDirectFollows : 1;
  
  posts.forEach(post => {
    const adjustedFollows = Math.round(post.follows_generated * scaleFactor);
    const typeKey = getAttributionKey(post.type);
    attribution[typeKey] += adjustedFollows;
    attribution.total_media_follows += adjustedFollows;
  });
  
  // Remaining follows are organic
  attribution.organic_follows = Math.max(0, newFollows - attribution.total_media_follows);
  
  // Adjust confidence based on scaling
  if (scaleFactor < 1) {
    attribution.attribution_confidence = 'medium';
  }
  
  return attribution;
};

/**
 * Distribute follows by engagement rate when no direct attribution
 */
const distributeByEngagement = (posts, newFollows) => {
  const attribution = {
    feed_follows: 0,
    reels_follows: 0,
    carousel_follows: 0,
    other_follows: 0,
    organic_follows: 0,
    total_media_follows: 0,
    attribution_confidence: 'low'
  };
  
  // Calculate total engagement weight
  const totalEngagement = posts.reduce((sum, p) => sum + p.engagement_rate, 0);
  
  if (totalEngagement === 0) {
    // No engagement data - distribute equally among posts
    const followsPerPost = Math.floor(newFollows / posts.length);
    posts.forEach(post => {
      const typeKey = getAttributionKey(post.type);
      attribution[typeKey] += followsPerPost;
      attribution.total_media_follows += followsPerPost;
    });
  } else {
    // Distribute based on engagement rate proportion
    // Assume 70% of follows come from media, 30% organic (adjustable)
    const mediaAttributionRate = 0.7;
    const mediaFollows = Math.round(newFollows * mediaAttributionRate);
    
    posts.forEach(post => {
      const engagementShare = post.engagement_rate / totalEngagement;
      const postFollows = Math.round(mediaFollows * engagementShare);
      const typeKey = getAttributionKey(post.type);
      attribution[typeKey] += postFollows;
      attribution.total_media_follows += postFollows;
    });
  }
  
  // Remaining follows are organic
  attribution.organic_follows = Math.max(0, newFollows - attribution.total_media_follows);
  
  return attribution;
};

/**
 * Get attribution key for content type
 */
const getAttributionKey = (type) => {
  const upperType = type?.toUpperCase();
  switch (upperType) {
    case 'FEED':
    case 'IMAGE':
      return 'feed_follows';
    case 'REELS':
    case 'VIDEO':
      return 'reels_follows';
    case 'CAROUSEL_ALBUM':
      return 'carousel_follows';
    default:
      return 'other_follows';
  }
};

/**
 * Aggregate attribution data by interval (daily, weekly, monthly)
 */
export const aggregateAttributionByInterval = (mergedData, interval = 'daily') => {
  if (!mergedData || mergedData.length === 0) return [];
  
  if (interval === 'daily') {
    // Transform for chart display
    return mergedData.map(day => ({
      date: day.date,
      ...day.attribution,
      ...day.follower_data,
      post_count: day.media_data.total_posts
    }));
  }
  
  // Group by period for weekly/monthly
  const periodData = {};
  
  mergedData.forEach(day => {
    const date = new Date(day.date);
    const periodKey = getPeriodKey(date, interval);
    
    if (!periodData[periodKey]) {
      periodData[periodKey] = {
        period: periodKey,
        feed_follows: 0,
        reels_follows: 0,
        carousel_follows: 0,
        other_follows: 0,
        organic_follows: 0,
        total_media_follows: 0,
        new_follows: 0,
        unfollows: 0,
        net_change: 0,
        post_count: 0,
        days: 0
      };
    }
    
    // Sum up values
    periodData[periodKey].feed_follows += day.attribution.feed_follows;
    periodData[periodKey].reels_follows += day.attribution.reels_follows;
    periodData[periodKey].carousel_follows += day.attribution.carousel_follows;
    periodData[periodKey].other_follows += day.attribution.other_follows;
    periodData[periodKey].organic_follows += day.attribution.organic_follows;
    periodData[periodKey].total_media_follows += day.attribution.total_media_follows;
    periodData[periodKey].new_follows += day.follower_data.new_follows;
    periodData[periodKey].unfollows += day.follower_data.unfollows;
    periodData[periodKey].net_change += day.follower_data.net_change;
    periodData[periodKey].post_count += day.media_data.total_posts;
    periodData[periodKey].days += 1;
  });
  
  return Object.values(periodData).sort((a, b) => {
    const dateA = new Date(a.period.split(' - ')[0] || a.period);
    const dateB = new Date(b.period.split(' - ')[0] || b.period);
    return dateA - dateB;
  });
};

/**
 * Calculate attribution percentages for stacked percentage chart
 */
export const calculateAttributionPercentages = (attributionData) => {
  return attributionData.map(period => {
    const total = period.new_follows || 1; // Avoid division by zero
    
    return {
      date: period.date || period.period,
      feed_pct: ((period.feed_follows / total) * 100).toFixed(1),
      reels_pct: ((period.reels_follows / total) * 100).toFixed(1),
      carousel_pct: ((period.carousel_follows / total) * 100).toFixed(1),
      organic_pct: ((period.organic_follows / total) * 100).toFixed(1),
      total_follows: total
    };
  });
};

/**
 * Calculate summary statistics for attribution
 */
export const calculateAttributionSummary = (attributionData) => {
  if (!attributionData || attributionData.length === 0) {
    return {
      totals: {
        feed: 0,
        reels: 0,
        carousel: 0,
        organic: 0,
        total: 0
      },
      percentages: {
        feed: 0,
        reels: 0,
        carousel: 0,
        organic: 0,
        media_attribution_rate: 0
      },
      effectiveness: {
        feed_per_post: 0,
        reels_per_post: 0,
        carousel_per_post: 0
      }
    };
  }
  
  // Calculate totals
  const totals = attributionData.reduce((acc, period) => {
    acc.feed += period.feed_follows || 0;
    acc.reels += period.reels_follows || 0;
    acc.carousel += period.carousel_follows || 0;
    acc.organic += period.organic_follows || 0;
    acc.total += period.new_follows || 0;
    acc.post_counts.feed += period.feed_posts || 0;
    acc.post_counts.reels += period.reels_posts || 0;
    acc.post_counts.carousel += period.carousel_posts || 0;
    return acc;
  }, {
    feed: 0,
    reels: 0,
    carousel: 0,
    organic: 0,
    total: 0,
    post_counts: { feed: 0, reels: 0, carousel: 0 }
  });
  
  // Calculate percentages
  const percentages = {
    feed: totals.total > 0 ? ((totals.feed / totals.total) * 100).toFixed(1) : 0,
    reels: totals.total > 0 ? ((totals.reels / totals.total) * 100).toFixed(1) : 0,
    carousel: totals.total > 0 ? ((totals.carousel / totals.total) * 100).toFixed(1) : 0,
    organic: totals.total > 0 ? ((totals.organic / totals.total) * 100).toFixed(1) : 0,
    media_attribution_rate: totals.total > 0 ? 
      (((totals.feed + totals.reels + totals.carousel) / totals.total) * 100).toFixed(1) : 0
  };
  
  // Calculate effectiveness (follows per post)
  const effectiveness = {
    feed_per_post: totals.post_counts.feed > 0 ? 
      (totals.feed / totals.post_counts.feed).toFixed(1) : 0,
    reels_per_post: totals.post_counts.reels > 0 ? 
      (totals.reels / totals.post_counts.reels).toFixed(1) : 0,
    carousel_per_post: totals.post_counts.carousel > 0 ? 
      (totals.carousel / totals.post_counts.carousel).toFixed(1) : 0
  };
  
  return {
    totals,
    percentages,
    effectiveness
  };
};

/**
 * Get period key based on date and interval
 */
const getPeriodKey = (date, interval) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  switch (interval) {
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
 * Format date for display
 */
const formatDateShort = (date) => {
  const d = new Date(date);
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${day}/${month}`;
};