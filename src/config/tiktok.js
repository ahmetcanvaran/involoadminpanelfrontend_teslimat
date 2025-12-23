import * as jose from 'jose';

// TikTok OAuth Configuration
export const TIKTOK_CONFIG = {
  clientKey: '7535282031643590673',
  redirectUri: 'https://instapi.ahmetcanvaran.com/api/tiktok/redirect',
  scope: [
    'user.info.basic',
    'biz.creator.info',
    'biz.creator.insights',
    'video.list',
    'tcm.order.update',
    'tto.campaign.link',
    'user.info.username',
    'user.info.stats',
    'user.info.profile',
    'user.account.type',
    'user.insights',
    'video.insights',
    'comment.list',
    'comment.list.manage',
    'video.publish',
    'video.upload',
    'biz.spark.auth',
    'discovery.search.words'
  ].join(','),
  apiVersion: 'v2'
};

// JWT State Secret - matches backend configuration
const JWT_STATE_SECRET = 'wzHJmt57OkHBaCgqzU6lU9C6k9yFqp/6a7/KByN+jko=';

// Build TikTok OAuth URL
export const buildTikTokOAuthUrl = (state) => {
  const params = new URLSearchParams({
    client_key: TIKTOK_CONFIG.clientKey,
    redirect_uri: TIKTOK_CONFIG.redirectUri,
    response_type: 'code',
    scope: TIKTOK_CONFIG.scope
  });

  // Add state parameter for CSRF protection
  if (state) {
    params.append('state', state);
  }

  return `https://www.tiktok.com/v2/auth/authorize?${params.toString()}`;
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
      platform: 'tiktok',
      device_type: 'web'
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('10m')
      .sign(secret);

    return jwt;
  } catch (error) {
    console.error('Error generating TikTok state token:', error);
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
