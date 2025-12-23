import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Alert } from 'react-bootstrap';
import DualQueueManager from './CombinedAnalysisTab/DualQueueManager';
import DualAnalysisControl from './CombinedAnalysisTab/DualAnalysisControl';
import DualProgressMonitor from './CombinedAnalysisTab/DualProgressMonitor';
import CombinedResultsDisplay from './CombinedAnalysisTab/CombinedResultsDisplay';
import { analysisAPI, metricsAnalysisAPI } from '../../../services/api';
import { useAnalysisQueue } from '../../../hooks/useAnalysisQueue';
import { useAnalysisMonitoring } from '../../../hooks/useAnalysisMonitoring';

const CombinedAnalysisTab = ({ categoryStats, metadataDetails }) => {
  // Text Analysis State (using existing hooks)
  const {
    queueState: textQueueState,
    addUsersToQueue: addUsersToTextQueue,
    addAllUsersToQueue: addAllUsersToTextQueue,
    addCategoryToQueue: addCategoryToTextQueue,
    clearQueue: clearTextQueue,
    fetchQueueStatus: fetchTextQueueStatus,
    loading: textQueueLoading
  } = useAnalysisQueue();

  const {
    analysisState: textAnalysisState,
    startAnalysis: startTextAnalysis,
    isMonitoring: isTextMonitoring,
    startMonitoring: startTextMonitoring,
    stopMonitoring: stopTextMonitoring,
    checkCurrentStatus: checkTextCurrentStatus
  } = useAnalysisMonitoring();

  // Metrics Analysis State
  const [metricsQueue, setMetricsQueue] = useState([]);
  const [metricsQueueStatus, setMetricsQueueStatus] = useState(null);
  const [loadingMetricsQueue, setLoadingMetricsQueue] = useState(false);
  const [isMetricsAnalyzing, setIsMetricsAnalyzing] = useState(false);
  const [metricsAnalysisStatus, setMetricsAnalysisStatus] = useState(null);
  const [metricsAnalysisProgress, setMetricsAnalysisProgress] = useState(null);
  const metricsPollingInterval = useRef(null);

  // Results State
  const [textResults, setTextResults] = useState(null);
  const [metricsResults, setMetricsResults] = useState(null);
  const [textErrors, setTextErrors] = useState([]);
  const [metricsErrors, setMetricsErrors] = useState([]);
  const [loadingTextResults, setLoadingTextResults] = useState(false);
  const [loadingMetricsResults, setLoadingMetricsResults] = useState(false);
  
  // UI State
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showResults, setShowResults] = useState(false);

  // Load initial states on mount
  useEffect(() => {
    const initializeComponent = async () => {
      // Load queue statuses
      fetchTextQueueStatus();
      loadMetricsQueueStatus();
      
      // Check and load analysis statuses
      await checkTextAnalysisStatus();
      await checkMetricsAnalysisStatus();
      
      // Also check current text analysis status using the hook
      await checkTextCurrentStatus();
      
      // Automatically fetch existing results
      await fetchTextAnalysisResults();
      await loadMetricsAnalysisResults();
    };
    
    initializeComponent();
    
    return () => {
      if (metricsPollingInterval.current) {
        clearInterval(metricsPollingInterval.current);
      }
    };
  }, []);

  // Watch for text analysis state changes and fetch results when complete
  useEffect(() => {
    console.log('Text analysis state changed:', textAnalysisState.status);
    if (textAnalysisState.status === 'success' || textAnalysisState.status === 'completed_with_errors') {
      console.log('Text analysis complete, fetching results...');
      fetchTextAnalysisResults();
    }
  }, [textAnalysisState.status]);

  // Check for existing text analysis results
  const checkTextAnalysisStatus = async () => {
    try {
      console.log('Checking text analysis status...');
      const response = await analysisAPI.getThreadedAnalysisStatus();
      console.log('Text analysis status response:', response);
      
      if (response?.data) {
        const statusData = response.data;
        const status = statusData.status;
        console.log('Text analysis status:', status);
        console.log('Text analysis running:', statusData.running);
        console.log('Text analysis progress:', statusData.progress_percentage);
        
        // Update the text analysis state with progress info
        if (statusData.running) {
          console.log('Text analysis is running, starting monitoring...');
          // Start monitoring if analysis is running
          startTextMonitoring();
        } else if (status === 'success' || status === 'completed_with_errors') {
          console.log('Text analysis is complete, fetching results...');
          // Fetch results if analysis is complete
          await fetchTextAnalysisResults();
        } else {
          console.log('Text analysis status is:', status, '- no action taken');
        }
      } else {
        console.log('No data in text analysis status response');
      }
    } catch (err) {
      console.error('Error checking text analysis status:', err);
    }
  };

  // Check for existing metrics analysis results
  const checkMetricsAnalysisStatus = async () => {
    try {
      const response = await metricsAnalysisAPI.getAnalysisStatus();
      if ((response?.success || response?.status === 'success') && response.data) {
        const status = response.data;
        setMetricsAnalysisStatus(status);
        setIsMetricsAnalyzing(status.running || false);
        
        if (status.running) {
          setMetricsAnalysisProgress(status.progress);
          startMetricsPolling();
        } else if (status.status === 'completed' || status.status === 'error') {
          await loadMetricsAnalysisResults();
        }
      }
    } catch (err) {
      console.error('Error checking metrics analysis status:', err);
    }
  };

  // Load metrics queue status
  const loadMetricsQueueStatus = async () => {
    setLoadingMetricsQueue(true);
    try {
      const response = await metricsAnalysisAPI.getQueueStatus();
      if ((response?.success || response?.status === 'success') && response.data) {
        setMetricsQueueStatus(response.data);
        setMetricsQueue(response.data.queue || []);
      }
    } catch (err) {
      console.error('Error loading metrics queue status:', err);
      setError('Failed to load metrics queue status');
    } finally {
      setLoadingMetricsQueue(false);
    }
  };

  // Fetch text analysis results
  const fetchTextAnalysisResults = async () => {
    setLoadingTextResults(true);
    try {
      console.log('Fetching text analysis results...');
      const response = await analysisAPI.getTopAnalysisItems(1000);
      console.log('Text analysis results response:', response);
      
      if (response && response.status === 'success' && response.data) {
        const topData = response.data;
        console.log('Top data received:', topData);
        console.log('Analysis status:', topData.analysis_status);
        console.log('Total users analyzed:', topData.total_users_analyzed);
        
        // Errors should be included in the response or we don't need them
        let errors = [];
        
        // Transform the categories data to match the expected format
        // The API returns nested structure with biography and posts
        const transformedCategories = {};
        if (topData.categories) {
          Object.keys(topData.categories).forEach(category => {
            const categoryData = topData.categories[category];
            // Store the raw data structure as-is
            transformedCategories[category] = {
              posts: categoryData.posts || {},
              biographies: categoryData.biography || {},
              // Add a total_users field (you may need to adjust this based on actual data)
              total_users: topData.total_users_analyzed // This is a placeholder
            };
          });
        }
        
        const resultsData = {
          status: topData.analysis_status,
          category_results: transformedCategories,
          total_users_analyzed: topData.total_users_analyzed,
          errors: errors,
          raw_categories: topData.categories // Keep raw data for reference
        };
        
        console.log('Setting text results:', resultsData);
        console.log('Transformed categories:', transformedCategories);
        setTextResults(resultsData);
        setTextErrors(errors);
        setShowResults(true);
      } else {
        console.log('No valid response data from getTopAnalysisItems');
      }
    } catch (err) {
      console.error('Error fetching text analysis results:', err);
    } finally {
      setLoadingTextResults(false);
    }
  };

  // Load metrics analysis results
  const loadMetricsAnalysisResults = async () => {
    setLoadingMetricsResults(true);
    try {
      const response = await metricsAnalysisAPI.getAnalysisResults();
      console.log('Metrics analysis results response:', response);
      if ((response?.success || response?.status === 'success') && response.data) {
        console.log('Metrics results data structure:', response.data);
        setMetricsResults(response.data);
        setMetricsErrors(response.data.errors || []);
        setShowResults(true);
      }
    } catch (err) {
      console.error('Error loading metrics analysis results:', err);
    } finally {
      setLoadingMetricsResults(false);
    }
  };

  // Start metrics polling
  const startMetricsPolling = () => {
    if (metricsPollingInterval.current) {
      clearInterval(metricsPollingInterval.current);
    }

    metricsPollingInterval.current = setInterval(async () => {
      try {
        const response = await metricsAnalysisAPI.getAnalysisStatus();
        if ((response?.success || response?.status === 'success') && response.data) {
          const status = response.data;
          setMetricsAnalysisStatus(status);
          setMetricsAnalysisProgress(status.progress);
          
          if (!status.running || status.status === 'completed' || status.status === 'error') {
            stopMetricsPolling();
            setIsMetricsAnalyzing(false);
            
            await loadMetricsAnalysisResults();
            await loadMetricsQueueStatus();
            
            if (status.status === 'completed') {
              setSuccessMessage('Metrics analysis completed successfully!');
            } else if (status.status === 'error') {
              setError(`Metrics analysis stopped with ${status.errors_count || 0} errors`);
            }
          }
        }
      } catch (err) {
        console.error('Error polling metrics analysis status:', err);
      }
    }, 2000);
  };

  const stopMetricsPolling = () => {
    if (metricsPollingInterval.current) {
      clearInterval(metricsPollingInterval.current);
      metricsPollingInterval.current = null;
    }
  };

  // Text Analysis handlers
  const handleTextStartAnalysis = async () => {
    try {
      const response = await startTextAnalysis();
      if (response.success) {
        setSuccessMessage('Text analysis started successfully!');
        startTextMonitoring();
      }
    } catch (err) {
      setError(err.message || 'Failed to start text analysis');
    }
  };

  // Monitor text analysis completion
  useEffect(() => {
    if (textAnalysisState.status === 'success' || 
        textAnalysisState.status === 'completed_with_errors') {
      fetchTextAnalysisResults();
    }
  }, [textAnalysisState.status]);

  // Metrics Analysis handlers
  const handleMetricsStartAnalysis = async () => {
    setError(null);
    setSuccessMessage(null);
    
    try {
      const response = await metricsAnalysisAPI.startAnalysis();
      if (response?.success || response?.status === 'success') {
        setIsMetricsAnalyzing(true);
        setSuccessMessage('Metrics analysis started successfully');
        startMetricsPolling();
      } else {
        setError(response.message || 'Failed to start metrics analysis');
      }
    } catch (err) {
      console.error('Error starting metrics analysis:', err);
      setError(err.response?.data?.message || 'Failed to start metrics analysis');
    }
  };

  // Queue management handlers for metrics
  const handleAddUsersToMetricsQueue = async (igUrls) => {
    setError(null);
    try {
      const response = await metricsAnalysisAPI.addUsersToQueue(igUrls);
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Added ${response.data.added} users to metrics queue`);
        await loadMetricsQueueStatus();
      } else {
        setError(response.message || 'Failed to add users to metrics queue');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add users to metrics queue');
    }
  };

  const handleAddCategoryToMetricsQueue = async (category) => {
    setError(null);
    try {
      const response = await metricsAnalysisAPI.addCategoryToQueue(category);
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Added ${response.data.added} users from ${category} to metrics queue`);
        await loadMetricsQueueStatus();
      } else {
        setError(response.message || 'Failed to add category to metrics queue');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add category to metrics queue');
    }
  };

  const handleAddAllToMetricsQueue = async () => {
    setError(null);
    try {
      const response = await metricsAnalysisAPI.addAllUsersToQueue();
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Added ${response.data.added} users to metrics queue`);
        await loadMetricsQueueStatus();
      } else {
        setError(response.message || 'Failed to add all users to metrics queue');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add all users to metrics queue');
    }
  };

  const handleClearMetricsQueue = async () => {
    if (!window.confirm('Are you sure you want to clear the metrics queue?')) {
      return;
    }

    setError(null);
    try {
      const response = await metricsAnalysisAPI.clearQueue();
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Cleared ${response.data.cleared} users from metrics queue`);
        await loadMetricsQueueStatus();
      } else {
        setError(response.message || 'Failed to clear metrics queue');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to clear metrics queue');
    }
  };

  const getCategories = () => {
    if (categoryStats?.categories) {
      return Object.keys(categoryStats.categories);
    }
    return [];
  };

  return (
    <Container fluid>
      {/* Error and Success Messages */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {successMessage && (
        <Alert variant="success" dismissible onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {/* Queue Management Section */}
      <DualQueueManager
        // Text Queue Props
        textQueueState={textQueueState}
        textQueueLoading={textQueueLoading}
        onAddUsersToTextQueue={addUsersToTextQueue}
        onAddCategoryToTextQueue={addCategoryToTextQueue}
        onAddAllToTextQueue={addAllUsersToTextQueue}
        onClearTextQueue={clearTextQueue}
        onRefreshTextQueue={fetchTextQueueStatus}
        isTextAnalyzing={textAnalysisState.status === 'in_progress'}
        
        // Metrics Queue Props
        metricsQueueStatus={metricsQueueStatus}
        metricsQueueLoading={loadingMetricsQueue}
        onAddUsersToMetricsQueue={handleAddUsersToMetricsQueue}
        onAddCategoryToMetricsQueue={handleAddCategoryToMetricsQueue}
        onAddAllToMetricsQueue={handleAddAllToMetricsQueue}
        onClearMetricsQueue={handleClearMetricsQueue}
        onRefreshMetricsQueue={loadMetricsQueueStatus}
        isMetricsAnalyzing={isMetricsAnalyzing}
        
        // Shared Props
        categories={getCategories()}
        setError={setError}
        setSuccessMessage={setSuccessMessage}
      />

      {/* Analysis Control Section */}
      <DualAnalysisControl
        // Text Analysis Props
        textQueueSize={textQueueState.size}
        textAnalysisState={textAnalysisState}
        onStartTextAnalysis={handleTextStartAnalysis}
        isTextAnalyzing={textAnalysisState.status === 'in_progress'}
        
        // Metrics Analysis Props
        metricsQueueStatus={metricsQueueStatus}
        metricsAnalysisStatus={metricsAnalysisStatus}
        onStartMetricsAnalysis={handleMetricsStartAnalysis}
        isMetricsAnalyzing={isMetricsAnalyzing}
      />

      {/* Progress Monitoring Section */}
      {(textAnalysisState.status === 'in_progress' || isMetricsAnalyzing) && (
        <DualProgressMonitor
          textAnalysisState={textAnalysisState}
          isTextMonitoring={isTextMonitoring}
          metricsAnalysisStatus={metricsAnalysisStatus}
          metricsAnalysisProgress={metricsAnalysisProgress}
          isMetricsAnalyzing={isMetricsAnalyzing}
        />
      )}

      {/* Results Display Section */}
      {showResults && (textResults || metricsResults) && (
        <CombinedResultsDisplay
          textResults={textResults}
          metricsResults={metricsResults}
          textErrors={textErrors}
          metricsErrors={metricsErrors}
          categoryStats={categoryStats}
          onRefreshTextResults={fetchTextAnalysisResults}
          onRefreshMetricsResults={loadMetricsAnalysisResults}
          loadingTextResults={loadingTextResults}
          loadingMetricsResults={loadingMetricsResults}
        />
      )}
    </Container>
  );
};

export default CombinedAnalysisTab;