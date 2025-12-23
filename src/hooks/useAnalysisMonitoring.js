import { useState, useCallback, useRef, useEffect } from 'react';
import { analysisAPI } from '../services/api';

export const useAnalysisMonitoring = () => {
  const [analysisState, setAnalysisState] = useState({
    status: 'idle',
    running: false,
    totalUsers: 0,
    analyzedUsers: 0,
    progressPercentage: 0,
    currentUser: null,
    errorsCount: 0,
    elapsedTime: 0,
    errors: []
  });
  
  const [isMonitoring, setIsMonitoring] = useState(false);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);

  const startMonitoring = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    startTimeRef.current = Date.now();
    setIsMonitoring(true);

    intervalRef.current = setInterval(async () => {
      try {
        const response = await analysisAPI.getThreadedAnalysisStatus();
        
        if (response.status === 'success' || response.data) {
          const statusData = response.data || response;
          
          const elapsedTime = Math.floor((Date.now() - startTimeRef.current) / 1000);
          
          setAnalysisState({
            status: statusData.status || 'idle',
            running: statusData.running || false,
            totalUsers: statusData.total_users || 0,
            analyzedUsers: statusData.analyzed_users || 0,
            progressPercentage: statusData.progress_percentage || 0,
            currentUser: statusData.current_user || null,
            errorsCount: statusData.errors_count || 0,
            elapsedTime: statusData.elapsed_time || elapsedTime,
            errors: statusData.errors || []
          });

          if (['success', 'completed_with_errors', 'error'].includes(statusData.status)) {
            stopMonitoring();
          }
        }
      } catch (error) {
        console.error('Error monitoring analysis:', error);
        setAnalysisState(prev => ({
          ...prev,
          status: 'error',
          running: false
        }));
        stopMonitoring();
      }
    }, 2000);

    return intervalRef.current;
  }, []);

  const stopMonitoring = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsMonitoring(false);
  }, []);

  const startAnalysis = useCallback(async () => {
    try {
      const response = await analysisAPI.startThreadedAnalysis();
      
      if (response.status === 'success' || response.data?.success) {
        setAnalysisState(prev => ({
          ...prev,
          status: 'in_progress',
          running: true,
          progressPercentage: 0,
          analyzedUsers: 0,
          errorsCount: 0,
          currentUser: null,
          errors: []
        }));
        
        startMonitoring();
      }
      
      return response;
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message;
      console.error('Failed to start analysis:', errorMessage);
      throw new Error(errorMessage);
    }
  }, [startMonitoring]);

  const checkCurrentStatus = useCallback(async () => {
    try {
      const response = await analysisAPI.getThreadedAnalysisStatus();
      
      if (response.status === 'success' || response.data) {
        const statusData = response.data || response;
        
        setAnalysisState({
          status: statusData.status || 'idle',
          running: statusData.running || false,
          totalUsers: statusData.total_users || 0,
          analyzedUsers: statusData.analyzed_users || 0,
          progressPercentage: statusData.progress_percentage || 0,
          currentUser: statusData.current_user || null,
          errorsCount: statusData.errors_count || 0,
          elapsedTime: statusData.elapsed_time || 0,
          errors: statusData.errors || []
        });

        if (statusData.running) {
          startMonitoring();
        }
      }
      
      return response;
    } catch (error) {
      console.error('Error checking analysis status:', error);
      throw error;
    }
  }, [startMonitoring]);

  useEffect(() => {
    // Don't automatically check status on mount
    // Let the TextAnalysisTab control when to check status
    return () => {
      stopMonitoring();
    };
  }, []);

  return {
    analysisState,
    startAnalysis,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    checkCurrentStatus
  };
};