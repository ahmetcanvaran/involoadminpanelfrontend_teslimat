import axios from 'axios';

// Utility function to generate device ID
const getDeviceId = () => {
  let deviceId = localStorage.getItem('device_id');
  if (!deviceId) {
    deviceId = `web-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('device_id', deviceId);
  }
  return deviceId;
};

// Device information
const getDeviceInfo = () => ({
  device_id: getDeviceId(),
  device_type: 'web',
  device_name: navigator.userAgent.substring(0, 100) // Limit length
});

// Create axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://instapi.ahmetcanvaran.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token and device info
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add device info headers for certain endpoints
    if (config.url?.includes('/auth/')) {
      config.headers['X-Device-ID'] = getDeviceId();
      config.headers['X-Device-Name'] = navigator.userAgent.substring(0, 100);
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const deviceInfo = getDeviceInfo();
        const response = await axios.post(
          `${import.meta.env.VITE_API_URL || 'https://instapi.ahmetcanvaran.com/api'}/auth/refresh`,
          { 
            refresh_token: refreshToken,
            ...deviceInfo
          }
        );

        const { access_token, refresh_token: newRefreshToken } = response.data.data;
        
        localStorage.setItem('access_token', access_token);
        localStorage.setItem('refresh_token', newRefreshToken);

        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('device_id');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Temporary URLs API functions
export const temporaryUrlsAPI = {
  // Submit URL for review
  submitUrl: async (data) => {
    const response = await api.post('/temporary-urls/submit', data);
    return response.data;
  },

  // Get my submissions
  getMySubmissions: async (status = null) => {
    const params = status ? { status } : {};
    const response = await api.get('/temporary-urls/my-submissions', { params });
    return response.data;
  },

  // Get my statistics
  getMyStats: async () => {
    const response = await api.get('/temporary-urls/my-stats');
    return response.data;
  },

  // Get pending reviews (admin only)
  getPendingReviews: async (limit = 50) => {
    const response = await api.get('/temporary-urls/pending', { params: { limit } });
    return response.data;
  },

  // Get pending reviews with pagination (admin only)
  getPendingReviewsPaginated: async (params = {}) => {
    const response = await api.get('/temporary-urls/pending', { params });
    return response.data;
  },

  // Review URL (admin only)
  reviewUrl: async (tempUrlId, reviewData) => {
    const response = await api.post(`/temporary-urls/${tempUrlId}/review`, reviewData);
    return response.data;
  },

  // Batch review URLs (admin only)
  batchReviewUrls: async (reviewData) => {
    const response = await api.post('/temporary-urls/batch-review', reviewData);
    return response.data;
  },

  // Get overall statistics (admin only)
  getStatistics: async () => {
    const response = await api.get('/temporary-urls/statistics');
    return response.data;
  },

  // Get user submissions (admin only)
  getUserSubmissions: async (userId, status = null) => {
    const params = status ? { status } : {};
    const response = await api.get(`/temporary-urls/user/${userId}/submissions`, { params });
    return response.data;
  },

  // Get submission details
  getSubmissionDetails: async (tempUrlId) => {
    const response = await api.get(`/temporary-urls/${tempUrlId}`);
    return response.data;
  },

  // Get categories
  getCategories: async () => {
    const response = await api.get('/temporary-urls/categories');
    return response.data;
  },

  // Check multiple URLs
  checkUrls: async (urlsText) => {
    const response = await api.post('/temporary-urls/check-temporary-urls', { 
      urls_text: urlsText 
    });
    return response.data;
  },

  // Submit multiple URLs with same category
  submitMultipleUrls: async (data) => {
    const response = await api.post('/temporary-urls/submit-multiple-urls', data);
    return response.data;
  },

  // Submit in bulk with individual categories
  submitInBulk: async (data) => {
    const response = await api.post('/temporary-urls/submit-in-bulk', data);
    return response.data;
  },
  // Get pending category counts
  getPendingCategoryCounts: async () => {
    const response = await api.get('/temporary-urls/pending-category-counts');
    return response.data;
  },

  // Get pending category counts by labeler
  getPendingCategoryCountsByLabeler: async (labelerId) => {
    const response = await api.get(`/temporary-urls/pending-category-counts/${labelerId}`);
    return response.data;
  },
  
  filterByStatus: async (status, params = {}) => {
    const response = await api.get('/temporary-urls/filter-by-status', { 
      params: { 
        status, 
        ...params 
      } 
    });
    return response.data;
  },
  editUrlCategory: async (tempUrlId, data) => {
    const response = await api.patch(`/temporary-urls/${tempUrlId}/category`, data);
    return response.data;
  },
  getRandomUrlsByLabeler: async (labelerId, params = {}) => {
    const response = await api.get(`/temporary-urls/random-urls-by/${labelerId}`, { params });
    return response.data;
  },

  // Health check
  healthCheck: async () => {
    const response = await api.get('/temporary-urls/health');
    return response.data;
  }
};

// Dataset API functions
export const datasetAPI = {
  // Get dataset metadata (full with users)
  getMetadata: async () => {
    const response = await api.get('/dataset/metadata');
    return response.data.data;
  },

  // Get dataset metadata details (without users)
  getMetadataDetails: async () => {
    const response = await api.get('/dataset/metadata-details');
    return response.data.data;
  },

  // Get dataset users with pagination
  getMetadataUsers: async (params = {}) => {
    const response = await api.get('/dataset/metadata-users', { params });
    return response.data.data;
  },

  // Get batch info for a specific batch
  getBatchInfo: async (batchId) => {
    const response = await api.get(`/dataset/batch-info/${batchId}`);
    return response.data.data;
  },

  // Get batch users with pagination
  getBatchUsers: async (batchId, page = 1, perPage = 10) => {
    const response = await api.get(`/dataset/batch-info/${batchId}`, {
      params: { page, per_page: perPage }
    });
    return response.data;
  },

  // Get all batches information (fetches each batch individually)
  getBatches: async (batchIds = []) => {
    try {
      // If no batch IDs provided, return empty
      if (!batchIds || batchIds.length === 0) {
        return { batches: [], total_batches: 0 };
      }

      // Fetch batch info for each batch ID
      const batchPromises = batchIds.map(batchId => 
        datasetAPI.getBatchInfo(batchId).catch(err => {
          console.warn(`Failed to fetch batch ${batchId}:`, err);
          return null;
        })
      );

      const batchResults = await Promise.all(batchPromises);
      
      // Filter out failed requests
      const batches = batchResults.filter(batch => batch !== null);

      return { 
        batches, 
        total_batches: batches.length 
      };
    } catch (error) {
      console.error('Error fetching batches:', error);
      return { batches: [], total_batches: 0 };
    }
  },

  // Get categories and statistics
  getCategories: async () => {
    const response = await api.get('/dataset/get-categories');
    return response.data.data;
  },

  // Get label mappings
  getLabelMappings: async () => {
    const response = await api.get('/dataset/get-label-mappings');
    return response.data.data;
  },

  // Create label mappings (without saving)
  createLabelMappings: async () => {
    const response = await api.post('/dataset/create-label-mappings');
    return response.data.data;
  },

  // Validate label mappings
  validateLabelMappings: async (labels) => {
    const response = await api.post('/dataset/validate-label-mappings', { labels });
    return response.data.data;
  },

  // Generate and save label mappings
  generateLabelMappings: async () => {
    const response = await api.post('/dataset/generate-label-mappings');
    return response.data.data;
  },

  // Add user to dataset
  addUser: async (userData) => {
    const response = await api.post('/dataset/add-user', userData);
    return response.data.data;
  },

  // Delete user from dataset
  deleteUser: async (ig_url) => {
    const response = await api.post('/dataset/delete-user', { ig_url });
    return response.data.data;
  },

  // Download users
  downloadUsers: async (numberUsers = null) => {
    const params = numberUsers ? { number_of_users: numberUsers } : {};
    const response = await api.post('/dataset/download-users', params);
    return response.data.data;
  },

  // Get download state
  getDownloadState: async () => {
    const response = await api.get('/dataset/download-state');
    return response.data.data;
  },

  // Get next users to download
  getNextToDownload: async (numberUsers = null) => {
    const params = numberUsers ? { number_of_users: numberUsers } : {};
    const response = await api.post('/dataset/next-to-download', params);
    return response.data.data;
  },
  
  // Start test download
  startTestDownload: async (igUrl) => {
    const response = await api.post('/dataset/start-test-download', { ig_url: igUrl });
    // Return the full response.data which contains status, message, and data fields
    return response.data;
  },
  
  // Get test download results
  getTestDownloadResults: async () => {
    const response = await api.get('/dataset/test-download-results');
    // Return the full response.data which contains status, message, and data fields
    return response.data;
  },
  
  // Validate category change
  validateCategoryChange: async (oldCategory, newCategory) => {
    const response = await api.post('/dataset/validate-category-change', {
      old_category: oldCategory,
      new_category: newCategory
    });
    return response.data.data;
  },

  // Apply category change
  applyCategoryChange: async (oldCategory, newCategory) => {
    const response = await api.post('/dataset/apply-category-change', {
      old_category: oldCategory,
      new_category: newCategory
    });
    return response.data.data;
  },

  // Get category statistics
  getCategoryStatistics: async (categoryName) => {
    const response = await api.get(`/dataset/category-statistics/${encodeURIComponent(categoryName)}`);
    return response.data.data;
  },
  
  // Validate subcategory movement
  validateSubcategoryMovement: async (oldCategory, subcategory, newCategory) => {
    const response = await api.post('/dataset/validate-subcategory-movement', {
      old_category: oldCategory,
      subcategory: subcategory,
      new_category: newCategory
    });
    return response.data.data;
  },

  // Apply subcategory movement
  applySubcategoryMovement: async (oldCategory, subcategory, newCategory) => {
    const response = await api.post('/dataset/apply-subcategory-movement', {
      old_category: oldCategory,
      subcategory: subcategory,
      new_category: newCategory
    });
    return response.data.data;
  },
  // Extend dataset with Excel file
  extendWithExcel: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post('/dataset/extend-with-excel', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },
    // Add users to download list
  addToDownloadList: async (igUrls) => {
    const response = await api.post('/dataset/add-to-download-list', { ig_urls: igUrls });
    return response.data;
  },

  // Get download list
  getDownloadList: async () => {
    const response = await api.get('/dataset/download-list');
    return response.data;
  },

  // Get download status
  getDownloadStatus: async () => {
    const response = await api.get('/dataset/download-status');
    return response.data;
  },
  // Start download process
  startDownload: async () => {
    const response = await api.get('/dataset/start-download');
    return response.data;
  },
  // Add users to download list by count
  addToDownloadListByCount: async (count) => {
    const response = await api.post('/dataset/add-to-download-list-by-count', { count });
    return response.data;
  },
  // Add All Users to Download list
  addAllToDownloadList: async () => {
    const response = await api.get('/dataset/add-all-to-download-list');
    return response.data;
  },
  // Get user data by Instagram URL
    getUserData: async (igUrl) => {
    const response = await api.post('/dataset/user-data', { ig_url: igUrl });
    return response.data;
  },
  // Clear download list
  clearDownloadList: async () => {
    const response = await api.get('/dataset/clear-download-list');
    return response.data;
  },

  // Check dataset integrity for duplicate URLs
  checkIntegrity: async () => {
    const response = await api.get('/dataset/check-integrity');
    return response.data;
  }
};

// Performance API functions
export const performanceAPI = {
  // Get user statistics
  getStats: async () => {
    const response = await api.get('/performance/stats');
    return response.data.data;
  },

  // Get leaderboard
  getLeaderboard: async (limit = 50) => {
    const response = await api.get('/performance/leaderboard', { params: { limit } });
    return response.data.data;
  },

  // Record submission
  recordSubmission: async (data) => {
    const response = await api.post('/performance/record-submission', data);
    return response.data.data;
  }
};

// User API functions
export const userAPI = {
  // Get labelers
  getLabelers: async () => {
    const response = await api.get('/users/labelers');
    return response.data.data;
  },

  // Get user statistics
  getStatistics: async () => {
    const response = await api.get('/users/statistics');
    return response.data.data;
  },

  // Get all users (admin)
  getAllUsers: async (params = {}) => {
    const response = await api.get('/auth/admin/users', { params });
    return response.data.data;
  },

  // Create user (admin)
  createUser: async (userData) => {
    const response = await api.post('/auth/admin/create-user', userData);
    return response.data.data;
  },

  // Delete user (admin) - hard delete only
  deleteUser: async (userId, hardDelete = false) => {
    const response = await api.delete(`/users/${userId}`, {
      params: { hard_delete: hardDelete }
    });
    return response.data;
  },

  // Deactivate user (admin) - soft delete
  deactivateUser: async (userId) => {
    const response = await api.delete(`/users/${userId}`);
    return response.data;
  },

  // Get user by ID (admin)
  getUserById: async (userId) => {
    const response = await api.get(`/users/${userId}`);
    return response.data.data;
  },

  // Reactivate user (admin)
  reactivateUser: async (userId) => {
    const response = await api.post(`/users/${userId}/reactivate`);
    return response.data.data;
  },
  adjustLabelerPerformance: async (userId, adjustmentData) => {
    const response = await api.post(`/users/${userId}/adjust-performance`, adjustmentData);
    return response.data.data;
  },

  // Get current user profile
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  // Update current user profile
  updateProfile: async (profileData) => {
    const response = await api.put('/users/profile', profileData);
    return response.data;
  },

  // OAuth Token Management

  // Get all OAuth tokens
  getOAuthTokens: async (includeExpired = true) => {
    const response = await api.get('/users/oauth-tokens', {
      params: { include_expired: includeExpired }
    });
    return response.data;
  },

  // Get Instagram OAuth tokens
  getInstagramTokens: async (includeExpired = true) => {
    const response = await api.get('/users/oauth-tokens/instagram', {
      params: { include_expired: includeExpired }
    });
    return response.data;
  },

  // Get latest Instagram token
  getLatestInstagramToken: async () => {
    const response = await api.get('/users/oauth-tokens/instagram/latest');
    return response.data;
  },

  // Get OAuth connections summary
  getOAuthConnections: async () => {
    const response = await api.get('/users/oauth-connections');
    return response.data;
  },

  // Revoke OAuth token for a platform
  revokeOAuthToken: async (platform) => {
    const response = await api.delete(`/users/oauth-tokens/${platform}/revoke`);
    return response.data;
  },

  // Get Instagram analysis status and results
  getInstagramAnalysisStatus: async () => {
    const response = await api.get('/users/influencer/ig-analysis-status');
    return response.data;
  },

  // Get latest TikTok token
  getLatestTikTokToken: async () => {
    const response = await api.get('/users/oauth-tokens/tiktok/latest');
    return response.data;
  },

  // Get usernames for multiple user IDs
  getUserNames: async (userIds) => {
    const response = await api.post('/users/user-names', {
      user_ids: userIds
    });
    return response.data;
  },
};

// Auth API functions
export const authAPI = {
  // Register
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  // Login
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data.data;
  },

  // Logout
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data.data;
  },

  // Get current user
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data.data;
  },

  // Refresh token
  refresh: async (refreshToken) => {
    const deviceInfo = getDeviceInfo();
    const response = await api.post('/auth/refresh', {
      refresh_token: refreshToken,
      ...deviceInfo
    });
    return response.data.data;
  },

  // Verify email with 6-digit code
  verifyEmail: async (email, code) => {
    const response = await api.post('/auth/verify-email', { email, code });
    return response.data;
  },

  // Resend verification code
  resendVerification: async (email) => {
    const response = await api.post('/auth/resend-verification', { email });
    return response.data;
  },

  // Request password reset code
  forgotPassword: async (email) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  // Reset password with code
  resetPassword: async (email, code, newPassword) => {
    const response = await api.post('/auth/reset-password', {
      email,
      code,
      new_password: newPassword
    });
    return response.data;
  }
};

// Analysis API functions
export const analysisAPI = {
  // Analyze clean data from Excel file
  analyzeCleanData: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post('/analysis/analyze-clean-data', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },
  
  // Text Analysis Endpoints
  getTextBasedUserData: async (igUrl) => {
    const response = await api.post('/analysis/text-based-user-data', { ig_url: igUrl });
    return response.data.data;
  },
  
  getPreprocessedTextBasedUserData: async (igUrl) => {
    const response = await api.post('/analysis/preprocessed-text-based-user-data', { ig_url: igUrl });
    return response.data.data;
  },
  
  tokenizeUserData: async (igUrl) => {
    const response = await api.post('/analysis/tokenize-user-data', { ig_url: igUrl });
    return response.data.data;
  },
  
  tokenizeUserDataChunked: async (igUrl, chunkSize = 512, overlapSize = 50) => {
    const response = await api.post('/analysis/tokenize-user-data-chunked', { 
      ig_url: igUrl,
      chunk_size: chunkSize,
      overlap_size: overlapSize
    });
    return response.data.data;
  },
  
  getTokenizationAnalysis: async (igUrl) => {
    const response = await api.post('/analysis/tokenization-analysis', { ig_url: igUrl });
    return response.data.data;
  },
  
  analyzeChunking: async (igUrl, params = {}) => {
    const response = await api.post('/analysis/analyze-chunking', { 
      ig_url: igUrl,
      ...params
    });
    return response.data.data;
  },
  
  optimizeChunkParameters: async (igUrl) => {
    const response = await api.post('/analysis/optimize-chunk-parameters', { ig_url: igUrl });
    return response.data.data;
  },
  
  // Caption Cleaning Endpoints
  removeEmojisOnPost: async (postId) => {
    const response = await api.post('/analysis/remove-emojis-on-post', { post_id: postId });
    return response.data.data;
  },
  
  listEmojisOnPost: async (postId) => {
    const response = await api.post('/analysis/list-emojis-on-post', { post_id: postId });
    return response.data.data;
  },
  
  cleanTextBulk: async (userIds, config = {}) => {
    const response = await api.post('/analysis/clean-text-bulk', { 
      user_ids: userIds,
      config: config
    });
    return response.data.data;
  },
  
  // Threaded Analysis Queue Management
  addToAnalysisQueue: async (igUrls) => {
    const response = await api.post('/analysis/add-to-analysis-queue', { ig_urls: igUrls });
    return response.data;
  },
  
  addAllToAnalysisQueue: async () => {
    const response = await api.get('/analysis/add-all-to-analysis-queue');
    return response.data;
  },
  
  addCategoryToAnalysisQueue: async (category) => {
    const response = await api.post('/analysis/add-category-to-analysis-queue', { category });
    return response.data;
  },
  
  clearAnalysisQueue: async () => {
    const response = await api.get('/analysis/clear-analysis-queue');
    return response.data;
  },
  
  getAnalysisQueueStatus: async () => {
    const response = await api.get('/analysis/analysis-queue-status');
    return response.data;
  },
  
  // Threaded Analysis Control
  startThreadedAnalysis: async () => {
    const response = await api.get('/analysis/start-threaded-analysis');
    return response.data;
  },
  
  getThreadedAnalysisStatus: async () => {
    const response = await api.get('/analysis/threaded-analysis-status');
    return response.data;
  },
  
  getThreadedAnalysisResults: async () => {
    const response = await api.get('/analysis/threaded-analysis-results');
    return response.data;
  },
  
  // Get top N items from analysis results
  getTopAnalysisItems: async (topN = 1000) => {
    const response = await api.post('/analysis/top-analysis-items', { top_n: topN });
    return response.data;
  }
};

// Chunking API functions
export const chunkingAPI = {
  // Create chunked tokens for all users
  createChunkedTokensAllUsers: async (data) => {
    const response = await api.post('/analysis/create-chunked-tokens-all-users', data);
    return response.data;
  },

  // Load user chunks
  loadUserChunks: async (data) => {
    const response = await api.post('/analysis/load-user-chunks', data);
    return response.data;
  },

  // Load batch chunks
  loadBatchChunks: async (batchId, modelName = 'xlm-roberta-base') => {
    const response = await api.post('/analysis/load-batch-chunks', {
      batch_id: batchId,
      model_name: modelName
    });
    return response.data;
  },

  // Load chunk summaries
  loadChunkSummaries: async (modelName = 'xlm-roberta-base') => {
    const response = await api.get('/analysis/load-chunk-summaries', {
      params: { model_name: modelName }
    });
    return response.data;
  },

  // Decode chunks
  decodeChunks: async (data) => {
    const response = await api.post('/analysis/decode-chunks', data);
    return response.data;
  },

  // Tokenize user data with chunking
  tokenizeUserDataChunked: async (data) => {
    const response = await api.post('/analysis/tokenize-user-data-chunked', data);
    return response.data;
  },

  // Analyze chunking strategy
  analyzeChunking: async (data) => {
    const response = await api.post('/analysis/analyze-chunking', data);
    return response.data;
  },

  // Transform chunks to JSONL
  transformChunksToJSONL: async (data) => {
    const response = await api.post('/analysis/transform-chunks-to-jsonl', data);
    return response.data;
  }
};

// JSONL Transform API functions
export const jsonlTransformAPI = {
  // Transform chunks to JSONL format
  transformChunksToJsonl: async (config = {}) => {
    const response = await api.post('/analysis/transform-chunks-to-jsonl', {
      batch_ids: config.batchIds || null,
      model_name: config.modelName || 'xlm-roberta-base',
      output_dir: config.outputDir || null,
      save_to_s3: config.saveToS3 !== false,
      save_locally: config.saveLocally || false,
      split_method: config.splitMethod || 'hash',
      split_mapping: config.splitMapping || null
    });
    return response.data;
  },

  // Get information about available JSONL datasets
  getDatasetInfo: async () => {
    const response = await api.get('/analysis/get-jsonl-dataset-info');
    return response.data;
  },

  // Validate a JSONL dataset
  validateDataset: async (datasetDir, timestamp = null) => {
    const response = await api.post('/analysis/validate-jsonl-dataset', {
      dataset_dir: datasetDir,
      timestamp: timestamp
    });
    return response.data;
  },

  // Load JSONL dataset for preview
  loadDataset: async (filepath, options = {}) => {
    const response = await api.post('/analysis/load-jsonl-dataset', {
      filepath: filepath,
      max_chunks: options.maxChunks || null,
      split: options.split || null
    });
    return response.data;
  },

  // Stream JSONL dataset in batches
  streamDataset: async (filepath, batchSize = 32, maxBatches = null) => {
    const response = await api.post('/analysis/stream-jsonl-dataset', {
      filepath: filepath,
      batch_size: batchSize,
      max_batches: maxBatches
    });
    return response.data;
  },

  // Delete JSONL dataset
  deleteDataset: async (timestamp, deleteFromS3 = false, deleteFromLocal = false) => {
    const response = await api.post('/analysis/delete-jsonl-dataset', {
      timestamp: timestamp,
      delete_from_s3: deleteFromS3,
      delete_from_local: deleteFromLocal
    });
    return response.data;
  },

  // Create chunked tokens for all users (prerequisite for transformation)
  createChunkedTokens: async (config = {}) => {
    const response = await api.post('/analysis/create-chunked-tokens-all-users', {
      model_name: config.modelName || 'xlm-roberta-base',
      chunk_size: config.chunkSize || 512,
      overlap_size: config.overlapSize || 50,
      remove_emojis: config.removeEmojis !== false,
      batch_ids: config.batchIds || null,
      save_to_s3: config.saveToS3 !== false,
      save_locally: config.saveLocally || false,
      output_dir: config.outputDir || null
    });
    return response.data;
  },

  // Get chunk summaries
  getChunkSummaries: async (modelName = 'xlm-roberta-base') => {
    const response = await api.get('/analysis/load-chunk-summaries', {
      params: { model_name: modelName }
    });
    return response.data;
  },

  // Preprocess data for chunking preview
  preprocessForChunking: async (igUrl, removeEmojis = true) => {
    const response = await api.post('/analysis/preprocess-for-chunking', {
      ig_url: igUrl,
      remove_emojis: removeEmojis
    });
    return response.data;
  },

  // Analyze chunking strategy
  analyzeChunking: async (igUrl, config = {}) => {
    const response = await api.post('/analysis/analyze-chunking', {
      ig_url: igUrl,
      chunk_size: config.chunkSize || 512,
      overlap_size: config.overlapSize || 50,
      model_name: config.modelName || 'xlm-roberta-base'
    });
    return response.data;
  }
};

// Metrics Analysis API functions
export const metricsAnalysisAPI = {
  // Queue Management Endpoints
  
  // Add specific users to metrics queue
  addUsersToQueue: async (igUrls) => {
    const response = await api.post('/analysis/add-to-metrics-queue', {
      ig_urls: igUrls
    });
    return response.data;
  },

  // Add all users from a category to metrics queue
  addCategoryToQueue: async (category) => {
    const response = await api.post('/analysis/add-category-to-metrics-queue', {
      category: category
    });
    return response.data;
  },

  // Add all downloaded users to metrics queue
  addAllUsersToQueue: async () => {
    const response = await api.get('/analysis/add-all-to-metrics-queue');
    return response.data;
  },

  // Clear all users from metrics queue
  clearQueue: async () => {
    const response = await api.get('/analysis/clear-metrics-queue');
    return response.data;
  },

  // Get current queue status and contents
  getQueueStatus: async () => {
    const response = await api.get('/analysis/metrics-queue-status');
    return response.data;
  },

  // Analysis Control Endpoints
  
  // Start the threaded metrics analysis
  startAnalysis: async () => {
    const response = await api.get('/analysis/start-metrics-analysis');
    return response.data;
  },

  // Get current analysis status and progress
  getAnalysisStatus: async () => {
    const response = await api.get('/analysis/metrics-analysis-status');
    return response.data;
  },

  // Get complete analysis results
  getAnalysisResults: async () => {
    const response = await api.get('/analysis/metrics-analysis-results');
    return response.data;
  }
};

// Instagram OAuth Queue API functions
export const instagramAPI = {
  // Get tokens with pagination
  getTokens: async (params = {}) => {
    const response = await api.get('/ig_oauth_queue/tokens', { params });
    return response.data;
  },

  // Get tokens by status
  getTokensByStatus: async (status, params = {}) => {
    const response = await api.get(`/ig_oauth_queue/tokens/status/${status}`, { params });
    return response.data;
  },

  // Get token by ID
  getTokenById: async (tokenId) => {
    const response = await api.get(`/ig_oauth_queue/tokens/${tokenId}`);
    return response.data;
  },

  // Get queue statistics
  getQueueStatistics: async () => {
    const response = await api.get('/ig_oauth_queue/tokens/statistics');
    return response.data;
  },

  // Add OAuth token to queue
  addOAuthToQueue: async (tokenData) => {
    const response = await api.post('/ig_oauth_queue/add_oauth_to_queue', tokenData);
    return response.data;
  },

  // Get analysis results (paginated)
  getAnalysisResults: async (params = {}) => {
    const response = await api.get('/ig_analysis_results/analysis-results', { params });
    return response.data;
  },

  // Get analysis result by ID
  getAnalysisResultById: async (resultId) => {
    const response = await api.get(`/ig_analysis_results/analysis-results/${resultId}`);
    return response.data;
  },

  // Get analysis result by token ID
  getAnalysisResultByToken: async (tokenId) => {
    const response = await api.get(`/ig_analysis_results/analysis-results/token/${tokenId}`);
    return response.data;
  },

  // Get analysis results by user
  getAnalysisResultsByUser: async (igUserId, params = {}) => {
    const response = await api.get(`/ig_analysis_results/analysis-results/user/${igUserId}`, { params });
    return response.data;
  },

  // Get analysis results by status
  getAnalysisResultsByStatus: async (status, params = {}) => {
    const response = await api.get(`/ig_analysis_results/analysis-results/status/${status}`, { params });
    return response.data;
  },

  // Get user statistics from analysis results
  getUserStatistics: async (igUserId) => {
    const response = await api.get(`/ig_analysis_results/analysis-results/user/${igUserId}/statistics`);
    return response.data;
  },

  // Get global analysis statistics
  getGlobalStatistics: async () => {
    const response = await api.get('/ig_analysis_results/analysis-results/statistics/global');
    return response.data;
  },

  // Get recent analyses
  getRecentAnalyses: async (params = {}) => {
    const response = await api.get('/ig_analysis_results/analysis-results/recent', { params });
    return response.data;
  },

  // Instagram Media Results API
  getMedia: async (params = {}) => {
    const response = await api.get('/ig_media_results/media', { params });
    return response.data;
  },

  getMediaById: async (mediaDetailId) => {
    const response = await api.get(`/ig_media_results/media/${mediaDetailId}`);
    return response.data;
  },

  getMediaByResult: async (resultId, params = {}) => {
    const response = await api.get(`/ig_media_results/media/result/${resultId}`, { params });
    return response.data;
  },

  getMediaStatistics: async (resultId) => {
    const response = await api.get(`/ig_media_results/media/result/${resultId}/statistics`);
    return response.data;
  },

  getTopPerformingMedia: async (resultId, params = {}) => {
    const response = await api.get(`/ig_media_results/media/result/${resultId}/top-performing`, { params });
    return response.data;
  },

  getComparisonResults: async (result_id) => {
    const response = await api.post(`/ig_analysis_results/analysis-results/compare-metrics`, { result_id });
    return response.data;
  },

  getGPTInsights: async (result_id, prompt) => {
    const response = await api.post(`/ig_analysis_results/analysis-results/gpt-insights`, {
      result_id,
      prompt
    });
    return response.data;
  },

  // Submit insight generation request (asynchronous)
  submitInsightsRequest: async (result_id) => {
    const response = await api.post(`/ig_analysis_results/analysis-results/insights`, {
      result_id
    });
    return response.data;
  },

  // Poll for insight generation status and results
  getInsightsStatus: async (result_id) => {
    const response = await api.get(`/ig_analysis_results/analysis-results/insights/${result_id}`);
    return response.data;
  },

  // Regenerate insights (Admin/Super Admin only) - deletes existing and generates fresh
  regenerateInsights: async (result_id) => {
    const response = await api.post(`/ig_analysis_results/analysis-results/insights/${result_id}/regenerate`);
    return response.data;
  },

  // Legacy method - kept for backward compatibility
  getInsights: async (result_id) => {
    const response = await api.post(`/ig_analysis_results/analysis-results/insights`, {
      result_id
    });
    return response.data;
  },

  getDetailedMetricTrends: async (result_id) => {
    const response = await api.post(`/ig_analysis_results/analysis-results/detailed-metric-trends`, {
      result_id
    });
    return response.data;
  },

  // Create Media Kit PDF
  createMediaKit: async (result_id, user_data) => {
    const response = await api.post('/instagram-analyzer/create-media-kit', {
      result_id,
      user_data
    }, {
      responseType: 'blob' // Important for binary PDF response
    });
    return response;
  }
};

// Instagram Analyzer App Status API functions
export const instagramAnalyzerAppAPI = {
  // Get health status of Instagram Analyzer App
  getHealth: async (detailed = false) => {
    const params = detailed ? { detailed: 'true' } : {};
    const response = await api.get('/instagram-analyzer/health', { params });
    return response.data;
  },

  // Get overall system status (health + threads summary)
  getStatus: async () => {
    const response = await api.get('/instagram-analyzer/status');
    return response.data;
  },

  // Get analysis threads information
  getAnalysisThreads: async (filter = 'all', detailed = false) => {
    const params = { 
      filter,
      detailed: detailed ? 'true' : 'false'
    };
    const response = await api.get('/instagram-analyzer/analysis-threads', { params });
    return response.data;
  },

  // Get only running threads
  getRunningThreads: async () => {
    const response = await api.get('/instagram-analyzer/threads/running');
    return response.data;
  },

  // Get only completed threads
  getCompletedThreads: async (limit = 50, includeResults = false) => {
    const params = { 
      limit,
      include_results: includeResults ? 'true' : 'false'
    };
    const response = await api.get('/instagram-analyzer/threads/completed', { params });
    return response.data;
  },

  // Get only failed threads
  getFailedThreads: async (limit = 50, includeErrors = true) => {
    const params = { 
      limit,
      include_errors: includeErrors ? 'true' : 'false'
    };
    const response = await api.get('/instagram-analyzer/threads/failed', { params });
    return response.data;
  },

  // Get specific thread details
  getThreadDetails: async (tokenId, includeResult = true) => {
    const params = {
      include_result: includeResult ? 'true' : 'false'
    };
    const response = await api.get(`/instagram-analyzer/threads/${tokenId}`, { params });
    return response.data;
  }
};


// GPT Prompts API functions
export const gptPromptsAPI = {
  // Get all prompt versions
  getAllVersions: async (limit = 50) => {
    const response = await api.get('/gpt-prompts', { params: { limit } });
    return response.data;
  },

  // Get active prompt
  getActivePrompt: async () => {
    const response = await api.get('/gpt-prompts/active');
    return response.data;
  },

  // Get prompt by ID
  getPromptById: async (promptId) => {
    const response = await api.get(`/gpt-prompts/${promptId}`);
    return response.data;
  },

  // Create new prompt version
  createVersion: async (data) => {
    const response = await api.post('/gpt-prompts', data);
    return response.data;
  },

  // Activate prompt
  activatePrompt: async (promptId) => {
    const response = await api.put(`/gpt-prompts/${promptId}/activate`);
    return response.data;
  },

  // Test prompt
  testPrompt: async (data) => {
    const response = await api.post('/gpt-prompts/test', data);
    return response.data;
  }
};

export default api;
export { getDeviceInfo };