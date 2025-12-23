import { useState, useCallback } from 'react';
import { analysisAPI } from '../services/api';

export const useAnalysisQueue = () => {
  const [queueState, setQueueState] = useState({
    users: [],
    size: 0,
    isRunning: false,
    lastModified: null
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchQueueStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await analysisAPI.getAnalysisQueueStatus();
      
      if (response.status === 'success' || response.data) {
        const queueData = response.data || response;
        setQueueState({
          users: queueData.users || [],
          size: queueData.queue_size || 0,
          isRunning: queueData.is_running || false,
          lastModified: new Date()
        });
      }
      
      return response;
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to fetch queue status';
      setError(errorMessage);
      console.error('Error fetching queue status:', error);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const addUsersToQueue = useCallback(async (igUrls) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await analysisAPI.addToAnalysisQueue(igUrls);
      
      if (response.status === 'success' || response.data?.success) {
        const queueData = response.data || response;
        setQueueState(prev => ({
          ...prev,
          size: queueData.queue_size || 0,
          users: queueData.users || [],
          lastModified: new Date()
        }));
        
        return {
          success: true,
          added: queueData.added || 0,
          queueSize: queueData.queue_size || 0
        };
      }
      
      return response;
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to add users to queue';
      setError(errorMessage);
      console.error('Error adding users to queue:', error);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const addAllUsersToQueue = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await analysisAPI.addAllToAnalysisQueue();
      
      if (response.status === 'success' || response.data?.success) {
        const queueData = response.data || response;
        setQueueState(prev => ({
          ...prev,
          size: queueData.queue_size || 0,
          users: queueData.users || [],
          lastModified: new Date()
        }));
        
        return {
          success: true,
          added: queueData.added || 0,
          queueSize: queueData.queue_size || 0
        };
      }
      
      return response;
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to add all users to queue';
      setError(errorMessage);
      console.error('Error adding all users to queue:', error);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const addCategoryToQueue = useCallback(async (category) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await analysisAPI.addCategoryToAnalysisQueue(category);
      
      if (response.status === 'success' || response.data?.success) {
        const queueData = response.data || response;
        setQueueState(prev => ({
          ...prev,
          size: queueData.queue_size || 0,
          users: queueData.users || [],
          lastModified: new Date()
        }));
        
        return {
          success: true,
          added: queueData.added || 0,
          queueSize: queueData.queue_size || 0
        };
      }
      
      return response;
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to add category to queue';
      setError(errorMessage);
      console.error('Error adding category to queue:', error);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const clearQueue = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await analysisAPI.clearAnalysisQueue();
      
      if (response.status === 'success' || response.data?.success) {
        setQueueState({
          users: [],
          size: 0,
          isRunning: false,
          lastModified: new Date()
        });
        
        const queueData = response.data || response;
        return {
          success: true,
          message: queueData.message || 'Queue cleared successfully'
        };
      }
      
      return response;
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to clear queue';
      setError(errorMessage);
      console.error('Error clearing queue:', error);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const removeUserFromQueue = useCallback((igUrl) => {
    setQueueState(prev => ({
      ...prev,
      users: prev.users.filter(user => user !== igUrl),
      size: Math.max(0, prev.size - 1),
      lastModified: new Date()
    }));
  }, []);

  return {
    queueState,
    loading,
    error,
    fetchQueueStatus,
    addUsersToQueue,
    addAllUsersToQueue,
    addCategoryToQueue,
    clearQueue,
    removeUserFromQueue
  };
};