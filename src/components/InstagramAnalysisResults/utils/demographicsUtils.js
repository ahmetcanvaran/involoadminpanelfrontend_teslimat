/**
 * Demographics Data Utilities
 *
 * Provides functions to normalize and transform demographics data from the API
 * to support both old and new data structures.
 */

/**
 * Calculate total from data object values
 * @param {Object} dataObject - Object with key-value pairs where values are numbers
 * @returns {number} - Sum of all values
 */
export const calculateTotal = (dataObject) => {
  if (!dataObject || typeof dataObject !== 'object') return 0;

  return Object.values(dataObject).reduce((sum, value) => {
    const numValue = parseFloat(value) || 0;
    return sum + numValue;
  }, 0);
};

/**
 * Normalize demographics data to standard format
 * Handles both old format {data: {...}, total: number} and new format {key: value, ...}
 *
 * @param {Object} demographicData - Raw demographic data from API
 * @returns {Object|null} - Normalized data in format {data: {...}, total: number}
 */
export const normalizeDemographicsData = (demographicData) => {
  if (!demographicData || typeof demographicData !== 'object') return null;

  // Check if it's already in the expected format (has 'data' and 'total' properties)
  if (demographicData.data && typeof demographicData.total === 'number') {
    return demographicData;
  }

  // New API format: flat object with direct key-value pairs
  // Transform to expected format
  const data = { ...demographicData };
  const total = calculateTotal(data);

  return {
    data,
    total
  };
};

/**
 * Normalize entire demographics object with multiple categories
 * @param {Object} demographics - Full demographics object from API
 * @returns {Object} - Normalized demographics with all categories
 */
export const normalizeDemographicsObject = (demographics) => {
  if (!demographics || typeof demographics !== 'object') return null;

  const normalized = {};

  // Process each demographic category (age, gender, city, country)
  Object.keys(demographics).forEach(key => {
    normalized[key] = normalizeDemographicsData(demographics[key]);
  });

  return normalized;
};

/**
 * Process complete demographics data for all audience types
 * @param {Object} rawDemographics - Raw demographics from API
 * @returns {Object} - Processed demographics with normalized data for each audience type
 */
export const processAllDemographics = (rawDemographics) => {
  if (!rawDemographics || typeof rawDemographics !== 'object') return null;

  const processed = {};

  // Process follower demographics
  if (rawDemographics.follower_demographics) {
    processed.follower_demographics = normalizeDemographicsObject(
      rawDemographics.follower_demographics
    );
  }

  // Process reached audience demographics
  if (rawDemographics.reached_audience_demographics) {
    processed.reached_audience_demographics = normalizeDemographicsObject(
      rawDemographics.reached_audience_demographics
    );
  }

  // Process engaged audience demographics
  if (rawDemographics.engaged_audience_demographics) {
    processed.engaged_audience_demographics = normalizeDemographicsObject(
      rawDemographics.engaged_audience_demographics
    );
  }

  return processed;
};

/**
 * Check if demographics data is empty or has no meaningful data
 * @param {Object} demographicData - Demographic data to check
 * @returns {boolean} - True if empty or no data
 */
export const isDemographicsEmpty = (demographicData) => {
  if (!demographicData) return true;

  const normalized = normalizeDemographicsData(demographicData);
  if (!normalized || !normalized.data) return true;

  // Check if total is 0 or if data object is empty
  return normalized.total === 0 || Object.keys(normalized.data).length === 0;
};

/**
 * Check if an entire demographics category (follower/reached/engaged) is empty
 * @param {Object} demographicsCategory - Category to check (e.g., follower_demographics)
 * @returns {boolean} - True if empty
 */
export const isDemographicsCategoryEmpty = (demographicsCategory) => {
  if (!demographicsCategory || typeof demographicsCategory !== 'object') return true;

  // Check if at least one sub-category (age, gender, city, country) has data
  const hasData = Object.values(demographicsCategory).some(subCategory => {
    return !isDemographicsEmpty(subCategory);
  });

  return !hasData;
};

/**
 * Get available audience types from demographics data
 * @param {Object} demographics - Full demographics object
 * @returns {Array} - Array of available audience types
 */
export const getAvailableAudienceTypes = (demographics) => {
  if (!demographics) return [];

  const types = [];

  if (demographics.follower_demographics &&
      !isDemographicsCategoryEmpty(demographics.follower_demographics)) {
    types.push('follower');
  }

  if (demographics.reached_audience_demographics &&
      !isDemographicsCategoryEmpty(demographics.reached_audience_demographics)) {
    types.push('reached');
  }

  if (demographics.engaged_audience_demographics &&
      !isDemographicsCategoryEmpty(demographics.engaged_audience_demographics)) {
    types.push('engaged');
  }

  return types;
};

/**
 * Sort location data by count in descending order
 * @param {Object} locationData - Location data object
 * @param {number} limit - Maximum number of items to return (default: 10)
 * @returns {Array} - Sorted array of location objects
 */
export const sortLocationData = (locationData, limit = 10) => {
  const normalized = normalizeDemographicsData(locationData);
  if (!normalized || !normalized.data) return [];

  return Object.entries(normalized.data)
    .map(([location, count]) => ({
      location,
      count: parseFloat(count) || 0
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
};

/**
 * Calculate percentage from value and total
 * @param {number} value - Value to calculate percentage for
 * @param {number} total - Total to calculate against
 * @returns {number} - Percentage value (0-100)
 */
export const calculatePercentage = (value, total) => {
  if (!total || total === 0) return 0;
  return (value / total) * 100;
};

/**
 * Get display label for gender codes
 * @param {string} genderCode - Gender code (M, F, U)
 * @returns {string} - Display label
 */
export const getGenderLabel = (genderCode) => {
  const labels = {
    'M': 'Male',
    'F': 'Female',
    'U': 'Unknown'
  };
  return labels[genderCode] || genderCode;
};

/**
 * Get Bootstrap variant for gender visualization
 * @param {string} genderCode - Gender code (M, F, U)
 * @returns {string} - Bootstrap variant name
 */
export const getGenderVariant = (genderCode) => {
  const variants = {
    'M': 'primary',
    'F': 'danger',
    'U': 'secondary'
  };
  return variants[genderCode] || 'info';
};
