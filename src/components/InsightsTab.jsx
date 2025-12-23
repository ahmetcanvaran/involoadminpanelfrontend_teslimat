import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Card,
  Row,
  Col,
  Badge,
  Alert,
  Button,
  Spinner,
  ProgressBar,
  ListGroup,
  OverlayTrigger,
  Tooltip,
  Accordion,
  ButtonGroup
} from 'react-bootstrap';
import { instagramAPI } from '../services/api';
import MetricTrendChart from './charts/MetricTrendChart';
import '../styles/insights.css';

// Helper function to format numbers
const formatNumber = (num) => {
  if (!num && num !== 0) return 'N/A';
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
  return num.toFixed(2);
};

// Helper function to format percentage
const formatPercentage = (num) => {
  if (!num && num !== 0) return 'N/A';
  return `${num.toFixed(1)}%`;
};

// Helper function to parse GPT insights JSON
const parseGPTInsights = (insightsString) => {
  if (!insightsString) return null;

  try {
    // Try to parse as JSON array
    const parsed = JSON.parse(insightsString);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Validate that objects have required fields
      const isValid = parsed.every(insight =>
        insight.goal &&
        insight.action_type &&
        insight.focus_point &&
        insight.insight_en &&
        insight.insight_tr
      );
      return isValid ? parsed : null;
    }
  } catch (error) {
    console.warn('GPT insights not in JSON format, will display as plain text:', error);
  }
  return null;
};

// Helper function to get goal icon
const getGoalIcon = (goal) => {
  const iconMap = {
    'BOOST ENGAGEMENT': 'bi-graph-up-arrow',
    'GROW FOLLOWERS': 'bi-people-fill',
    'IMPROVE REACH': 'bi-broadcast',
    'IMPROVE SAVE': 'bi-bookmark-fill',
    'IMPROVE SHARE': 'bi-share-fill',
    'BOOST INFLUENCIALNESS': 'bi-star-fill'
  };
  return iconMap[goal] || 'bi-lightbulb';
};

// Helper function to get goal color
const getGoalColor = (goal) => {
  const colorMap = {
    'BOOST ENGAGEMENT': 'success',
    'GROW FOLLOWERS': 'primary',
    'IMPROVE REACH': 'info',
    'IMPROVE SAVE': 'warning',
    'IMPROVE SHARE': 'danger',
    'BOOST INFLUENCIALNESS': 'dark'
  };
  return colorMap[goal] || 'secondary';
};

// Helper function to get action type icon
const getActionIcon = (actionType) => {
  const iconMap = {
    'Recommend content idea': 'bi-lightbulb-fill',
    'Suggest content type': 'bi-layout-text-sidebar',
    'Suggest hashtag': 'bi-hash',
    'Suggest posting frequency': 'bi-calendar-check',
    'Suggest posting time': 'bi-clock-fill',
    'Reinforce posting frequency': 'bi-check-circle-fill',
    'Encourage consistency': 'bi-bullseye',
    'Intervention': 'bi-exclamation-triangle-fill'
  };
  return iconMap[actionType] || 'bi-info-circle';
};

// Helper function to highlight numbers in text
const highlightNumbers = (text) => {
  if (!text) return '';

  // Match numbers with optional decimal points, commas, and percentage/currency symbols
  const regex = /(\d+[\d,]*\.?\d*%?|€\d+[\d,]*\.?\d*|\d+[\d,]*\.?\d*)/g;

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Add text before the number
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    // Add the highlighted number
    parts.push(
      <span key={match.index} className="text-primary fw-semibold">
        {match[0]}
      </span>
    );
    lastIndex = regex.lastIndex;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts.length > 0 ? parts : text;
};

// Helper function to get comparison status and styling
const getComparisonStatus = (value) => {
  // Handle new string-based comparison values
  if (value === 'MISSED_OPPORTUNITY') {
    return {
      text: 'Missed Opportunity',
      variant: 'warning',
      icon: 'bi-exclamation-triangle-fill',
      description: 'Your performance is below competitors - potential for improvement'
    };
  }
  if (value === 'HIGH_PERFORMANCE') {
    return {
      text: 'High Performance',
      variant: 'success',
      icon: 'bi-trophy-fill',
      description: 'Your performance exceeds competitors - keep it up!'
    };
  }

  // Fallback for legacy numeric values or unknown values
  if (value === -2) return { text: 'Significantly Below', variant: 'danger', icon: 'bi-arrow-down-circle-fill' };
  if (value === -1) return { text: 'Below Average', variant: 'warning', icon: 'bi-arrow-down-circle' };
  if (value === 0) return { text: 'Average', variant: 'secondary', icon: 'bi-dash-circle' };
  if (value === 1) return { text: 'Above Average', variant: 'info', icon: 'bi-arrow-up-circle' };
  if (value === 2) return { text: 'Significantly Above', variant: 'success', icon: 'bi-arrow-up-circle-fill' };

  // Default for null or undefined values
  return { text: 'Not Available', variant: 'secondary', icon: 'bi-question-circle' };
};

