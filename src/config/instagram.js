import * as jose from 'jose';

/*
export const INSTRAGRAM_CONFIG = {
  instagramAppId: '1299020041847131',
  redirectUri: 'https://api2.involo.co/api/instagram/redirect',
  scope: 'instagram_business_basic,instagram_business_manage_insights',
  apiVersion: 'v22.0'
}

*/
// Instagram OAuth Configuration

export const INSTAGRAM_CONFIG = {
  instagramAppId: '1006361041474943',
  redirectUri: 'https://instapi.ahmetcanvaran.com/api/instagram/redirect',
  scope: 'instagram_business_basic,instagram_business_manage_insights',
  apiVersion: 'v22.0'
};


// JWT State Secret - matches backend configuration
const JWT_STATE_SECRET = 'wzHJmt57OkHBaCgqzU6lU9C6k9yFqp/6a7/KByN+jko=';

// Build Instagram OAuth URL
export const buildInstagramOAuthUrl = (state) => {
  const params = new URLSearchParams({
    client_id: INSTAGRAM_CONFIG.instagramAppId,
    redirect_uri: INSTAGRAM_CONFIG.redirectUri,
    response_type: 'code',
    scope: INSTAGRAM_CONFIG.scope,
    force_reauth: 'true'
  });

  // Add state parameter for CSRF protection
  if (state) {
    params.append('state', state);
  }

  return `https://www.instagram.com/oauth/authorize?${params.toString()}`;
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
      platform: 'instagram',
      device_type: 'web'
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('10m')
      .sign(secret);

    return jwt;
  } catch (error) {
    console.error('Error generating state token:', error);
    throw new Error('Failed to generate state token');
  }
};

// Generate random state for fallback (if JWT fails)
export const generateRandomState = () => {
  return Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
};

// Parse OAuth callback parameters
export const parseOAuthCallback = (urlParams) => {
  const code = urlParams.get('code');
  const error = urlParams.get('error');
  const errorDescription = urlParams.get('error_description');
  const state = urlParams.get('state');

  if (error) {
    return {
      success: false,
      error,
      errorDescription,
      state
    };
  }

  if (code) {
    return {
      success: true,
      code,
      state
    };
  }

  return {
    success: false,
    error: 'no_code',
    errorDescription: 'No authorization code received'
  };
};