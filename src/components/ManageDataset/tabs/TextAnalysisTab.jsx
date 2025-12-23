import React, { useState, useEffect } from 'react';
import { 
  Row, Col, Card, Alert, Spinner, Nav, Tab, Button, Form
} from 'react-bootstrap';
import { analysisAPI } from '../../../services/api';
import QueueManagementPanel from '../components/TextAnalysis/QueueManagementPanel';
import ProgressMonitoring from '../components/TextAnalysis/ProgressMonitoring';
import ResultsDisplay from '../components/TextAnalysis/ResultsDisplay';
import { useAnalysisMonitoring } from '../../../hooks/useAnalysisMonitoring';
import { useAnalysisQueue } from '../../../hooks/useAnalysisQueue';

const TextAnalysisTab = ({ categoryStats }) => {
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeResultTab, setActiveResultTab] = useState('words');
  const [resultsData, setResultsData] = useState(null);
  const [loadingResults, setLoadingResults] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Custom hooks for queue and monitoring
  const {
    queueState,
    addUsersToQueue,
    addAllUsersToQueue,
    addCategoryToQueue,
    clearQueue,
    fetchQueueStatus,
    loading: queueLoading
  } = useAnalysisQueue();

  const {
    analysisState,
    startAnalysis,
    isMonitoring,
    startMonitoring,
    stopMonitoring
  } = useAnalysisMonitoring();

  // Fetch initial queue status and check for existing results on mount
  useEffect(() => {
    fetchQueueStatus();
    checkAndFetchExistingResults();
  }, []);

  // Check for existing analysis results on mount
  const checkAndFetchExistingResults = async () => {
    try {
      setInitialLoading(true);
      console.log('Checking for existing analysis results...');
      const statusResponse = await analysisAPI.getThreadedAnalysisStatus();
      console.log('Analysis status response:', statusResponse);
      
      if (statusResponse.data) {
        const statusData = statusResponse.data;
        const status = statusData.status;
        const errorsCount = statusData.errors_count || 0;
        console.log('Current analysis status:', status);
        console.log('Status data details:', statusData);
        console.log('Errors count:', errorsCount);
        
        // If analysis is completed, fetch the results
        if (status === 'success' || status === 'completed_with_errors') {
          console.log('Found completed analysis, fetching results...');
          await fetchAnalysisResults(errorsCount);
        } else if (status === 'idle') {
          // Check if there are any previous results available
          console.log('Analysis is idle, checking for previous results...');
          try {
            await fetchAnalysisResults();
          } catch (err) {
            console.log('No previous results available');
          }
        }
      } else if (statusResponse.success && statusResponse.data) {
        // Fallback for different response structure
        const status = statusResponse.data.status;
        console.log('Current analysis status (fallback):', status);
        
        if (status === 'success' || status === 'completed_with_errors') {
          console.log('Found completed analysis, fetching results...');
          await fetchAnalysisResults();
        }
      }
    } catch (error) {
      console.log('Error checking for existing results:', error);
      // Try to fetch results anyway in case they exist
      try {
        await fetchAnalysisResults();
      } catch (fetchError) {
        console.log('No existing results to fetch');
      }
    } finally {
      setInitialLoading(false);
    }
  };

  // Handle analysis completion
  useEffect(() => {
    console.log('Analysis state changed:', analysisState);
    if (analysisState.status === 'success' || 
        analysisState.status === 'completed_with_errors') {
      console.log('Analysis completed, fetching results...');
      fetchAnalysisResults();
    }
  }, [analysisState.status]);

  const fetchAnalysisResults = async (errorsCount = 0) => {
    try {
      setLoadingResults(true);
      
      // Always use the new top-analysis-items endpoint to get only top 1000 results
      console.log('Starting to fetch top 1000 items...');
      const response = await analysisAPI.getTopAnalysisItems(1000);
      console.log('Top items API response received:', response);
      console.log('Response status:', response?.status);
      console.log('Response has data:', !!response?.data);
      
      // Check for success using 'status' field instead of 'success'
      if (response && response.status === 'success' && response.data) {
        const topData = response.data;
        console.log('Top data structure:', topData);
        console.log('Categories found:', Object.keys(topData.categories || {}));
        console.log('Total users analyzed:', topData.total_users_analyzed);
        console.log('Analysis status:', topData.analysis_status);
        
        // Try to fetch errors from the full results if there were errors
        let errors = [];
        /*
        if (errorsCount > 0 || topData.analysis_status === 'completed_with_errors') {
          try {
            console.log('Fetching error details...');
            const fullResults = await analysisAPI.getThreadedAnalysisResults();
            if (fullResults && fullResults.data && fullResults.data.errors) {
              errors = fullResults.data.errors;
              console.log(`Fetched ${errors.length} error messages`);
            }
          } catch (errorFetchError) {
            console.log('Could not fetch detailed errors:', errorFetchError);
            // Create placeholder errors if we can't fetch them
            if (errorsCount > 0) {
              errors = [`Unable to fetch detailed error messages. Total errors: ${errorsCount}`];
            }
          }
        }
        */
        // Transform the data structure to match the expected format for ResultsDisplay
        const resultsData = {
          status: topData.analysis_status,
          category_results: topData.categories,
          total_users_analyzed: topData.total_users_analyzed,
          errors: errors
        };
        
        console.log('Transformed resultsData:', resultsData);
        console.log('Categories in resultsData:', Object.keys(resultsData.category_results || {}));
        console.log('Errors in resultsData:', resultsData.errors.length);
        
        setResultsData(resultsData);
        const errorText = errors.length > 0 ? ` (${errors.length} errors occurred)` : '';
        setMessage({
          type: 'success',
          text: `Analysis completed! Analyzed ${topData.total_users_analyzed} users. Showing top 1000 items per category${errorText}.`
        });
      } else {
        console.log('Top items response not successful or missing data');
        console.log('Full response object:', response);
        console.log('Response status field:', response?.status);
        setMessage({
          type: 'warning',
          text: 'No analysis results available yet. Please run an analysis first.'
        });
      }
    } catch (error) {
      console.error('Error fetching results:', error);
      console.error('Error details:', error.response?.data || error.message);
      setMessage({
        type: 'danger',
        text: `Failed to fetch analysis results: ${error.response?.data?.error || error.message}`
      });
    } finally {
      setLoadingResults(false);
    }
  };

  const handleStartAnalysis = async () => {
    try {
      const response = await startAnalysis();
      if (response.success) {
        setMessage({
          type: 'info',
          text: 'Analysis started successfully!'
        });
        startMonitoring();
      }
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.message || 'Failed to start analysis'
      });
    }
  };

  const handleAddAllUsers = async () => {
    try {
      const result = await addAllUsersToQueue();
      if (result.success) {
        setMessage({
          type: 'success',
          text: `Added ${result.added} users to queue`
        });
        // Fetch updated queue status
        await fetchQueueStatus();
      }
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.message || 'Failed to add users to queue'
      });
    }
  };

  const handleAddCategory = async (category) => {
    try {
      const result = await addCategoryToQueue(category);
      if (result.success) {
        setMessage({
          type: 'success',
          text: `Added ${result.added} users from ${category} category to queue`
        });
        // Fetch updated queue status
        await fetchQueueStatus();
      }
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.message || 'Failed to add category to queue'
      });
    }
  };

  const handleClearQueue = async () => {
    try {
      const result = await clearQueue();
      if (result.success) {
        setMessage({
          type: 'success',
          text: 'Queue cleared successfully'
        });
        // Fetch updated queue status
        await fetchQueueStatus();
      }
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.message || 'Failed to clear queue'
      });
    }
  };

  return (
    <div>
      {initialLoading && (
        <Card className="mb-3">
          <Card.Body className="text-center">
            <Spinner animation="border" size="sm" className="me-2" />
            <span>Checking for existing analysis results...</span>
          </Card.Body>
        </Card>
      )}

      {message.text && (
        <Alert 
          variant={message.type} 
          dismissible 
          onClose={() => setMessage({ type: '', text: '' })}
        >
          {message.text}
        </Alert>
      )}

      <QueueManagementPanel
        queueState={queueState}
        categoryStats={categoryStats}
        onAddAllUsers={handleAddAllUsers}
        onAddCategory={handleAddCategory}
        onClearQueue={handleClearQueue}
        loading={queueLoading}
        isAnalysisRunning={analysisState.status === 'in_progress'}
      />

      <ProgressMonitoring
        analysisState={analysisState}
        onStartAnalysis={handleStartAnalysis}
        isMonitoring={isMonitoring}
        queueSize={queueState.size}
      />

      {/* Manual fetch results button for debugging */}
      {analysisState.status === 'success' || analysisState.status === 'completed_with_errors' ? (
        <Card className="mb-3">
          <Card.Body className="text-center">
            <Button 
              variant="primary" 
              onClick={() => fetchAnalysisResults()}
              disabled={loadingResults}
            >
              {loadingResults ? 'Loading Results...' : 'Fetch Analysis Results (Top 1000)'}
            </Button>
          </Card.Body>
        </Card>
      ) : null}

      {resultsData && (
        <ResultsDisplay
          resultsData={resultsData}
          activeTab={activeResultTab}
          setActiveTab={setActiveResultTab}
          categoryStats={categoryStats}
        />
      )}

      {loadingResults && (
        <Card className="mt-3">
          <Card.Body className="text-center">
            <Spinner animation="border" />
            <p className="mt-2">Loading analysis results...</p>
          </Card.Body>
        </Card>
      )}
    </div>
  );
};

export default TextAnalysisTab;