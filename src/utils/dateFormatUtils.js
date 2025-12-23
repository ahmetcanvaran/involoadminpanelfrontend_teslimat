/**
 * Date formatting utilities for converting UTC timestamps to local timezone
 * All backend timestamps are assumed to be in UTC format
 */

/**
 * Parses a UTC timestamp string and returns a Date object in local timezone
 * Handles various date formats from the API
 * @param {string|Date} dateString - UTC timestamp string or Date object
 * @returns {Date|null} - Date object in local timezone or null if invalid
 */
export const parseUTCDate = (dateString) => {
  if (!dateString) return null;

  try {
    // If already a Date object, return it
    if (dateString instanceof Date) {
      return dateString;
    }

    // Handle format like "2024-07-07 20:52:15" or "2024-07-07"
    if (typeof dateString === 'string') {
      // Replace space with 'T' to make it ISO-compliant
      // If no timezone info, assume UTC by adding 'Z'
      let isoString = dateString.replace(' ', 'T');
      if (!isoString.includes('Z') && !isoString.includes('+')) {
        isoString += 'Z'; // Explicitly mark as UTC
      }
      const date = new Date(isoString);

      // Check if date is valid
      if (isNaN(date.getTime())) {
        return null;
      }

      return date;
    }

    return new Date(dateString);
  } catch (error) {
    console.warn('Date parsing error:', error, 'for date:', dateString);
    return null;
  }
};

/**
 * Formats a UTC date string to local date (DD-MM-YYYY)
 * @param {string|Date} dateString - UTC timestamp
 * @returns {string} - Formatted date string or 'N/A'
 */
export const formatDate = (dateString) => {
  const date = parseUTCDate(dateString);
  if (!date) return 'N/A';

  // Format as DD-MM-YYYY in local timezone
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

/**
 * Formats a UTC date string to local date and time (DD-MM-YYYY HH:MM)
 * @param {string|Date} dateString - UTC timestamp
 * @returns {string} - Formatted date-time string or 'N/A'
 */
export const formatDateTime = (dateString) => {
  const date = parseUTCDate(dateString);
  if (!date) return 'N/A';

  // Format as DD-MM-YYYY HH:MM in local timezone
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${day}-${month}-${year} ${hours}:${minutes}`;
};

/**
 * Formats a UTC date string to short local date (DD-MM)
 * @param {string|Date} dateString - UTC timestamp
 * @returns {string} - Formatted short date string or 'N/A'
 */
export const formatDateShort = (dateString) => {
  const date = parseUTCDate(dateString);
  if (!date) return 'N/A';

  // Format as DD-MM for compact display
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${day}-${month}`;
};

/**
 * Formats a UTC date string to full local date and time with seconds
 * @param {string|Date} dateString - UTC timestamp
 * @returns {string} - Formatted date-time string or 'N/A'
 */
export const formatDateTimeFull = (dateString) => {
  const date = parseUTCDate(dateString);
  if (!date) return 'N/A';

  // Format as DD-MM-YYYY HH:MM:SS in local timezone
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
};

/**
 * Formats a UTC date string using browser's locale settings
 * @param {string|Date} dateString - UTC timestamp
 * @param {string} locale - Locale string (default: browser's locale)
 * @returns {string} - Formatted date string or 'N/A'
 */
export const formatDateLocale = (dateString, locale = undefined) => {
  const date = parseUTCDate(dateString);
  if (!date) return 'N/A';

  return date.toLocaleDateString(locale);
};

/**
 * Formats a UTC date string to local date and time using browser's locale settings
 * @param {string|Date} dateString - UTC timestamp
 * @param {string} locale - Locale string (default: browser's locale)
 * @returns {string} - Formatted date-time string or 'N/A'
 */
export const formatDateTimeLocale = (dateString, locale = undefined) => {
  const date = parseUTCDate(dateString);
  if (!date) return 'N/A';

  return date.toLocaleString(locale);
};

/**
 * Gets a relative time string (e.g., "2 hours ago", "3 days ago")
 * @param {string|Date} dateString - UTC timestamp
 * @returns {string} - Relative time string or 'N/A'
 */
export const formatRelativeTime = (dateString) => {
  const date = parseUTCDate(dateString);
  if (!date) return 'N/A';

  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);
  const diffYear = Math.floor(diffDay / 365);

  if (diffSec < 60) return `${diffSec} second${diffSec !== 1 ? 's' : ''} ago`;
  if (diffMin < 60) return `${diffMin} minute${diffMin !== 1 ? 's' : ''} ago`;
  if (diffHour < 24) return `${diffHour} hour${diffHour !== 1 ? 's' : ''} ago`;
  if (diffDay < 7) return `${diffDay} day${diffDay !== 1 ? 's' : ''} ago`;
  if (diffWeek < 4) return `${diffWeek} week${diffWeek !== 1 ? 's' : ''} ago`;
  if (diffMonth < 12) return `${diffMonth} month${diffMonth !== 1 ? 's' : ''} ago`;
  return `${diffYear} year${diffYear !== 1 ? 's' : ''} ago`;
};