const InsightsTab = ({ resultId, isInfluencer = false, isActive = false }) => {
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dataFetched, setDataFetched] = useState(false);
  const [gptInsights, setGptInsights] = useState(null);
  const [chatInput, setChatInput] = useState(null);
  const [gptPrompt, setGptPrompt] = useState(null);
  const [gptLoading, setGptLoading] = useState(false);
  const [gptError, setGptError] = useState(null);
  const [insightLanguage, setInsightLanguage] = useState('en'); // Language toggle for insights
  const [determinationMethodTab, setDeterminationMethodTab] = useState('COMPETITOR_COMPARISON'); // Determination method tab
  const [insightsStatus, setInsightsStatus] = useState(null); // Track insights generation status: not_sent, pending, success, failure
  const [insightsRequestSubmitted, setInsightsRequestSubmitted] = useState(false); // Track if we've already submitted a request for this resultId

  // Use ref for polling interval to avoid re-renders and dependency issues
  const pollingIntervalRef = useRef(null);

  // Detailed metric trends state
  const [metricTrends, setMetricTrends] = useState(null);
  const [trendsLoading, setTrendsLoading] = useState(false);
  const [trendsError, setTrendsError] = useState(null);
  const [_trendsFetched, setTrendsFetched] = useState(false);

  const fetchComparisonResults = useCallback(async () => {
    if (!resultId) {
      setError('Result ID is not available');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await instagramAPI.getComparisonResults(resultId);

      if (response.status === 'success') {
        setComparisonData(response.data);
        setDataFetched(true);
      } else {
        setError(response.message || 'Failed to load comparison results');
      }
    } catch (err) {
      console.error('Error fetching comparison results:', err);
      setError('Failed to load comparison results. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [resultId]);

  const fetchDetailedMetricTrends = useCallback(async () => {
    if (!resultId) {
      setTrendsError('Result ID is not available');
      return;
    }

    setTrendsLoading(true);
    setTrendsError(null);

    try {
      const response = await instagramAPI.getDetailedMetricTrends(resultId);

      if (response.status === 'success') {
        setMetricTrends(response.data);
        setTrendsFetched(true);
      } else {
        setTrendsError(response.message || 'Failed to load detailed metric trends');
      }
    } catch (err) {
      console.error('Error fetching detailed metric trends:', err);
      setTrendsError('Failed to load detailed metric trends. Please try again later.');
    } finally {
      setTrendsLoading(false);
    }
  }, [resultId]);

  // Poll for insights status
  const pollInsightsStatus = useCallback(async () => {
    if (!resultId) {
      console.log('No resultId, skipping insights status poll');
      return;
    }

    try {
      console.log('Polling insights status for resultId:', resultId);
      const response = await instagramAPI.getInsightsStatus(resultId);
      console.log('📊 Poll response:', response);

      // Check for both response.success and response.status === 'success'
      if ((response.success || response.status === 'success') && response.data) {
        const { status, received_response, sent_request, error_message } = response.data;

        setInsightsStatus(status);
        console.log('📊 Current status:', status);

        if (status === 'success') {
          console.log('✅ Insights generation completed successfully');
          console.log('📊 Received insights:', received_response);
          setGptInsights(received_response);
          setChatInput(sent_request || '');
          setGptPrompt('AI-Generated Performance Insights');
          setGptLoading(false);
          setGptError(null);

          // Stop polling using ref
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        } else if (status === 'failure') {
          console.error('❌ Insights generation failed:', error_message);
          setGptError(error_message || 'Failed to generate insights');
          setGptLoading(false);

          // Stop polling using ref
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        } else if (status === 'pending' || status === 'not_sent') {
          console.log('⏳ Still processing... status:', status);
          setGptLoading(true);
        }
      }
    } catch (err) {
      console.error('Error polling insights status:', err);

      // If 404, it means no insights request exists yet - submit one
      if (err.response?.status === 404) {
        console.log('No existing insights request found, will submit new request');
      } else {
        setGptError('Failed to check insights status. Please try again later.');
      }
    }
  }, [resultId]);

  // Submit insights request and start polling
  const fetchDefaultGPTPromptAndGenerateInsights = useCallback(async () => {
    if (!resultId) {
      console.log('No resultId, skipping insights fetch');
      return;
    }

    // Prevent duplicate submissions
    if (insightsRequestSubmitted) {
      console.log('Insights request already submitted for this resultId, skipping');
      return;
    }

    console.log('Starting insights generation for resultId:', resultId);
    setGptLoading(true);
    setGptError(null);

    try {
      // First, check if insights already exist by polling once
      console.log('Checking for existing insights...');
      try {
        const statusResponse = await instagramAPI.getInsightsStatus(resultId);

        // Check for both statusResponse.success and statusResponse.status === 'success'
        if ((statusResponse.success || statusResponse.status === 'success') && statusResponse.data) {
          const { status, received_response, sent_request } = statusResponse.data;

          console.log('📊 Found existing insights entry with status:', status);
          setInsightsStatus(status);
          setInsightsRequestSubmitted(true); // Mark as submitted since entry exists

          if (status === 'success') {
            // Already completed, use existing insights
            console.log('✅ Using existing completed insights');
            console.log('📊 Insights data:', received_response);
            setGptInsights(received_response);
            setChatInput(sent_request || '');
            setGptPrompt('AI-Generated Performance Insights');
            setGptLoading(false);
            return;
          } else {
            // Status is 'not_sent', 'pending', or 'failure' - just start polling
            console.log(`⏳ Insights entry exists with status '${status}', starting polling`);
            setGptLoading(true);

            // Start polling using ref - only if not already polling
            if (!pollingIntervalRef.current) {
              pollingIntervalRef.current = setInterval(pollInsightsStatus, 10000); // Poll every 10 seconds
            }
            return;
          }
        }
      } catch (statusErr) {
        // 404 means no insights exist yet, continue to submit new POST request
        if (statusErr.response?.status !== 404) {
          throw statusErr;
        }
        console.log('No existing insights found (404), will submit new POST request');
      }

      // Submit ONE POST request to create the insights entry
      console.log('Submitting POST request to /insights endpoint...');
      const response = await instagramAPI.submitInsightsRequest(resultId);
      console.log('📊 POST response:', response);

      // Check for both response.success and response.status === 'success'
      if (response.success || response.status === 'success') {
        console.log('✅ POST request submitted successfully, starting polling');
        setInsightsRequestSubmitted(true); // Mark as submitted

        // Start polling for results using ref - only if not already polling
        if (!pollingIntervalRef.current) {
          pollingIntervalRef.current = setInterval(pollInsightsStatus, 10000); // Poll every 10 seconds
        }
      } else {
        console.error('Failed to submit POST request:', response.message);
        setGptError(response.message || 'Failed to submit insights request');
        setGptLoading(false);
        setInsightsRequestSubmitted(true); // Prevent infinite loop by marking as attempted
      }
    } catch (err) {
      console.error('Error submitting insights request:', err);
      console.error('Error details:', err.response?.data || err.message);
      setGptError('Failed to generate AI insights. Please try again later.');
      setGptLoading(false);
      setInsightsRequestSubmitted(true); // Prevent infinite loop by marking as attempted
    }
  }, [resultId, pollInsightsStatus, insightsRequestSubmitted]);

  // Handle regenerating insights (Admin/Super Admin only)
  const handleRegenerateInsights = useCallback(async () => {
    if (!resultId) {
      console.log('No resultId, skipping regeneration');
      return;
    }

    console.log('Regenerating insights for resultId:', resultId);

    // Clear existing state
    setGptInsights(null);
    setChatInput(null);
    setGptPrompt(null);
    setGptError(null);
    setInsightsStatus(null);
    setGptLoading(true);

    // Clear any existing polling interval
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    try {
      // Call the regenerate endpoint (deletes existing and creates fresh)
      const response = await instagramAPI.regenerateInsights(resultId);
      console.log('📊 Regenerate response:', response);

      if (response.status === 'success') {
        console.log('✅ Regeneration request submitted successfully, starting polling');
        setInsightsRequestSubmitted(true);

        // Start polling for results
        if (!pollingIntervalRef.current) {
          pollingIntervalRef.current = setInterval(pollInsightsStatus, 10000);
        }
      } else {
        console.error('Failed to submit regeneration request:', response.message);
        setGptError(response.message || 'Failed to regenerate insights');
        setGptLoading(false);
      }
    } catch (err) {
      console.error('Error regenerating insights:', err);
      console.error('Error details:', err.response?.data || err.message);
      setGptError(err.response?.data?.message || 'Failed to regenerate AI insights. Please try again later.');
      setGptLoading(false);
    }
  }, [resultId, pollInsightsStatus]);

  // Component for displaying comparison metrics
  const ComparisonMetricCard = ({ title, value, userValue, competitorValue, description, isDataMissing = false, isMedianComparison = false }) => {
    const status = getComparisonStatus(value);

    // Calculate percentage comparison for visual display
    const percentageComparison = userValue && competitorValue
      ? Math.min((userValue / competitorValue) * 100, 200) // Cap at 200% for display
      : 0;

    // Determine if the metric shows opportunity or success
    const isOpportunity = value === 'MISSED_OPPORTUNITY';
    const isHighPerformance = value === 'HIGH_PERFORMANCE';

    return (
      <Card className={`comparison-metric-card h-100 ${isOpportunity ? 'border-warning' : isHighPerformance ? 'border-success' : ''}`}>
        <Card.Body>
          <div className="d-flex justify-content-between align-items-start mb-3">
            <h6 className="mb-0 text-dark">{title}</h6>
            <OverlayTrigger
              placement="top"
              overlay={
                <Tooltip>
                  {status.text}
                  {status.description && <div className="mt-1 small">{status.description}</div>}
                </Tooltip>
              }
            >
              <Badge bg={status.variant} className="comparison-badge">
                <i className={`bi ${status.icon} me-1`}></i>
                {status.text}
              </Badge>
            </OverlayTrigger>
          </div>

          {description && (
            <p className="text-muted small mb-3">{description}</p>
          )}

          {/* Data missing warning */}
          {isDataMissing && (
            <Alert variant="info" className="py-2 px-3 mb-3">
              <small>
                <i className="bi bi-info-circle me-1"></i>
                User engagement rate data coming soon from backend
              </small>
            </Alert>
          )}

          <div className="metric-values">
            <div className="d-flex justify-content-between mb-2">
              <span className="text-muted small">Your Performance:</span>
              <strong className={isHighPerformance ? 'text-success' : ''}>
                {isDataMissing ? (
                  <span className="text-muted">
                    <i className="bi bi-clock-history me-1"></i>
                    Pending
                  </span>
                ) : (
                  formatNumber(userValue)
                )}
              </strong>
            </div>
            <div className="d-flex justify-content-between mb-3">
              <span className="text-muted small">{isMedianComparison ? 'Competitor Median:' : 'Competitor Average:'}</span>
              <strong>{formatNumber(competitorValue)}</strong>
            </div>

            {/* Visual comparison bar */}
            {!isDataMissing && (
              <div className="comparison-bar-container">
                <ProgressBar>
                  <ProgressBar
                    variant={status.variant}
                    now={percentageComparison}
                    label={percentageComparison > 0 ? `${percentageComparison.toFixed(0)}%` : 'N/A'}
                    striped={isHighPerformance}
                    animated={isHighPerformance}
                  />
                </ProgressBar>
              </div>
            )}

            {/* Additional indicator for opportunities */}
            {!isDataMissing && isOpportunity && userValue > 0 && competitorValue > userValue && (
              <div className="mt-2">
                <small className="text-warning">
                  <i className="bi bi-lightbulb-fill me-1"></i>
                  Opportunity to improve by {((competitorValue - userValue) / userValue * 100).toFixed(0)}%
                </small>
              </div>
            )}

            {/* Success indicator for high performance */}
            {!isDataMissing && isHighPerformance && userValue > competitorValue && competitorValue > 0 && (
              <div className="mt-2">
                <small className="text-success">
                  <i className="bi bi-star-fill me-1"></i>
                  Outperforming competitors by {((userValue - competitorValue) / competitorValue * 100).toFixed(0)}%
                </small>
              </div>
            )}
          </div>
        </Card.Body>
      </Card>
    );
  };

  // Component for displaying common words
  const CommonWordsSection = ({ title, words, icon }) => {
    if (!words || Object.keys(words).length === 0) {
      return null;
    }

    // Sort words by frequency (assuming value is frequency)
    const sortedWords = Object.entries(words)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 15); // Show top 15 words

    return (
      <Card className="common-words-card h-100">
        <Card.Header className="bg-light">
          <h6 className="mb-0">
            <i className={`bi ${icon} me-2`}></i>
            {title}
          </h6>
        </Card.Header>
        <Card.Body className="p-0">
          <ListGroup variant="flush" className="words-list">
            {sortedWords.map(([word, count], index) => (
              <ListGroup.Item 
                key={word} 
                className="d-flex justify-content-between align-items-center py-2 px-3"
              >
                <span className="text-truncate me-2">
                  {index < 3 && <Badge bg="warning" className="me-2">{index + 1}</Badge>}
                  {word}
                </span>
                <Badge bg={count > 0 ? 'primary' : 'secondary'} pill>
                  {count}
                </Badge>
              </ListGroup.Item>
            ))}
          </ListGroup>
        </Card.Body>
      </Card>
    );
  };

  // useEffect hooks - defined after all callback functions
  // Fetch comparison results when component mounts or resultId changes (only if not influencer)
  useEffect(() => {
    if (resultId && !dataFetched && !isInfluencer) {
      fetchComparisonResults();
      fetchDetailedMetricTrends();
    }
  }, [resultId, isInfluencer, dataFetched, fetchComparisonResults, fetchDetailedMetricTrends]);

  // Reset submission flag when resultId changes
  useEffect(() => {
    console.log('ResultId changed, resetting insights state');
    setInsightsRequestSubmitted(false);
    setGptInsights(null);
    setGptError(null);
    setInsightsStatus(null);
    setGptLoading(false);

    // Clear any existing polling interval using ref
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, [resultId]); // ✅ FIXED: No dependency on pollingInterval

  // Automatically fetch GPT insights for all users when Insights tab becomes active
  useEffect(() => {
    if (resultId && isActive && !gptInsights && !gptLoading && !insightsRequestSubmitted) {
      console.log('Auto-fetching GPT insights - tab is now active');
      fetchDefaultGPTPromptAndGenerateInsights();
    }
  }, [resultId, isActive, gptInsights, gptLoading, insightsRequestSubmitted, fetchDefaultGPTPromptAndGenerateInsights]);

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      // Clean up the interval on unmount using ref
      if (pollingIntervalRef.current) {
        console.log('Cleaning up polling interval on unmount');
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, []); // ✅ FIXED: Empty dependencies - only runs on mount/unmount

  // Helper function to parse and format chat input
  const parseChatInput = (input) => {
    if (!input) return null;

    try {
      // Extract JSON from the string
      const jsonMatch = input.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[0];
        const jsonData = JSON.parse(jsonStr);
        return jsonData;
      }
    } catch (error) {
      console.error('Error parsing chat input JSON:', error);
    }
    return null;
  };

  // Component for rendering JSON data with collapsible sections
  const JsonRenderer = ({ data, onCollapseAll }) => {
    const [expandedKeys, setExpandedKeys] = useState({});

    const toggleExpand = useCallback((key) => {
      setExpandedKeys(prev => ({
        ...prev,
        [key]: !prev[key]
      }));
    }, []);

    // Helper function to find all keys
    const findAllKeys = useCallback((obj, prefix = 'root', value) => {
      const allKeys = {};
      const traverse = (obj, prefix) => {
        Object.keys(obj).forEach(key => {
          const fullKey = `${prefix}.${key}`;
          allKeys[fullKey] = value;
          if (typeof obj[key] === 'object' && obj[key] !== null) {
            if (Array.isArray(obj[key])) {
              obj[key].forEach((item, index) => {
                if (typeof item === 'object' && item !== null) {
                  traverse(item, `${fullKey}[${index}]`);
                }
              });
            } else {
              traverse(obj[key], fullKey);
            }
          }
        });
      };

      if (obj && typeof obj === 'object') {
        traverse(obj, prefix);
      }
      return allKeys;
    }, []);

    // Collapse all function
    const collapseAll = useCallback(() => {
      const allKeys = findAllKeys(data, 'root', false);
      setExpandedKeys(allKeys);
    }, [data, findAllKeys]);

    // Expand all function
    const expandAll = useCallback(() => {
      const allKeys = findAllKeys(data, 'root', true);
      setExpandedKeys(allKeys);
    }, [data, findAllKeys]);

    // Expose functions to parent
    React.useEffect(() => {
      if (onCollapseAll) {
        onCollapseAll({ collapseAll, expandAll });
      }
    }, [collapseAll, expandAll, onCollapseAll]);

    const renderValue = useCallback((key, value, fullKey) => {
      if (value === null || value === undefined) {
        return <span className="ms-2 text-muted">null</span>;
      }

      if (typeof value === 'object' && !Array.isArray(value)) {
        const objectKeys = Object.keys(value);
        const isExpanded = expandedKeys[fullKey] !== false; // Default to expanded for first level

        return (
          <div className="json-object-container">
            <div
              className="json-key-header d-flex align-items-center cursor-pointer"
              onClick={() => toggleExpand(fullKey)}
              style={{ cursor: 'pointer' }}
            >
              <i className={`bi bi-chevron-${isExpanded ? 'down' : 'right'} me-2 text-secondary`}></i>
              <strong className="text-primary">{key}</strong>
              <Badge bg="secondary" className="ms-2" pill>{objectKeys.length} properties</Badge>
            </div>
            {isExpanded && (
              <div className="json-nested-content" style={{ marginLeft: '25px', marginTop: '8px' }}>
                {objectKeys.map(objKey => (
                  <div key={objKey} className="mb-2">
                    {renderValue(objKey, value[objKey], `${fullKey}.${objKey}`)}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      if (Array.isArray(value)) {
        const isExpanded = expandedKeys[fullKey] !== false;

        return (
          <div className="json-array-container">
            <div
              className="json-key-header d-flex align-items-center"
              onClick={() => toggleExpand(fullKey)}
              style={{ cursor: 'pointer' }}
            >
              <i className={`bi bi-chevron-${isExpanded ? 'down' : 'right'} me-2 text-secondary`}></i>
              <strong className="text-primary">{key}</strong>
              <Badge bg="info" className="ms-2" pill>{value.length} items</Badge>
            </div>
            {isExpanded && (
              <div className="json-nested-content" style={{ marginLeft: '25px', marginTop: '8px' }}>
                {value.map((item, index) => (
                  <div key={index} className="mb-2">
                    <Badge bg="secondary" className="me-2">{index}</Badge>
                    {typeof item === 'object' ? (
                      renderValue(`Item ${index}`, item, `${fullKey}[${index}]`)
                    ) : (
                      <span className="text-muted">{String(item)}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      // Primitive values
      return (
        <div className="json-primitive d-inline-flex align-items-center">
          <strong className="text-primary me-2">{key}:</strong>
          <span className="text-muted">
            {typeof value === 'number' ? formatNumber(value) : String(value)}
          </span>
        </div>
      );
    }, [expandedKeys, toggleExpand]);

    if (typeof data !== 'object' || data === null) {
      return <span className="text-muted">{String(data)}</span>;
    }

    return (
      <div className="json-root">
        {Object.entries(data).map(([key, value]) => (
          <div key={key} className="mb-2">
            {renderValue(key, value, `root.${key}`)}
          </div>
        ))}
      </div>
    );
  };

  // Component for individual insight card
  const InsightCard = ({ insight, language }) => {
    const { goal, action_type, focus_point, insight_en, insight_tr } = insight;
    const displayText = language === 'tr' ? insight_tr : insight_en;
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
      navigator.clipboard.writeText(displayText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <Card className={`insight-card border-${getGoalColor(goal)} mb-3 shadow-sm`}>
        <Card.Header className={`bg-${getGoalColor(goal)} bg-opacity-10 border-${getGoalColor(goal)}`}>
          <div className="d-flex justify-content-between align-items-center">
            <h6 className={`mb-0 text-${getGoalColor(goal)}`}>
              <i className={`${getGoalIcon(goal)} me-2`}></i>
              {goal}
            </h6>
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={handleCopy}
              className="py-0 px-2"
              title="Copy insight"
            >
              <i className={`bi ${copied ? 'bi-check2' : 'bi-clipboard'} small`}></i>
            </Button>
          </div>
        </Card.Header>
        <Card.Body>
          <div className="mb-3">
            <Badge bg={getGoalColor(goal)} className="me-2">
              <i className={`${getActionIcon(action_type)} me-1`}></i>
              {action_type}
            </Badge>
            <Badge bg="secondary" className="me-2">
              <i className="bi bi-bullseye me-1"></i>
              {focus_point}
            </Badge>
          </div>
          <p className="insight-text mb-0" style={{ lineHeight: '1.7', fontSize: '0.95rem' }}>
            {highlightNumbers(displayText)}
          </p>
        </Card.Body>
      </Card>
    );
  };

  // Component for structured insights display
  const StructuredInsightsDisplay = ({ insights, language }) => {
    // Group insights by determination_method
    const competitorInsights = insights.filter(i => i.determination_method === 'COMPETITOR_COMPARISON');
    const trendInsights = insights.filter(i => i.determination_method === 'USER_TREND_ANALYSIS');

    // Determine which tabs to show
    const hasCompetitorInsights = competitorInsights.length > 0;
    const hasTrendInsights = trendInsights.length > 0;

    // Get the active insights based on current tab
    const activeInsights = determinationMethodTab === 'COMPETITOR_COMPARISON'
      ? competitorInsights
      : trendInsights;

    return (
      <div className="structured-insights">
        <div className="mb-4">
          <h5 className="mb-3">
            <i className="bi bi-stars me-2 text-warning"></i>
            AI-Generated Action Plan
          </h5>

          {/* Determination Method Tabs */}
          {(hasCompetitorInsights && hasTrendInsights) && (
            <div className="mb-3">
              <ButtonGroup className="w-100">
                <Button
                  variant={determinationMethodTab === 'COMPETITOR_COMPARISON' ? 'primary' : 'outline-primary'}
                  onClick={() => setDeterminationMethodTab('COMPETITOR_COMPARISON')}
                  className="d-flex align-items-center justify-content-center flex-fill"
                >
                  <i className="bi bi-people me-2"></i>
                  Similar Accounts Comparison
                  <Badge bg="light" text="dark" className="ms-2">{competitorInsights.length}</Badge>
                </Button>
                <Button
                  variant={determinationMethodTab === 'USER_TREND_ANALYSIS' ? 'primary' : 'outline-primary'}
                  onClick={() => setDeterminationMethodTab('USER_TREND_ANALYSIS')}
                  className="d-flex align-items-center justify-content-center flex-fill"
                >
                  <i className="bi bi-graph-down me-2"></i>
                  Trend Analysis
                  <Badge bg="light" text="dark" className="ms-2">{trendInsights.length}</Badge>
                </Button>
              </ButtonGroup>
            </div>
          )}

          {/* Language Toggle */}
          <div className="d-flex justify-content-end">
            <ButtonGroup size="sm">
              <Button
                variant={language === 'en' ? 'primary' : 'outline-primary'}
                onClick={() => setInsightLanguage('en')}
              >
                <i className="bi bi-globe me-1"></i>
                English
              </Button>
              <Button
                variant={language === 'tr' ? 'primary' : 'outline-primary'}
                onClick={() => setInsightLanguage('tr')}
              >
                <i className="bi bi-globe me-1"></i>
                Türkçe
              </Button>
            </ButtonGroup>
          </div>
        </div>

        {/* Display active insights */}
        {activeInsights.length > 0 ? (
          <>
            <Row>
              {activeInsights.map((insight, index) => (
                <Col key={index} lg={6} className="mb-3">
                  <InsightCard insight={insight} language={language} />
                </Col>
              ))}
            </Row>

            <Alert variant="info" className="mt-3">
              <small>
                <i className="bi bi-info-circle me-2"></i>
                {determinationMethodTab === 'COMPETITOR_COMPARISON'
                  ? 'These insights are based on comparing your performance with competitors in your segment'
                  : 'These insights are based on analyzing your performance trends over time'}
              </small>
            </Alert>
          </>
        ) : (
          <Alert variant="info">
            <i className="bi bi-info-circle me-2"></i>
            No insights available for this category
          </Alert>
        )}
      </div>
    );
  };

  // Render function for displaying GPT insights
  const renderGPTInsightsDisplay = () => {
    if (!gptInsights) return null;

    // Try to parse as structured JSON insights
    const parsedInsights = parseGPTInsights(gptInsights);
    const parsedChatInput = parseChatInput(chatInput);
    let jsonControlsRef = null;

    // If we have structured insights, display them beautifully
    if (parsedInsights && Array.isArray(parsedInsights)) {
      return (
        <Card className="gpt-insights-card mt-4">
          <Card.Header className="bg-gradient" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <h5 className="mb-0 text-white">
              <i className="bi bi-stars me-2"></i>
              AI-Generated Insights
            </h5>
          </Card.Header>
          <Card.Body>
            {/* Prompt Section - Only show for admin users, not influencers */}
            {gptPrompt && !isInfluencer && (
              <Accordion className="mb-4">
                <Accordion.Item eventKey="0">
                  <Accordion.Header>
                    <i className="bi bi-question-circle me-2"></i>
                    View Your Question
                  </Accordion.Header>
                  <Accordion.Body>
                    <div className="p-2">
                      {gptPrompt.split('\n').map((paragraph, index) => {
                        if (paragraph.trim()) {
                          return (
                            <p key={index} className={index === gptPrompt.split('\n').filter(p => p.trim()).length - 1 ? 'mb-0' : 'mb-2'}>
                              {paragraph}
                            </p>
                          );
                        }
                        return null;
                      })}
                    </div>
                  </Accordion.Body>
                </Accordion.Item>
              </Accordion>
            )}

            {/* Structured Insights Display */}
            <StructuredInsightsDisplay insights={parsedInsights} language={insightLanguage} />

            {/* Analysis Input Section - Collapsible - Only show for admin users, not influencers */}
            {chatInput && !isInfluencer && (
              <Accordion className="mt-4">
                <Accordion.Item eventKey="0">
                  <Accordion.Header>
                    <i className="bi bi-database me-2"></i>
                    View Analysis Data Used
                  </Accordion.Header>
                  <Accordion.Body>
                    <div className="d-flex justify-content-end mb-3">
                      {parsedChatInput && (
                        <div>
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => jsonControlsRef && jsonControlsRef.expandAll()}
                            className="me-2"
                          >
                            <i className="bi bi-arrows-expand me-1"></i>
                            Expand All
                          </Button>
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => jsonControlsRef && jsonControlsRef.collapseAll()}
                          >
                            <i className="bi bi-arrows-collapse me-1"></i>
                            Collapse All
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="chat-input-content p-3 bg-light rounded" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                      {parsedChatInput ? (
                        <div className="json-display">
                          <JsonRenderer
                            data={parsedChatInput}
                            onCollapseAll={(controls) => { jsonControlsRef = controls; }}
                          />
                        </div>
                      ) : (
                        chatInput.split('\n').map((paragraph, index) => {
                          if (paragraph.trim()) {
                            return (
                              <p key={index} className="mb-2 small">
                                {paragraph}
                              </p>
                            );
                          }
                          return null;
                        })
                      )}
                    </div>
                  </Accordion.Body>
                </Accordion.Item>
              </Accordion>
            )}
          </Card.Body>
        </Card>
      );
    }

    // Fallback to plain text display for non-JSON responses
    return (
      <Card className="gpt-insights-card mt-4">
        <Card.Header className="bg-success text-white">
          <h6 className="mb-0">
            <i className="bi bi-stars me-2"></i>
            AI-Generated Insights
          </h6>
        </Card.Header>
        <Card.Body>
          {/* Prompt Section */}
          {gptPrompt && (
            <div className="mb-4">
              <h6 className="text-muted mb-3">
                <i className="bi bi-question-circle me-2"></i>
                User Question
              </h6>
              <div className="p-3 bg-light rounded border">
                {gptPrompt.split('\n').map((paragraph, index) => {
                  if (paragraph.trim()) {
                    return (
                      <p key={index} className={index === gptPrompt.split('\n').filter(p => p.trim()).length - 1 ? 'mb-0' : 'mb-2'}>
                        {paragraph}
                      </p>
                    );
                  }
                  return null;
                })}
              </div>
            </div>
          )}

          {/* Analysis Input Section */}
          {chatInput && (
            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="text-muted mb-0">
                  <i className="bi bi-chat-left-dots me-2"></i>
                  Analysis Input
                </h6>
                {parsedChatInput && (
                  <div>
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={() => jsonControlsRef && jsonControlsRef.expandAll()}
                      className="me-2"
                    >
                      <i className="bi bi-arrows-expand me-1"></i>
                      Expand All
                    </Button>
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => jsonControlsRef && jsonControlsRef.collapseAll()}
                    >
                      <i className="bi bi-arrows-collapse me-1"></i>
                      Collapse All
                    </Button>
                  </div>
                )}
              </div>
              <div className="chat-input-content p-3 bg-light rounded" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {parsedChatInput ? (
                  <div className="json-display">
                    <JsonRenderer
                      data={parsedChatInput}
                      onCollapseAll={(controls) => { jsonControlsRef = controls; }}
                    />
                  </div>
                ) : (
                  chatInput.split('\n').map((paragraph, index) => {
                    if (paragraph.trim()) {
                      return (
                        <p key={index} className="mb-2 small">
                          {paragraph}
                        </p>
                      );
                    }
                    return null;
                  })
                )}
              </div>
            </div>
          )}

          {/* AI Response Section */}
          <div className="mb-4">
            <h6 className="text-muted mb-3">
              <i className="bi bi-lightbulb me-2"></i>
              AI Response
            </h6>
            <div className="gpt-insights-content p-3 border rounded">
              {gptInsights.split('\n').map((paragraph, index) => {
                if (paragraph.trim()) {
                  return (
                    <p key={index} className="mb-3">
                      {paragraph}
                    </p>
                  );
                }
                return null;
              })}
            </div>
          </div>

          <hr />
          <div className="d-flex justify-content-between align-items-center">
            <small className="text-muted">
              <i className="bi bi-info-circle me-1"></i>
              Generated using AI based on your metrics
            </small>
            <Button
              variant="outline-success"
              size="sm"
              onClick={() => {
                const text = `User Question:\n${gptPrompt || ''}\n\nAnalysis Input:\n${chatInput || ''}\n\nAI Response:\n${gptInsights}`;
                navigator.clipboard.writeText(text);
              }}
            >
              <i className="bi bi-clipboard me-1"></i>
              Copy All
            </Button>
          </div>
        </Card.Body>
      </Card>
    );
  };

  // If user is influencer, show GPT insights only (check this FIRST before comparison data)
  if (isInfluencer) {
    console.log('Rendering influencer view - gptLoading:', gptLoading, 'gptInsights:', !!gptInsights, 'gptError:', gptError);

    return (
      <div className="insights-tab-container">
        {/* Welcome message for influencers */}
        <Alert variant="primary" className="mb-4">
          <div className="d-flex align-items-center">
            <i className="bi bi-stars display-6 me-3"></i>
            <div>
              <h5 className="mb-1">AI-Powered Performance Insights</h5>
              <p className="mb-0">Get personalized recommendations to improve your Instagram performance based on your metrics and competitor analysis.</p>
            </div>
          </div>
        </Alert>

        {/* Loading state */}
        {gptLoading && !gptInsights && (
          <Card className="text-center py-5">
            <Card.Body>
              <Spinner animation="border" variant="primary" className="mb-3" />
              <h5>Analyzing Your Performance...</h5>
              <p className="text-muted mb-0">Our AI is generating personalized insights for you. This may take a moment.</p>
              {insightsStatus && (
                <div className="mt-3">
                  <Badge
                    bg={
                      insightsStatus === 'success' ? 'success' :
                      insightsStatus === 'pending' ? 'warning' :
                      insightsStatus === 'failure' ? 'danger' :
                      'secondary'
                    }
                    className="px-3 py-2"
                  >
                    <i className={`bi ${
                      insightsStatus === 'success' ? 'bi-check-circle' :
                      insightsStatus === 'pending' ? 'bi-hourglass-split' :
                      insightsStatus === 'failure' ? 'bi-x-circle' :
                      'bi-clock'
                    } me-2`}></i>
                    Status: {insightsStatus === 'not_sent' ? 'Queued' : insightsStatus.charAt(0).toUpperCase() + insightsStatus.slice(1)}
                  </Badge>
                </div>
              )}
            </Card.Body>
          </Card>
        )}

        {/* Error state */}
        {gptError && !gptInsights && (
          <Alert variant="danger" className="mb-4">
            <i className="bi bi-exclamation-triangle me-2"></i>
            <strong>Error:</strong> {gptError}
            <div className="mt-2">
              <Button
                variant="outline-danger"
                size="sm"
                onClick={fetchDefaultGPTPromptAndGenerateInsights}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {/* GPT Insights Display */}
        {renderGPTInsightsDisplay()}
      </div>
    );
  }

  // Admin/Super Admin only sections below
  // Loading state
  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" className="mb-3" />
        <p className="text-muted">Loading comparison insights...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Alert variant="danger" className="m-3">
        <i className="bi bi-exclamation-triangle me-2"></i>
        <strong>Error:</strong> {error}
        <Button
          variant="outline-danger"
          size="sm"
          className="ms-3"
          onClick={fetchComparisonResults}
        >
          <i className="bi bi-arrow-clockwise me-1"></i>
          Retry
        </Button>
      </Alert>
    );
  }

  // No data state
  if (!comparisonData && !loading) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-graph-up-arrow display-4 text-muted mb-3"></i>
        <h5>No Comparison Data Available</h5>
        <p className="text-muted">Click the button below to generate comparison insights</p>
        <Button variant="primary" onClick={fetchComparisonResults}>
          <i className="bi bi-bar-chart-line me-2"></i>
          Generate Insights
        </Button>
      </div>
    );
  }

  const {
    avg_engagement_comparison,
    avg_follower_count_comparison,
    common_words_results,
    compared_raw_values,
    engagement_rate_comparison,
    feed_avg_engagement_comparison,
    feed_engagement_comparison,
    follower_count_comparison,
    reels_avg_engagement_comparison,
    reels_engagement_comparison
  } = comparisonData || {};

  return (
    <div className="insights-tab-container">
      {/* Overall Performance Metrics */}
      <div className="mb-4">
        <h5 className="mb-3">
          <i className="bi bi-graph-up me-2"></i>
          Overall Performance Metrics
        </h5>

        <Row className="g-3 mb-4">
          <Col lg={6} md={6}>
            <ComparisonMetricCard
              title="Average Engagement Comparison"
              value={avg_engagement_comparison}
              userValue={compared_raw_values?.user_engagement_rate}
              competitorValue={compared_raw_values?.competitor_avg_engagement}
              description="Your average engagement rate vs competitor average engagement"
            />
          </Col>

          <Col lg={6} md={6}>
            <ComparisonMetricCard
              title="Engagement Rate Comparison"
              value={engagement_rate_comparison}
              userValue={compared_raw_values?.user_median_engagement_rate}
              competitorValue={compared_raw_values?.competitor_median_engagement}
              description="Your median engagement rate vs competitor median engagement"
              isMedianComparison={true}
            />
          </Col>
        </Row>

        <Row className="g-3 mb-4">
          <Col lg={6} md={6}>
            <ComparisonMetricCard
              title="Average Follower Count Comparison"
              value={avg_follower_count_comparison}
              userValue={compared_raw_values?.user_followers_count}
              competitorValue={compared_raw_values?.competitor_avg_followers}
              description="Your followers vs competitor average followers"
            />
          </Col>

          <Col lg={6} md={6}>
            <ComparisonMetricCard
              title="Follower Count Comparison"
              value={follower_count_comparison}
              userValue={compared_raw_values?.user_followers_count}
              competitorValue={compared_raw_values?.competitor_median_followers}
              description="Your followers vs competitor median followers"
              isMedianComparison={true}
            />
          </Col>
        </Row>
      </div>

      {/* Feed Performance Metrics */}
      <div className="mb-4">
        <h5 className="mb-3">
          <i className="bi bi-grid-3x3 me-2"></i>
          Feed Performance Metrics
        </h5>

        <Row className="g-3 mb-4">
          <Col lg={6}>
            <ComparisonMetricCard
              title="Feed Average Engagement Comparison"
              value={feed_avg_engagement_comparison}
              userValue={compared_raw_values?.user_feed_avg_engagement_rate * 100}
              competitorValue={compared_raw_values?.competitor_avg_engagement}
              description="Your feed average engagement rate vs competitor average"
              isDataMissing={!compared_raw_values?.user_feed_avg_engagement_rate}
            />
          </Col>

          <Col lg={6}>
            <ComparisonMetricCard
              title="Feed Engagement Comparison"
              value={feed_engagement_comparison}
              userValue={compared_raw_values?.user_feed_median_engagement_rate}
              competitorValue={compared_raw_values?.competitor_median_engagement}
              description="Your feed median engagement rate vs competitor median"
              isDataMissing={!compared_raw_values?.user_feed_median_engagement_rate}
              isMedianComparison={true}
            />
          </Col>
        </Row>
      </div>

      {/* Reels Performance Metrics */}
      <div className="mb-4">
        <h5 className="mb-3">
          <i className="bi bi-play-circle me-2"></i>
          Reels Performance Metrics
        </h5>

        <Row className="g-3 mb-4">
          <Col lg={6}>
            <ComparisonMetricCard
              title="Reels Average Engagement Comparison"
              value={reels_avg_engagement_comparison}
              userValue={compared_raw_values?.user_reels_avg_engagement_rate * 100}
              competitorValue={compared_raw_values?.competitor_avg_engagement}
              description="Your reels average engagement rate vs competitor average"
              isDataMissing={!compared_raw_values?.user_reels_avg_engagement_rate}
            />
          </Col>

          <Col lg={6}>
            <ComparisonMetricCard
              title="Reels Engagement Comparison"
              value={reels_engagement_comparison}
              userValue={compared_raw_values?.user_reels_median_engagement_rate}
              competitorValue={compared_raw_values?.competitor_median_engagement}
              description="Your reels median engagement rate vs competitor median"
              isDataMissing={!compared_raw_values?.user_reels_median_engagement_rate}
              isMedianComparison={true}
            />
          </Col>
        </Row>
      </div>

      {/* Common Words Analysis */}
      {common_words_results && (
        <div className="mb-4">
          <h5 className="mb-3">
            <i className="bi bi-chat-quote me-2"></i>
            Content Analysis
          </h5>

          <Row>
            <Col lg={4} className="mb-3">
              <CommonWordsSection
                title="Common Bio Keywords"
                words={common_words_results.common_bio_words}
                icon="bi-person-lines-fill"
              />
            </Col>

            <Col lg={4} className="mb-3">
              <CommonWordsSection
                title="Popular Hashtags"
                words={common_words_results.common_hashtags}
                icon="bi-hash"
              />
            </Col>

            <Col lg={4} className="mb-3">
              <CommonWordsSection
                title="Frequent Post Words"
                words={common_words_results.common_post_words}
                icon="bi-file-text"
              />
            </Col>
          </Row>
        </div>
      )}

      {/* Detailed Metric Trends */}
      {metricTrends && (
        <div className="mb-4">
          <h5 className="mb-3">
            <i className="bi bi-graph-up-arrow me-2"></i>
            Detailed Metric Trends & Linear Regression
          </h5>

          {trendsLoading && (
            <div className="text-center py-3">
              <Spinner animation="border" variant="primary" size="sm" className="me-2" />
              <span className="text-muted">Loading metric trends...</span>
            </div>
          )}

          {trendsError && (
            <Alert variant="warning" className="mb-3">
              <i className="bi bi-exclamation-triangle me-2"></i>
              {trendsError}
            </Alert>
          )}

          {!trendsLoading && !trendsError && (
            <>
              <Row className="g-3 mb-4">
                <Col lg={6}>
                  <MetricTrendChart
                    trendData={metricTrends.follower_trend}
                    title="Follower Growth Trend"
                    color="#0d6efd"
                    metricName="followers"
                  />
                </Col>
                <Col lg={6}>
                  <MetricTrendChart
                    trendData={metricTrends.engagement_trend}
                    title="Engagement Trend"
                    color="#198754"
                    metricName="engagement"
                  />
                </Col>
              </Row>

              <Row className="g-3 mb-4">
                <Col lg={6}>
                  <MetricTrendChart
                    trendData={metricTrends.saves_trend}
                    title="Saves Trend"
                    color="#ffc107"
                    metricName="saves"
                  />
                </Col>
                <Col lg={6}>
                  <MetricTrendChart
                    trendData={metricTrends.shares_trend}
                    title="Shares Trend"
                    color="#dc3545"
                    metricName="shares"
                  />
                </Col>
              </Row>

              <Row className="g-3 mb-4">
                <Col lg={6}>
                  <MetricTrendChart
                    trendData={metricTrends.reach_trend}
                    title="Reach Trend"
                    color="#0dcaf0"
                    metricName="reach"
                  />
                </Col>
                <Col lg={6}>
                  <MetricTrendChart
                    trendData={metricTrends.influencialness_trend}
                    title="Influencialness Trend"
                    color="#6f42c1"
                    metricName="influencialness"
                  />
                </Col>
              </Row>

              <Alert variant="info" className="mb-3">
                <small>
                  <i className="bi bi-info-circle me-2"></i>
                  These trends show linear regression analysis of metrics over time.
                  The "Days" axis represents days since the earliest data point.
                  The trend line equation (y = mx + b) can be used to predict future values.
                </small>
              </Alert>
            </>
          )}
        </div>
      )}

      {/* Detailed Raw Values */}
      <Accordion className="mb-4">
        <Accordion.Item eventKey="0">
          <Accordion.Header>
            <i className="bi bi-table me-2"></i>
            View Detailed Metrics
          </Accordion.Header>
          <Accordion.Body>
            <Row>
              <Col md={6}>
                <h6 className="mb-3">Your Metrics</h6>
                <ListGroup variant="flush" className="small">
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Followers:</span>
                    <strong>{formatNumber(compared_raw_values?.user_followers_count)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Engagement Rate:</span>
                    <strong>{formatPercentage(compared_raw_values?.user_engagement_rate)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Feed Avg Interaction:</span>
                    <strong>{formatNumber(compared_raw_values?.user_feed_avg_interaction)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Feed Avg Views:</span>
                    <strong>{formatNumber(compared_raw_values?.user_feed_avg_views)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Reels Avg Interaction:</span>
                    <strong>{formatNumber(compared_raw_values?.user_reels_avg_interaction)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Reels Avg Views:</span>
                    <strong>{formatNumber(compared_raw_values?.user_reels_avg_views)}</strong>
                  </ListGroup.Item>
                </ListGroup>
              </Col>

              <Col md={6}>
                <h6 className="mb-3">Competitor Averages</h6>
                <ListGroup variant="flush" className="small">
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Avg Followers:</span>
                    <strong>{formatNumber(compared_raw_values?.competitor_avg_followers)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Median Followers:</span>
                    <strong>{formatNumber(compared_raw_values?.competitor_median_followers)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Avg Engagement:</span>
                    <strong>{formatNumber(compared_raw_values?.competitor_avg_engagement)}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Median Engagement:</span>
                    <strong>{formatNumber(compared_raw_values?.competitor_median_engagement)}</strong>
                  </ListGroup.Item>
                </ListGroup>
              </Col>
            </Row>
          </Accordion.Body>
        </Accordion.Item>
      </Accordion>

      {/* AI Insights Section */}
      <div className="mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="mb-0">
            <i className="bi bi-stars me-2"></i>
            AI-Powered Insights
          </h5>
          {gptInsights && !gptLoading && !isInfluencer && (
            <Button
              variant="outline-primary"
              size="sm"
              onClick={handleRegenerateInsights}
              className="btn-regenerate-insights"
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              Regenerate Insights
            </Button>
          )}
        </div>

        {/* Loading state */}
        {gptLoading && !gptInsights && (
          <Card className="text-center py-5">
            <Card.Body>
              <Spinner animation="border" variant="primary" className="mb-3" />
              <h5>Generating AI Insights...</h5>
              <p className="text-muted mb-0">Our AI is analyzing your performance data. This may take a moment.</p>
              {insightsStatus && (
                <div className="mt-3">
                  <Badge
                    bg={
                      insightsStatus === 'success' ? 'success' :
                      insightsStatus === 'pending' ? 'warning' :
                      insightsStatus === 'failure' ? 'danger' :
                      'secondary'
                    }
                    className="px-3 py-2"
                  >
                    <i className={`bi ${
                      insightsStatus === 'success' ? 'bi-check-circle' :
                      insightsStatus === 'pending' ? 'bi-hourglass-split' :
                      insightsStatus === 'failure' ? 'bi-x-circle' :
                      'bi-clock'
                    } me-2`}></i>
                    Status: {insightsStatus === 'not_sent' ? 'Queued' : insightsStatus.charAt(0).toUpperCase() + insightsStatus.slice(1)}
                  </Badge>
                </div>
              )}
            </Card.Body>
          </Card>
        )}

        {/* Error state */}
        {gptError && !gptInsights && (
          <Alert variant="danger" className="mb-4">
            <i className="bi bi-exclamation-triangle me-2"></i>
            <strong>Error:</strong> {gptError}
            <div className="mt-2">
              <Button
                variant="outline-danger"
                size="sm"
                onClick={() => {
                  setGptError(null);
                  setInsightsRequestSubmitted(false);
                  fetchDefaultGPTPromptAndGenerateInsights();
                }}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        {/* GPT Insights Display */}
        {renderGPTInsightsDisplay()}
      </div>
    </div>
  );
};

export default InsightsTab;