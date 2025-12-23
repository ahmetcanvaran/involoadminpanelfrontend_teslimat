import * as jose from 'jose';

// YouTube OAuth Configuration (via Google OAuth)
export const YOUTUBE_CONFIG = {
  googleClientId: '455657541539-ipf8aadgofl3c4b4elr2tka1mo3qgdjq.apps.googleusercontent.com',
  redirectUri: 'https://instapi.ahmetcanvaran.com/api/youtube/redirect',
  scope: [
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/youtube.force-ssl',
    'https://www.googleapis.com/auth/yt-analytics.readonly',
    'https://www.googleapis.com/auth/yt-analytics-monetary.readonly'
  ].join(' '),  // Space-separated for Google OAuth
  accessType: 'offline',
  prompt: 'consent'
};

// JWT State Secret - matches backend configuration
const JWT_STATE_SECRET = 'wzHJmt57OkHBaCgqzU6lU9C6k9yFqp/6a7/KByN+jko=';

// Build YouTube OAuth URL (Google OAuth)
export const buildYouTubeOAuthUrl = (state) => {
  const params = new URLSearchParams({
    client_id: YOUTUBE_CONFIG.googleClientId,
    redirect_uri: YOUTUBE_CONFIG.redirectUri,
    response_type: 'code',
    scope: YOUTUBE_CONFIG.scope,
    access_type: YOUTUBE_CONFIG.accessType,
    prompt: YOUTUBE_CONFIG.prompt
  });

  // Add state parameter for CSRF protection
  if (state) {
    params.append('state', state);
  }

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
};

// Generate JWT state token that matches backend expectations
export const generateStateToken = async (userId) => {
  if (!userId) {
    throw new Error('User ID is required to generate state token');
  }

  try {
    // Convert base64 secret to Uint8Array
    const secret = new TextEncoder().encode(JWT_STATE_SECRET);

    // Create the JWT with jose
    const jwt = await new jose.SignJWT({
      user_id: userId,
      platform: 'youtube',
      device_type: 'web'
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('10m')
      .sign(secret);

    return jwt;
  } catch (error) {
    console.error('Error generating YouTube state token:', error);
    throw new Error('Failed to generate state token');
  }
};

// Generate random state for fallback (if JWT fails)
export const generateRandomState = () => {
  return Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
};
