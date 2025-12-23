import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Alert, Nav, Button } from 'react-bootstrap';
import QueueManager from './AnalyzeMetricsTab/QueueManager';
import AnalysisControl from './AnalyzeMetricsTab/AnalysisControl';
import ProgressMonitor from './AnalyzeMetricsTab/ProgressMonitor';
import ResultsDisplay from './AnalyzeMetricsTab/ResultsDisplay';
import { metricsAnalysisAPI, datasetAPI } from '../../../services/api';

const AnalyzeMetricsTab = ({ categoryStats, metadataDetails }) => {
  // Main state
  const [activeSection, setActiveSection] = useState('queue'); // queue, progress, results
  
  // Queue state
  const [queue, setQueue] = useState([]);
  const [queueStatus, setQueueStatus] = useState(null);
  const [loadingQueue, setLoadingQueue] = useState(false);
  
  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState(null);
  const [analysisProgress, setAnalysisProgress] = useState(null);
  
  // Results state
  const [analysisResults, setAnalysisResults] = useState(null);
  const [errors, setErrors] = useState([]);
  
  // UI state
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const pollingInterval = useRef(null);
  
  // Load queue status on mount
  useEffect(() => {
    loadQueueStatus();
    return () => {
      // Cleanup polling on unmount
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
      }
    };
  }, []);

  // Check for running analysis on mount
  useEffect(() => {
    checkAnalysisStatus();
  }, []);

  const loadQueueStatus = async () => {
    setLoadingQueue(true);
    try {
      const response = await metricsAnalysisAPI.getQueueStatus();
      if ((response?.success || response?.status === 'success') && response.data) {
        setQueueStatus(response.data);
        setQueue(response.data.queue || []);
      }
    } catch (err) {
      console.error('Error loading queue status:', err);
      setError('Failed to load queue status');
    } finally {
      setLoadingQueue(false);
    }
  };

  const checkAnalysisStatus = async () => {
    try {
      const response = await metricsAnalysisAPI.getAnalysisStatus();
      if ((response?.success || response?.status === 'success') && response.data) {
        const status = response.data;
        setAnalysisStatus(status);
        setIsAnalyzing(status.running || false);
        
        if (status.running) {
          setAnalysisProgress(status.progress);
          setActiveSection('progress');
          startPolling();
        } else if (status.status === 'completed' || status.status === 'error') {
          // Load results if analysis is complete
          await loadAnalysisResults();
        }
      }
    } catch (err) {
      console.error('Error checking analysis status:', err);
    }
  };

  const startPolling = () => {
    // Clear any existing interval
    if (pollingInterval.current) {
      clearInterval(pollingInterval.current);
    }

    // Poll every 2 seconds
    pollingInterval.current = setInterval(async () => {
      try {
        const response = await metricsAnalysisAPI.getAnalysisStatus();
        if ((response?.success || response?.status === 'success') && response.data) {
          const status = response.data;
          setAnalysisStatus(status);
          setAnalysisProgress(status.progress);
          
          // Check if analysis is complete
          if (!status.running || status.status === 'completed' || status.status === 'error') {
            stopPolling();
            setIsAnalyzing(false);
            
            // Load results automatically
            await loadAnalysisResults();
            
            // Reload queue status
            await loadQueueStatus();
            
            if (status.status === 'completed') {
              setSuccessMessage('Metrics analysis completed successfully!');
              setActiveSection('results');
            } else if (status.status === 'error') {
              setError(`Analysis stopped with ${status.errors_count || 0} errors`);
            }
          }
        }
      } catch (err) {
        console.error('Error polling analysis status:', err);
      }
    }, 2000);
  };

  const stopPolling = () => {
    if (pollingInterval.current) {
      clearInterval(pollingInterval.current);
      pollingInterval.current = null;
    }
  };

  const loadAnalysisResults = async () => {
    try {
      const response = await metricsAnalysisAPI.getAnalysisResults();
      if ((response?.success || response?.status === 'success') && response.data) {
        setAnalysisResults(response.data);
        setErrors(response.data.errors || []);
      }
    } catch (err) {
      console.error('Error loading analysis results:', err);
      setError('Failed to load analysis results');
    }
  };

  const handleAddUsersToQueue = async (igUrls) => {
    setError(null);
    try {
      const response = await metricsAnalysisAPI.addUsersToQueue(igUrls);
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Added ${response.data.added} users to queue`);
        await loadQueueStatus();
      } else {
        setError(response.message || 'Failed to add users to queue');
      }
    } catch (err) {
      console.error('Error adding users to queue:', err);
      setError(err.response?.data?.message || 'Failed to add users to queue');
    }
  };

  const handleAddCategoryToQueue = async (category) => {
    setError(null);
    try {
      const response = await metricsAnalysisAPI.addCategoryToQueue(category);
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Added ${response.data.added} users from ${category} to queue`);
        await loadQueueStatus();
      } else {
        setError(response.message || 'Failed to add category to queue');
      }
    } catch (err) {
      console.error('Error adding category to queue:', err);
      setError(err.response?.data?.message || 'Failed to add category to queue');
    }
  };

  const handleAddAllToQueue = async () => {
    setError(null);
    try {
      const response = await metricsAnalysisAPI.addAllUsersToQueue();
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Added ${response.data.added} users to queue`);
        await loadQueueStatus();
      } else {
        setError(response.message || 'Failed to add all users to queue');
      }
    } catch (err) {
      console.error('Error adding all users to queue:', err);
      setError(err.response?.data?.message || 'Failed to add all users to queue');
    }
  };

  const handleClearQueue = async () => {
    if (!window.confirm('Are you sure you want to clear the queue?')) {
      return;
    }

    setError(null);
    try {
      const response = await metricsAnalysisAPI.clearQueue();
      if (response?.success || response?.status === 'success') {
        setSuccessMessage(`Cleared ${response.data.cleared} users from queue`);
        await loadQueueStatus();
      } else {
        setError(response.message || 'Failed to clear queue');
      }
    } catch (err) {
      console.error('Error clearing queue:', err);
      setError(err.response?.data?.message || 'Failed to clear queue');
    }
  };

  const handleStartAnalysis = async () => {
    setError(null);
    setSuccessMessage(null);
    
    try {
      const response = await metricsAnalysisAPI.startAnalysis();
      if (response?.success || response?.status === 'success') {
        setIsAnalyzing(true);
        setActiveSection('progress');
        setSuccessMessage('Metrics analysis started successfully');
        startPolling();
      } else {
        setError(response.message || 'Failed to start analysis');
      }
    } catch (err) {
      console.error('Error starting analysis:', err);
      setError(err.response?.data?.message || 'Failed to start metrics analysis');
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
      {/* Navigation */}
      <Nav variant="tabs" activeKey={activeSection} className="mb-4">
        <Nav.Item>
          <Nav.Link 
            eventKey="queue" 
            onClick={() => setActiveSection('queue')}
          >
            Queue Management
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            eventKey="progress" 
            onClick={() => setActiveSection('progress')}
            className={isAnalyzing ? 'text-primary' : ''}
          >
            {isAnalyzing && '● '} Analysis Progress
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            eventKey="results" 
            onClick={() => setActiveSection('results')}
            disabled={!analysisResults}
          >
            Results
          </Nav.Link>
        </Nav.Item>
      </Nav>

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
      {activeSection === 'queue' && (
        <Row>
          <Col lg={8}>
            <QueueManager
              queueStatus={queueStatus}
              categories={getCategories()}
              onAddUsers={handleAddUsersToQueue}
              onAddCategory={handleAddCategoryToQueue}
              onAddAll={handleAddAllToQueue}
              onClearQueue={handleClearQueue}
              onRefresh={loadQueueStatus}
              loadingQueue={loadingQueue}
              isAnalyzing={isAnalyzing}
            />
          </Col>
          <Col lg={4}>
            <AnalysisControl
              queueStatus={queueStatus}
              isAnalyzing={isAnalyzing}
              onStartAnalysis={handleStartAnalysis}
              analysisStatus={analysisStatus}
            />
          </Col>
        </Row>
      )}

      {/* Progress Section */}
      {activeSection === 'progress' && (
        <Row>
          <Col>
            <ProgressMonitor
              isAnalyzing={isAnalyzing}
              analysisStatus={analysisStatus}
              analysisProgress={analysisProgress}
              onRefresh={checkAnalysisStatus}
            />
          </Col>
        </Row>
      )}

      {/* Results Section */}
      {activeSection === 'results' && (
        <ResultsDisplay
          analysisResults={analysisResults}
          errors={errors}
          onRefresh={loadAnalysisResults}
        />
      )}
    </Container>
  );
};

export default AnalyzeMetricsTab;