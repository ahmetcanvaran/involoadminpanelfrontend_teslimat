# Date Formatting Utilities

## Overview
All timestamps from the backend API are in **UTC format**. This utility module (`dateFormatUtils.js`) provides centralized functions to automatically convert UTC timestamps to the user's local timezone.

## Why Use These Utilities?
- **Automatic UTC to Local conversion**: Handles timezone conversion automatically
- **Consistent formatting**: Ensures dates are displayed consistently across the app
- **Error handling**: Gracefully handles invalid dates
- **Multiple formats**: Provides various formatting options for different use cases

## Available Functions

### `formatDate(dateString)`
Formats a UTC timestamp to local date.
- **Format**: `DD-MM-YYYY`
- **Example**: `25-11-2024`

```javascript
import { formatDate } from '../utils/dateFormatUtils';
const date = formatDate('2024-11-25T14:30:00Z'); // "25-11-2024"
```

### `formatDateTime(dateString)`
Formats a UTC timestamp to local date and time.
- **Format**: `DD-MM-YYYY HH:MM`
- **Example**: `25-11-2024 15:30`

```javascript
import { formatDateTime } from '../utils/dateFormatUtils';
const dateTime = formatDateTime('2024-11-25T14:30:00Z'); // "25-11-2024 15:30" (if you're in CET)
```

### `formatDateShort(dateString)`
Formats a UTC timestamp to short local date (no year).
- **Format**: `DD-MM`
- **Example**: `25-11`

```javascript
import { formatDateShort } from '../utils/dateFormatUtils';
const shortDate = formatDateShort('2024-11-25T14:30:00Z'); // "25-11"
```

### `formatDateTimeFull(dateString)`
Formats a UTC timestamp to local date and time with seconds.
- **Format**: `DD-MM-YYYY HH:MM:SS`
- **Example**: `25-11-2024 15:30:45`

```javascript
import { formatDateTimeFull } from '../utils/dateFormatUtils';
const fullDateTime = formatDateTimeFull('2024-11-25T14:30:45Z'); // "25-11-2024 15:30:45"
```

### `formatDateLocale(dateString, locale)`
Formats a UTC timestamp using browser's locale settings (date only).
- **Format**: Depends on locale
- **Example**: `11/25/2024` (US), `25/11/2024` (UK)

```javascript
import { formatDateLocale } from '../utils/dateFormatUtils';
const localDate = formatDateLocale('2024-11-25T14:30:00Z'); // Uses browser locale
const usDate = formatDateLocale('2024-11-25T14:30:00Z', 'en-US'); // "11/25/2024"
```

### `formatDateTimeLocale(dateString, locale)`
Formats a UTC timestamp using browser's locale settings (date and time).
- **Format**: Depends on locale
- **Example**: `11/25/2024, 3:30 PM` (US)

```javascript
import { formatDateTimeLocale } from '../utils/dateFormatUtils';
const localDateTime = formatDateTimeLocale('2024-11-25T14:30:00Z', 'en-US');
```

### `formatRelativeTime(dateString)`
Returns a relative time string (e.g., "2 hours ago").
- **Format**: Human-readable relative time
- **Example**: `2 hours ago`, `3 days ago`

```javascript
import { formatRelativeTime } from '../utils/dateFormatUtils';
const relative = formatRelativeTime('2024-11-25T12:30:00Z'); // "2 hours ago"
```

## How It Works

### UTC Conversion
All functions use the internal `parseUTCDate()` helper which:
1. Takes a UTC timestamp string (e.g., `"2024-07-07 20:52:15"` or `"2024-07-07T20:52:15Z"`)
2. Ensures it's marked as UTC by appending `Z` if missing
3. Creates a JavaScript `Date` object (which automatically converts to local timezone)
4. Returns the Date object ready for formatting

### Supported Input Formats
- ISO 8601: `"2024-11-25T14:30:00Z"`
- SQL format: `"2024-11-25 14:30:00"`
- Date only: `"2024-11-25"`
- Date objects: `new Date()`

## Migration from Old Code

### Before (Local functions)
```javascript
const formatDate = (dateString) => {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};
```

### After (Centralized utility)
```javascript
import { formatDate } from '../utils/dateFormatUtils';
// Use directly
const formatted = formatDate(dateString);
```

## Usage in Components

### Example: Media Table
```javascript
import { formatDateTime } from '../utils/dateFormatUtils';

const MediaTable = ({ media }) => (
  <Table>
    <tbody>
      {media.map(item => (
        <tr key={item.id}>
          <td>{formatDateTime(item.timestamp)}</td>
        </tr>
      ))}
    </tbody>
  </Table>
);
```

## Best Practices

1. **Always import from centralized utilities**
   ```javascript
   import { formatDate, formatDateTime } from '../utils/dateFormatUtils';
   ```

2. **Don't create local date formatting functions**
   - Use the centralized utilities instead
   - This ensures consistency and proper UTC handling

3. **Choose the right format for your use case**
   - Tables: `formatDateTime()` or `formatDate()`
   - Compact views: `formatDateShort()`
   - User-friendly: `formatRelativeTime()`
   - Locale-specific: `formatDateLocale()` or `formatDateTimeLocale()`

4. **Trust the automatic conversion**
   - The utilities handle UTC → local conversion automatically
   - You don't need to manually convert timezones

## Already Updated Files
- ✅ `src/pages/InstagramAnalysisResult.jsx`
- ✅ `src/pages/InstagramMediaResult.jsx`
- ✅ `src/utils/dateFormatUtils.js`

## Files That May Need Updates
If you encounter date formatting in these files, consider using the centralized utilities:
- User management pages
- Dashboard components
- Other analysis result pages
- Chart components with date axes
