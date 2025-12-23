import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Container, 
  Card, 
  Alert, 
  Spinner, 
  Button, 
  Row, 
  Col,
  Badge,
  Table,
  ProgressBar,
  ListGroup,
  Tabs,
  Tab,
  Pagination,
  ButtonGroup,
  ToggleButton
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { useAuth } from '../contexts/AuthContext';
import { instagramAPI } from '../services/api';
import FollowerTimelineChart from '../components/charts/FollowerTimelineChart';
import MediaEngagementChart from '../components/charts/MediaEngagementChart';
import MediaValueChart from '../components/charts/MediaValueChart';
import ContentTypeComparison from '../components/charts/ContentTypeComparison';
import PostFrequencyChart from '../components/charts/PostFrequencyChart';
import FollowerAttributionChart from '../components/charts/FollowerAttributionChart';
import AttributionPercentageChart from '../components/charts/AttributionPercentageChart';
import AttributionMetricsCard from '../components/charts/AttributionMetricsCard';
import InferenceDataTab from '../components/InferenceDataTab';
import InsightsTab from '../components/InsightsTab';
import DemographicsTab from '../components/InstagramAnalysisResults/tabs/DemographicsTab';
import GrowthAnalysisTab from '../components/InstagramAnalysisResults/tabs/GrowthAnalysisTab';
import MediaKitTab from '../components/InstagramAnalysisResults/tabs/MediaKitTab';
import { getChartDataByInterval, getDateKeyByInterval } from '../utils/chartDataUtils';
import { aggregateMediaDataByInterval } from '../utils/mediaChartUtils';
import {
  mergeFollowerMediaData,
  aggregateAttributionByInterval,
  calculateAttributionPercentages,
  calculateAttributionSummary
} from '../utils/followerAttributionUtils';
import {
  formatDate,
  formatDateTime,
  formatDateShort,
  formatDateTimeFull,
  formatDateLocale,
  formatDateTimeLocale,
  formatRelativeTime
} from '../utils/dateFormatUtils';
import '../styles/charts.css';

const InstagramAnalysisResult = () => {
  const { resultId, igUserId } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isInfluencer } = useAuth();

  console.log('InstagramAnalysisResult params:', { resultId, igUserId, pathname: window.location.pathname });

  // Redirect if not admin or influencer
  if (!isAdmin && !isInfluencer) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="danger">
            <i className="bi bi-exclamation-triangle me-2"></i>
            You don't have permission to access this page. Admin or Influencer/Creator access required.
          </Alert>
        </Container>
      </>
    );
  }

  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [chartInterval, setChartInterval] = useState('daily'); // State for follower chart interval
  const [mediaChartInterval, setMediaChartInterval] = useState('daily'); // State for media chart interval

  // Media list state
  const [allMediaList, setAllMediaList] = useState([]); // Store all media
  const [mediaList, setMediaList] = useState([]); // Current page media
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaTotalPages, setMediaTotalPages] = useState(0);
  const [mediaPerPage] = useState(20);

  // Top performers sort metrics
  const [feedSortMetric, setFeedSortMetric] = useState('value');
  const [reelsSortMetric, setReelsSortMetric] = useState('value');

  useEffect(() => {
    fetchAnalysisResult();
  }, [resultId, igUserId]);

  useEffect(() => {
    if ((activeTab === 'media' || activeTab === 'mediaPerformance') && analysisResult && allMediaList.length === 0) {
      fetchMediaList();
    }
  }, [activeTab, analysisResult]);

  // Handle client-side pagination when page changes
  useEffect(() => {
    if (allMediaList.length > 0) {
      const startIndex = (mediaPage - 1) * mediaPerPage;
      const endIndex = startIndex + mediaPerPage;
      const currentPageMedia = allMediaList.slice(startIndex, endIndex);
      setMediaList(currentPageMedia);
    }
  }, [mediaPage, allMediaList, mediaPerPage]);

  const fetchAnalysisResult = async () => {
    try {
      setLoading(true);
      setError('');

      let response;
      let analysisData;

      if (igUserId) {
        console.log('Fetching analysis result for igUserId:', igUserId); // Debug log
        response = await instagramAPI.getAnalysisResultsByUser(igUserId);
        console.log('Analysis Results for igUserId:', igUserId, response); // Debug log

        // For the user endpoint, response.data is an array, get the first (most recent) result
        if (response.status === 'success' && Array.isArray(response.data) && response.data.length > 0) {
          analysisData = response.data[0];
        } else {
          setError('No analysis results found for this user.');
          setLoading(false);
          return;
        }
      } else if (resultId) {
        console.log('Fetching analysis result for resultId:', resultId); // Debug log
        response = await instagramAPI.getAnalysisResultById(resultId);
        console.log('Analysis Result for resultId:', resultId, response); // Debug log

        // For the result endpoint, response.data is a single object
        if (response.status === 'success') {
          analysisData = response.data;
        } else {
          setError(response.message || 'Failed to load analysis result');
          setLoading(false);
          return;
        }
      } else {
        setError('No resultId or igUserId provided');
        setLoading(false);
        return;
      }

      // Set the analysis result data
      setAnalysisResult(analysisData);
      console.log('Analysis data set:', analysisData);

    } catch (err) {
      console.error('Error fetching analysis result:', err);

      // Handle specific error cases
      if (err.response?.status === 404) {
        setError('Analysis result not found. This result may not exist or the analysis may still be in progress.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view this analysis result.');
      } else {
        setError(err.response?.data?.message || 'Failed to load analysis result. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchMediaList = async () => {
    try {
      setMediaLoading(true);
      setMediaError('');

      // Get the result_id from analysisResult state
      const currentResultId = analysisResult?.result_id;

      if (!currentResultId) {
        setMediaError('No result ID available for fetching media');
        setMediaLoading(false);
        return;
      }

      console.log('Fetching media for result_id:', currentResultId); // Debug log

      // Fetch all media items using pagination
      let allMedia = [];
      let offset = 0;
      const limit = 100;
      let hasMore = true;

      while (hasMore) {
        const params = {
          limit,
          offset
        };

        const response = await instagramAPI.getMediaByResult(currentResultId, params);

        if (response.status === 'success') {
          const mediaData = response.data || [];

          if (mediaData.length === 0) {
            hasMore = false;
          } else {
            allMedia = [...allMedia, ...mediaData];
            offset += limit;

            // If we got fewer items than the limit, we've reached the end
            if (mediaData.length < limit) {
              hasMore = false;
            }
          }
        } else {
          setMediaError(response.message || 'Failed to load media list');
          hasMore = false;
        }
      }

      console.log(`Media data received: ${allMedia.length} total items`); // Debug log
      setAllMediaList(allMedia);

      // Calculate pagination
      const totalPages = Math.ceil(allMedia.length / mediaPerPage);
      setMediaTotalPages(totalPages);

      // Set first page
      const firstPageMedia = allMedia.slice(0, mediaPerPage);
      setMediaList(firstPageMedia);

    } catch (err) {
      console.error('Error fetching media list:', err);
      setMediaError('Failed to load media list. This feature may not be implemented yet.');
    } finally {
      setMediaLoading(false);
    }
  };

  // Media List Component
  const MediaListComponent = () => {
    const [scrollPosition, setScrollPosition] = useState(0);
    const [isScrollable, setIsScrollable] = useState(false);
    const scrollContainerRef = useRef(null);

    useEffect(() => {
      const checkScrollability = () => {
        if (scrollContainerRef.current) {
          const { scrollWidth, clientWidth } = scrollContainerRef.current;
          setIsScrollable(scrollWidth > clientWidth);
        }
      };

      checkScrollability();
      window.addEventListener('resize', checkScrollability);

      return () => {
        window.removeEventListener('resize', checkScrollability);
      };
    }, [mediaList]);

    const handleScroll = (e) => {
      const container = e.target;
      const scrollLeft = container.scrollLeft;
      const scrollWidth = container.scrollWidth;
      const clientWidth = container.clientWidth;

      setScrollPosition(scrollLeft);

      // Update shadow indicators
      const wrapper = container.parentElement;
      if (wrapper) {
        if (scrollLeft > 0) {
          wrapper.classList.add('scroll-shadow-left');
        } else {
          wrapper.classList.remove('scroll-shadow-left');
        }

        if (scrollLeft < scrollWidth - clientWidth - 1) {
          wrapper.classList.add('scroll-shadow-right');
        } else {
          wrapper.classList.remove('scroll-shadow-right');
        }
      }
    };

    if (mediaLoading) {
      return (
        <div className="text-center py-4">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading media list...
        </div>
      );
    }

    if (mediaError) {
      return (
        <Alert variant="warning">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {mediaError}
        </Alert>
      );
    }

    if (!mediaList || mediaList.length === 0) {
      return (
        <Alert variant="info">
          <i className="bi bi-info-circle me-2"></i>
          No media data available for this analysis.
        </Alert>
      );
    }

    const getMediaTypeIcon = (mediaType) => {
      switch (mediaType?.toUpperCase()) {
        case 'IMAGE':
          return <i className="bi bi-image text-primary"></i>;
        case 'VIDEO':
          return <i className="bi bi-play-circle text-success"></i>;
        case 'CAROUSEL_ALBUM':
          return <i className="bi bi-collection text-info"></i>;
        default:
          return <i className="bi bi-file-earmark text-secondary"></i>;
      }
    };

    const mediaPaginationItems = [];
    if (mediaTotalPages > 1) {
      // Calculate the range of page numbers to show
      const maxPagesToShow = 5;
      let startPage = Math.max(1, mediaPage - Math.floor(maxPagesToShow / 2));
      let endPage = Math.min(mediaTotalPages, startPage + maxPagesToShow - 1);

      // Adjust startPage if we're near the end
      if (endPage - startPage + 1 < maxPagesToShow) {
        startPage = Math.max(1, endPage - maxPagesToShow + 1);
      }

      // Add ellipsis at the start if needed
      if (startPage > 1) {
        mediaPaginationItems.push(
          <Pagination.Item
            key={1}
            active={1 === mediaPage}
            onClick={() => setMediaPage(1)}
          >
            1
          </Pagination.Item>
        );
        if (startPage > 2) {
          mediaPaginationItems.push(<Pagination.Ellipsis key="ellipsis-start" disabled />);
        }
      }

      // Add page numbers
      for (let i = startPage; i <= endPage; i++) {
        mediaPaginationItems.push(
          <Pagination.Item
            key={i}
            active={i === mediaPage}
            onClick={() => setMediaPage(i)}
          >
            {i}
          </Pagination.Item>
        );
      }

      // Add ellipsis at the end if needed
      if (endPage < mediaTotalPages) {
        if (endPage < mediaTotalPages - 1) {
          mediaPaginationItems.push(<Pagination.Ellipsis key="ellipsis-end" disabled />);
        }
        mediaPaginationItems.push(
          <Pagination.Item
            key={mediaTotalPages}
            active={mediaTotalPages === mediaPage}
            onClick={() => setMediaPage(mediaTotalPages)}
          >
            {mediaTotalPages}
          </Pagination.Item>
        );
      }
    }

    return (
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="mb-0 text-dark">Media List</h6>
          <small className="text-muted">
            Showing {((mediaPage - 1) * mediaPerPage) + 1}-{Math.min(mediaPage * mediaPerPage, allMediaList.length)} of {allMediaList.length} items (Page {mediaPage} of {mediaTotalPages})
          </small>
        </div>
        
        <div className={`media-table-wrapper ${isScrollable ? 'scroll-shadow-right' : ''}`}>
          <div 
            className="media-table-container" 
            ref={scrollContainerRef}
            onScroll={handleScroll}
          >
            <Table responsive striped hover>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Media Product Type</th>
                  <th>Timestamp</th>
                  <th>Views</th>
                  <th>Likes</th>
                  <th>Comments</th>
                  <th>Shares</th>
                  <th>Saves</th>
                  <th>Engagement</th>
                  <th>Value (€)</th>
                </tr>
              </thead>
              <tbody>
                {mediaList.map((media, index) => (
                  <tr key={media.media_detail_id || index}>
                    <td>
                      <div className="d-flex align-items-center">
                        {
                          <Button
                              variant="link"
                              onClick={()=> navigate(`/instagram-media-results/${media.media_detail_id}`)}
                          >
                            {getMediaTypeIcon(media.media_type)}
                          </Button>
                        }
                        <div className="ms-2">
                          <span className="small fw-medium">{media.media_type || 'Unknown'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="ms-2">
                          <div className="d-flex align-items-center gap-2">
                            {media.media_product_type && (
                              <Badge bg="secondary" className="small px-2 py-1">
                                {media.media_product_type}
                              </Badge>
                            )}
                          </div>
                        </div>
                    </td>
                    <td className="small">
                      {formatDateTime(media.timestamp)}
                    </td>
                    <td className="text-end">{formatNumber(media.metrics?.views)}</td>
                    <td className="text-end">{formatNumber(media.metrics?.likes)}</td>
                    <td className="text-end">{formatNumber(media.metrics?.comments)}</td>
                    <td className="text-end">{formatNumber(media.metrics?.shares)}</td>
                    <td className="text-end">{formatNumber(media.metrics?.saves)}</td>
                    <td className="text-end">{formatPercentage(media.calculated_metrics?.engagement_rate)}</td>
                    <td className="text-end text-success">{formatCurrency(media.calculated_metrics?.estimated_value_euros)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          {isScrollable && (
            <div className="scroll-indicator">
              <i className="bi bi-arrow-left-right me-2"></i>
              Scroll horizontally to see more columns
            </div>
          )}
        </div>
        
        {mediaTotalPages > 1 && (
          <div className="d-flex justify-content-center mt-3">
            <Pagination>
              <Pagination.First 
                onClick={() => setMediaPage(1)}
                disabled={mediaPage === 1}
              />
              <Pagination.Prev 
                onClick={() => setMediaPage(mediaPage - 1)}
                disabled={mediaPage === 1}
              />
              {mediaPaginationItems}
              <Pagination.Next 
                onClick={() => setMediaPage(mediaPage + 1)}
                disabled={mediaPage === mediaTotalPages}
              />
              <Pagination.Last 
                onClick={() => setMediaPage(mediaTotalPages)}
                disabled={mediaPage === mediaTotalPages}
              />
            </Pagination>
          </div>
        )}
      </div>
    );
  };

  // Metric Selector Component
  const MetricSelector = ({ value, onChange, variant = "outline-secondary", groupName }) => (
    <ButtonGroup size="sm" className="metric-selector">
      <ToggleButton
        id={`toggle-value-${groupName}`}
        type="radio"
        variant={variant}
        name={`radio-${groupName}`}
        value="value"
        checked={value === 'value'}
        onChange={(e) => onChange(e.currentTarget.value)}
        title="Sort by Value"
      >
        <i className="bi bi-currency-euro"></i>
        <span className="d-none d-lg-inline ms-1">Value</span>
      </ToggleButton>
      <ToggleButton
        id={`toggle-views-${groupName}`}
        type="radio"
        variant={variant}
        name={`radio-${groupName}`}
        value="views"
        checked={value === 'views'}
        onChange={(e) => onChange(e.currentTarget.value)}
        title="Sort by Views"
      >
        <i className="bi bi-eye"></i>
        <span className="d-none d-lg-inline ms-1">Views</span>
      </ToggleButton>
      <ToggleButton
        id={`toggle-engagement-${groupName}`}
        type="radio"
        variant={variant}
        name={`radio-${groupName}`}
        value="engagement"
        checked={value === 'engagement'}
        onChange={(e) => onChange(e.currentTarget.value)}
        title="Sort by Engagement"
      >
        <i className="bi bi-graph-up"></i>
        <span className="d-none d-lg-inline ms-1">Engagement</span>
      </ToggleButton>
    </ButtonGroup>
  );

  // Helper function to get metric label
  const getMetricLabel = (metric) => {
    switch (metric) {
      case 'views': return 'Views';
      case 'engagement': return 'Engagement';
      case 'value': 
      default: return 'Value';
    }
  };

  // Calculate average engagement from media list
  const calculateAverageEngagement = (mediaType) => {
    if (!allMediaList || allMediaList.length === 0) return 0;
    
    // Filter by media product type
    const filteredMedia = allMediaList.filter(media => {
      const productType = media.media_product_type?.toUpperCase();
      if (mediaType === 'FEED') {
        return productType === 'FEED' || productType === 'IGTV';
      } else if (mediaType === 'REELS') {
        return productType === 'REELS';
      }
      return false;
    });
    
    if (filteredMedia.length === 0) return 0;
    
    // Calculate average engagement
    const totalEngagement = filteredMedia.reduce((sum, media) => {
      const engagement = media.calculated_metrics?.engagement_rate || 0;
      return sum + engagement;
    }, 0);
    
    return totalEngagement / filteredMedia.length;
  };

  // Helper function to get top performing media by type and metric
  const getTopPerformingMedia = (mediaType, sortBy = 'value', limit = 3) => {
    if (!allMediaList || allMediaList.length === 0) return [];
    
    // Filter by media product type (FEED or REELS)
    const filteredMedia = allMediaList.filter(media => {
      const productType = media.media_product_type?.toUpperCase();
      if (mediaType === 'FEED') {
        return productType === 'FEED' || productType === 'IGTV';
      } else if (mediaType === 'REELS') {
        return productType === 'REELS';
      }
      return false;
    });
    
    // Sort by selected metric in descending order
    const sortedMedia = filteredMedia.sort((a, b) => {
      let valueA, valueB;
      
      switch (sortBy) {
        case 'views':
          valueA = a.metrics?.views || 0;
          valueB = b.metrics?.views || 0;
          break;
        case 'engagement':
          valueA = a.calculated_metrics?.engagement_rate || 0;
          valueB = b.calculated_metrics?.engagement_rate || 0;
          break;
        case 'value':
        default:
          valueA = a.calculated_metrics?.estimated_value_euros || 0;
          valueB = b.calculated_metrics?.estimated_value_euros || 0;
          break;
      }
      
      return valueB - valueA;
    });
    
    // Return top N items
    return sortedMedia.slice(0, limit);
  };


  const formatNumber = (num) => {
    if (!num && num !== 0) return 'N/A';
    if (typeof num !== 'number') {
      const parsed = parseFloat(num);
      if (isNaN(parsed)) return 'N/A';
      return parsed.toLocaleString();
    }
    return num.toLocaleString();
  };

  const formatPercentage = (num) => {
    if (!num && num !== 0) return 'N/A';
    if (typeof num !== 'number') {
      const parsed = parseFloat(num);
      if (isNaN(parsed)) return 'N/A';
      return `${parsed.toFixed(1)}%`;
    }
    return `${num.toFixed(1)}%`;
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return 'N/A';
    if (typeof amount !== 'number') {
      const parsed = parseFloat(amount);
      if (isNaN(parsed)) return 'N/A';
      return `€${parsed.toFixed(2)}`;
    }
    return `€${amount.toFixed(2)}`;
  };

  const formatDuration = (seconds) => {
    if (!seconds) return 'N/A';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hours}h ${minutes}m ${secs}s`;
  };

  const getAccountTypeIcon = (accountType) => {
    switch (accountType) {
      case 'BUSINESS':
        return <i className="bi bi-briefcase text-primary"></i>;
      case 'CREATOR':
      case 'MEDIA_CREATOR':
        return <i className="bi bi-star text-warning"></i>;
      default:
        return <i className="bi bi-person text-secondary"></i>;
    }
  };


  const getAnalysisStatusBadge = (status) => {
    const statusMap = {
      'completed': { bg: 'success', text: 'Completed' },
      'in_progress': { bg: 'info', text: 'In Progress' },
      'error': { bg: 'danger', text: 'Error' },
      'on_queue': { bg: 'warning', text: 'On Queue' }
    };
    const badge = statusMap[status?.state] || { bg: 'secondary', text: status?.state || 'Unknown' };
    return <Badge bg={badge.bg}>{badge.text}</Badge>;
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="loading-container">
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="danger">
            <i className="bi bi-exclamation-triangle me-2"></i>
            <strong>Error:</strong> {error}
          </Alert>
          {error.includes('404') || error.includes('not found') ? (
            <Alert variant="info">
              <i className="bi bi-info-circle me-2"></i>
              <strong>Note:</strong> The Instagram Analysis API endpoints might not be implemented yet. 
              This feature is ready for when the backend analysis system is deployed.
            </Alert>
          ) : null}
          <Button variant="primary" onClick={() => navigate('/instagram-analyzer')}>
            <i className="bi bi-arrow-left me-2"></i>
            Back to Instagram Analyzer
          </Button>
        </Container>
      </>
    );
  }

  if (!analysisResult) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="warning">Analysis result not found</Alert>
          <Button variant="primary" onClick={() => navigate('/instagram-analyzer')}>
            <i className="bi bi-arrow-left me-2"></i>
            Back to Instagram Analyzer
          </Button>
        </Container>
      </>
    );
  }

  // Helper function to validate and transform peak_hours data
  const validatePeakHours = (peakHours) => {
    if (!peakHours || !Array.isArray(peakHours)) return null;

    return peakHours
      .map((hourObj, index) => {
        // Validate that hourObj is an object
        if (!hourObj || typeof hourObj !== 'object') {
          console.warn('Invalid peak hour object at index', index, hourObj);
          return null;
        }

        // Extract the time range and score from the object
        const keys = Object.keys(hourObj);
        if (keys.length === 0) {
          console.warn('Empty peak hour object at index', index);
          return null;
        }

        const timeRange = keys[0];
        const score = hourObj[timeRange];

        // Validate timeRange is a string and score is a number
        if (typeof timeRange !== 'string' || typeof score !== 'number') {
          console.warn('Invalid peak hour data at index', index, { timeRange, score });
          return null;
        }

        return { timeRange, score };
      })
      .filter(item => item !== null);
  };

  // Helper function to validate and transform best_posting_times data
  const validateBestPostingTimes = (postingTimes) => {
    if (!postingTimes || !Array.isArray(postingTimes)) return null;

    return postingTimes
      .map((timeObj, index) => {
        // Validate that timeObj is an object with range and value
        if (!timeObj || typeof timeObj !== 'object') {
          console.warn('Invalid posting time object at index', index, timeObj);
          return null;
        }

        const { range, value } = timeObj;

        // Validate range is a string and value is a number
        if (typeof range !== 'string' || typeof value !== 'number') {
          console.warn('Invalid posting time data at index', index, { range, value });
          return null;
        }

        return { range, value };
      })
      .filter(item => item !== null);
  };

  // Fixed: Access data from the correct path (analysisResult.data instead of analysisResult)
  const {
    profile_summary,
    demographics,
    media_analysis,
    growth_analysis,
    activity_patterns,
    performance_insights,
    analysis_status,
    inference_data,
    predicted_categories_result
  } = analysisResult;

  // Validate and transform activity_patterns data if it exists
  if (activity_patterns?.online_followers?.peak_hours) {
    const validatedPeakHours = validatePeakHours(activity_patterns.online_followers.peak_hours);
    if (validatedPeakHours && validatedPeakHours.length > 0) {
      activity_patterns.online_followers.peak_hours_validated = validatedPeakHours;
    }
  }

  if (activity_patterns?.best_posting_times) {
    const validatedPostingTimes = validateBestPostingTimes(activity_patterns.best_posting_times);
    if (validatedPostingTimes && validatedPostingTimes.length > 0) {
      activity_patterns.best_posting_times_validated = validatedPostingTimes;
    }
  }

  return (
    <>
      <Navigation />
      <Container className="analysis-result-container">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h1>
              <i className="bi bi-graph-up-arrow me-2"></i>
              Instagram Analysis Result
            </h1>
            <small className="text-muted">Result ID: {analysisResult.result_id}</small>
          </div>
          <div>
            {getAnalysisStatusBadge(analysis_status)}
            <Button
              variant="outline-secondary"
              className="ms-2"
              onClick={() => navigate('/profile')}
            >
              <i className="bi bi-arrow-left me-2"></i>
              Back to Profile
            </Button>
          </div>
        </div>

        {/* Analysis Info Header */}
        <Card className="mb-4">
          <Card.Body>
            <Row>
              <Col md={6}>
                <h6 className="text-muted">Analysis Information</h6>
                <p><strong>Instagram User ID:</strong> {analysisResult.ig_user_id}</p>
                <p><strong>Analysis Date:</strong> {formatDateTime(analysisResult.analysis_timestamp)} ({Intl.DateTimeFormat().resolvedOptions().timeZone})</p>
                <p><strong>Duration:</strong> {formatDuration(analysisResult.analysis_duration_seconds)}</p>
              </Col>
              <Col md={6}>
                {/* Report Download Link 
                {analysis_status?.result_md_s3_path && (
                  <div>
                    <h6 className="text-muted">Report</h6>
                    <Button 
                      variant="outline-primary" 
                      size="sm"
                      href={analysis_status.result_md_s3_path}
                      target="_blank"
                    >
                      <i className="bi bi-download me-2"></i>
                      Download Full Report
                    </Button>
                  </div>
                )}
                */}
                {analysis_status?.errors && analysis_status.errors.length > 0 && (
                  <div className="mt-3">
                    <h6 className="text-warning">
                      <i className="bi bi-exclamation-triangle me-2"></i>
                      Analysis Completed with Limitations
                    </h6>
                    <Alert variant="warning" className="mb-2">
                      <Alert.Heading className="h6">
                        <i className="bi bi-info-circle me-2"></i>
                        Data Availability Requirements
                      </Alert.Heading>
                      <p className="mb-0 small">
                        Some data features require <strong>100 or more followers</strong> to be available from Instagram's API.
                        The following data could not be retrieved:
                      </p>
                    </Alert>
                    <ListGroup variant="flush">
                      {analysis_status.errors.map((error, idx) => {
                        const errorObj = typeof error === 'object' ? error : { error: String(error) };
                        const errorMessage = errorObj.error || errorObj.message || '';
                        const method = errorObj.method || 'Unknown';
                        const timestamp = errorObj.timestamp || '';

                        // Parse user-friendly message
                        let friendlyMessage = '';
                        let icon = 'bi-x-circle';
                        let variant = 'warning';

                        if (errorMessage.includes('NoDataAvailableError') || errorMessage.includes('No data available')) {
                          friendlyMessage = 'Online Followers Pattern - Requires 100+ followers';
                          icon = 'bi-people';
                        } else if (errorMessage.includes('LoadingUserProfileException') && method.includes('follower_statistics')) {
                          friendlyMessage = 'Follower Demographics - Requires 100+ followers';
                          icon = 'bi-bar-chart';
                        } else if (errorMessage.includes('weekly_growth_rate')) {
                          friendlyMessage = 'Weekly Growth Rate - Insufficient follower data';
                          icon = 'bi-graph-up';
                        } else {
                          friendlyMessage = errorMessage.split(':')[0] || errorMessage;
                        }

                        return (
                          <ListGroup.Item key={idx} className="d-flex align-items-start">
                            <i className={`${icon} text-warning me-2 mt-1`}></i>
                            <div className="flex-grow-1">
                              <div className="small fw-medium">{friendlyMessage}</div>
                              {timestamp && (
                                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                  {new Date(timestamp).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </ListGroup.Item>
                        );
                      })}
                    </ListGroup>
                  </div>
                )}
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4">
          <Tab eventKey="overview" title="Overview">
            {/* Profile Summary */}
            {profile_summary && (
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">
                    <i className="bi bi-person-circle me-2"></i>
                    Profile Summary
                  </h5>
                </Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={6}>
                      <div className="d-flex align-items-center mb-3">
                        {profile_summary.profile_picture_url && (
                          <img 
                            src={profile_summary.profile_picture_url} 
                            alt="Profile" 
                            className="rounded-circle me-3"
                            style={{ width: '80px', height: '80px', objectFit: 'cover' }}
                          />
                        )}
                        <div>
                          <h4 className="mb-1 text-dark">
                            @{profile_summary.username}
                            <span className="ms-2">{getAccountTypeIcon(profile_summary.account_type)}</span>
                          </h4>
                          <h6 className="text-muted mb-1">{profile_summary.name}</h6>
                          <Badge bg="info">{profile_summary.account_type}</Badge>
                        </div>
                      </div>
                      {profile_summary.biography && (
                        <p className="mb-3">{profile_summary.biography}</p>
                      )}
                      {profile_summary.website && (
                        <p>
                          <i className="bi bi-link me-2"></i>
                          <a href={profile_summary.website} target="_blank" rel="noopener noreferrer">
                            {profile_summary.website}
                          </a>
                        </p>
                      )}
                    </Col>
                    <Col md={6}>
                      <Row className="text-center">
                        <Col>
                          <h3 className="text-primary">{formatNumber(profile_summary.followers_count)}</h3>
                          <small className="text-muted">Followers</small>
                        </Col>
                        <Col>
                          <h3 className="text-info">{formatNumber(profile_summary.follows_count)}</h3>
                          <small className="text-muted">Following</small>
                        </Col>
                        <Col>
                          <h3 className="text-success">{formatNumber(profile_summary.media_count)}</h3>
                          <small className="text-muted">Posts</small>
                        </Col>
                      </Row>
                      <hr />
                      <Row className="text-center">
                        <Col>
                          <h4 className="text-warning">{formatPercentage(profile_summary.engagement_rate)}</h4>
                          <small className="text-muted">Engagement Rate</small>
                        </Col>
                      </Row>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            )}

            {/* Performance Insights */}
            {performance_insights && (
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">
                    <i className="bi bi-graph-up me-2"></i>
                    Performance Insights
                  </h5>
                </Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={4}>
                      <div className="text-center">
                        <h3 className="text-primary">{formatNumber(performance_insights.reach_metrics?.total_reach)}</h3>
                        <small className="text-muted">Total Reach</small>
                        <br />
                        <small className="text-muted">
                          Avg: {formatNumber(performance_insights.reach_metrics?.average_daily_reach)}/day
                        </small>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="text-center">
                        <h3 className="text-success">{formatNumber(performance_insights.engagement_metrics?.total_interactions)}</h3>
                        <small className="text-muted">Total Interactions</small>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="text-center">
                        <h3 className="text-info">{formatCurrency(performance_insights.content_value_euros)}</h3>
                        <small className="text-muted">Content Value</small>
                      </div>
                    </Col>
                  </Row>
                  
                  {performance_insights.engagement_metrics && (
                    <div className="mt-4">
                      <h6 className="text-dark">Engagement Breakdown</h6>
                      <Row>
                        <Col md={3}>
                          <div className="text-center">
                            <h5 className="text-danger">{formatNumber(performance_insights.engagement_metrics.likes)}</h5>
                            <small>Likes</small>
                          </div>
                        </Col>
                        <Col md={3}>
                          <div className="text-center">
                            <h5 className="text-primary">{formatNumber(performance_insights.engagement_metrics.comments)}</h5>
                            <small>Comments</small>
                          </div>
                        </Col>
                        <Col md={3}>
                          <div className="text-center">
                            <h5 className="text-warning">{formatNumber(performance_insights.engagement_metrics.saves)}</h5>
                            <small>Saves</small>
                          </div>
                        </Col>
                        <Col md={3}>
                          <div className="text-center">
                            <h5 className="text-success">{formatNumber(performance_insights.engagement_metrics.shares)}</h5>
                            <small>Shares</small>
                          </div>
                        </Col>
                      </Row>
                    </div>
                  )}
                </Card.Body>
              </Card>
            )}
          </Tab>

          <Tab eventKey="demographics" title="Demographics">
            <DemographicsTab
              demographics={demographics}
              formatNumber={formatNumber}
              isInfluencer={isInfluencer}
            />
          </Tab>

          <Tab eventKey="media" title="Media Analysis">
            {media_analysis && (
              <Row>
                <Col md={8}>
                  <Card className="mb-4">
                    <Card.Header>
                      <h6 className="mb-0">Media Analysis Overview</h6>
                    </Card.Header>
                    <Card.Body>
                      <Row>
                        <Col md={4}>
                          <div className="text-center">
                            <h3 className="text-primary">{formatNumber(media_analysis.total_media_analyzed)}</h3>
                            <small className="text-muted">Media Analyzed</small>
                          </div>
                        </Col>
                        <Col md={4}>
                          <div className="text-center">
                            <h3 className="text-info">{media_analysis.date_range?.days_analyzed || 'N/A'}</h3>
                            <small className="text-muted">Days Analyzed</small>
                          </div>
                        </Col>
                        <Col md={4}>
                          <div className="text-center">
                            <h3 className="text-success">{formatCurrency((media_analysis.feed_stats?.total_value_euros || 0) + (media_analysis.reels_stats?.total_value_euros || 0))}</h3>
                            <small className="text-muted">Total Value</small>
                          </div>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>

                  {/* Top Performing Content */}
                  {allMediaList && allMediaList.length > 0 && (
                    <Row className="mb-4">
                      {/* Top Feed Posts */}
                      <Col md={6}>
                        <Card className="h-100">
                          <Card.Header className="bg-primary text-white d-flex justify-content-between align-items-center">
                            <h6 className="mb-0">
                              <i className="bi bi-trophy-fill me-2"></i>
                              Top 3 Feed Posts by {getMetricLabel(feedSortMetric)}
                            </h6>
                            <MetricSelector 
                              value={feedSortMetric} 
                              onChange={setFeedSortMetric}
                              variant="outline-light"
                              groupName="feed"
                            />
                          </Card.Header>
                          <Card.Body>
                            {getTopPerformingMedia('FEED', feedSortMetric).length > 0 ? (
                              <div className="top-performers-list">
                                {getTopPerformingMedia('FEED', feedSortMetric).map((media, index) => (
                                  <div key={media.media_detail_id || index} className="mb-3 pb-3 border-bottom">
                                    <div className="d-flex justify-content-between align-items-start">
                                      <div className="d-flex align-items-start">
                                        <div className="me-3">
                                          <Badge bg={index === 0 ? 'warning' : index === 1 ? 'secondary' : 'info'} 
                                                 className="rounded-circle" 
                                                 style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            #{index + 1}
                                          </Badge>
                                        </div>
                                        <div>
                                          <div className="d-flex align-items-center mb-1">
                                            {media.media_type === 'IMAGE' && <i className="bi bi-image text-primary me-2"></i>}
                                            {media.media_type === 'VIDEO' && <i className="bi bi-play-circle text-success me-2"></i>}
                                            {media.media_type === 'CAROUSEL_ALBUM' && <i className="bi bi-collection text-info me-2"></i>}
                                            <small className="text-muted">{media.media_type}</small>
                                          </div>
                                          <div className="small text-muted mb-1">
                                            <i className="bi bi-calendar me-1"></i>
                                            {media.timestamp ? new Date(media.timestamp).toLocaleDateString() : 'N/A'}
                                          </div>
                                          <div className="d-flex flex-wrap gap-2">
                                            <Badge bg="light" text="dark" className="small">
                                              <i className="bi bi-eye me-1"></i>{formatNumber(media.metrics?.views)}
                                            </Badge>
                                            <Badge bg="light" text="dark" className="small">
                                              <i className="bi bi-heart me-1"></i>{formatNumber(media.metrics?.likes)}
                                            </Badge>
                                            <Badge bg="light" text="dark" className="small">
                                              <i className="bi bi-chat me-1"></i>{formatNumber(media.metrics?.comments)}
                                            </Badge>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="text-end">
                                        <div className={`h5 mb-1 ${feedSortMetric === 'value' ? 'text-success' : feedSortMetric === 'views' ? 'text-primary' : 'text-warning'}`}>
                                          {feedSortMetric === 'value' && formatCurrency(media.calculated_metrics?.estimated_value_euros)}
                                          {feedSortMetric === 'views' && formatNumber(media.metrics?.views)}
                                          {feedSortMetric === 'engagement' && formatPercentage(media.calculated_metrics?.engagement_rate)}
                                        </div>
                                        <div className="small text-muted">
                                          {feedSortMetric !== 'value' && <span>{formatCurrency(media.calculated_metrics?.estimated_value_euros)} • </span>}
                                          {feedSortMetric !== 'views' && <span>{formatNumber(media.metrics?.views)} views • </span>}
                                          {feedSortMetric !== 'engagement' && <span>{formatPercentage(media.calculated_metrics?.engagement_rate)} eng.</span>}
                                        </div>
                                        <Button
                                          variant="outline-primary"
                                          size="sm"
                                          className="mt-2"
                                          onClick={() => navigate(`/instagram-media-results/${media.media_detail_id}`)}
                                        >
                                          <i className="bi bi-arrow-right-circle me-1"></i>
                                          View
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <Alert variant="info" className="mb-0">
                                <i className="bi bi-info-circle me-2"></i>
                                No feed posts available
                              </Alert>
                            )}
                          </Card.Body>
                        </Card>
                      </Col>

                      {/* Top Reels */}
                      <Col md={6}>
                        <Card className="h-100">
                          <Card.Header className="bg-danger text-white d-flex justify-content-between align-items-center">
                            <h6 className="mb-0">
                              <i className="bi bi-trophy-fill me-2"></i>
                              Top 3 Reels by {getMetricLabel(reelsSortMetric)}
                            </h6>
                            <MetricSelector 
                              value={reelsSortMetric} 
                              onChange={setReelsSortMetric}
                              variant="outline-light"
                              groupName="reels"
                            />
                          </Card.Header>
                          <Card.Body>
                            {getTopPerformingMedia('REELS', reelsSortMetric).length > 0 ? (
                              <div className="top-performers-list">
                                {getTopPerformingMedia('REELS', reelsSortMetric).map((media, index) => (
                                  <div key={media.media_detail_id || index} className="mb-3 pb-3 border-bottom">
                                    <div className="d-flex justify-content-between align-items-start">
                                      <div className="d-flex align-items-start">
                                        <div className="me-3">
                                          <Badge bg={index === 0 ? 'warning' : index === 1 ? 'secondary' : 'info'} 
                                                 className="rounded-circle" 
                                                 style={{ width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            #{index + 1}
                                          </Badge>
                                        </div>
                                        <div>
                                          <div className="d-flex align-items-center mb-1">
                                            <i className="bi bi-play-circle-fill text-danger me-2"></i>
                                            <small className="text-muted">REEL</small>
                                          </div>
                                          <div className="small text-muted mb-1">
                                            <i className="bi bi-calendar me-1"></i>
                                            {media.timestamp ? new Date(media.timestamp).toLocaleDateString() : 'N/A'}
                                          </div>
                                          <div className="d-flex flex-wrap gap-2">
                                            <Badge bg="light" text="dark" className="small">
                                              <i className="bi bi-eye me-1"></i>{formatNumber(media.metrics?.views)}
                                            </Badge>
                                            <Badge bg="light" text="dark" className="small">
                                              <i className="bi bi-heart me-1"></i>{formatNumber(media.metrics?.likes)}
                                            </Badge>
                                            <Badge bg="light" text="dark" className="small">
                                              <i className="bi bi-chat me-1"></i>{formatNumber(media.metrics?.comments)}
                                            </Badge>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="text-end">
                                        <div className={`h5 mb-1 ${reelsSortMetric === 'value' ? 'text-success' : reelsSortMetric === 'views' ? 'text-primary' : 'text-warning'}`}>
                                          {reelsSortMetric === 'value' && formatCurrency(media.calculated_metrics?.estimated_value_euros)}
                                          {reelsSortMetric === 'views' && formatNumber(media.metrics?.views)}
                                          {reelsSortMetric === 'engagement' && formatPercentage(media.calculated_metrics?.engagement_rate)}
                                        </div>
                                        <div className="small text-muted">
                                          {reelsSortMetric !== 'value' && <span>{formatCurrency(media.calculated_metrics?.estimated_value_euros)} • </span>}
                                          {reelsSortMetric !== 'views' && <span>{formatNumber(media.metrics?.views)} views • </span>}
                                          {reelsSortMetric !== 'engagement' && <span>{formatPercentage(media.calculated_metrics?.engagement_rate)} eng.</span>}
                                        </div>
                                        <Button
                                          variant="outline-danger"
                                          size="sm"
                                          className="mt-2"
                                          onClick={() => navigate(`/instagram-media-results/${media.media_detail_id}`)}
                                        >
                                          <i className="bi bi-arrow-right-circle me-1"></i>
                                          View
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <Alert variant="info" className="mb-0">
                                <i className="bi bi-info-circle me-2"></i>
                                No reels available
                              </Alert>
                            )}
                          </Card.Body>
                        </Card>
                      </Col>
                    </Row>
                  )}

                  {/* Feed Stats */}
                  {media_analysis.feed_stats && (
                    <Card className="mb-4">
                      <Card.Header>
                        <h6 className="mb-0">Feed Posts Performance</h6>
                      </Card.Header>
                      <Card.Body>
                        <Table responsive>
                          <thead>
                            <tr>
                              <th>Metric</th>
                              <th>Value</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td>Total Posts</td>
                              <td>{formatNumber(media_analysis.feed_stats.count)}</td>
                            </tr>
                            <tr>
                              <td>Average Views</td>
                              <td>{formatNumber(media_analysis.feed_stats.average_views)}</td>
                            </tr>
                            <tr>
                              <td>Average Interactions</td>
                              <td>{formatNumber(media_analysis.feed_stats.average_interaction)}</td>
                            </tr>
                            <tr>
                              <td>Average Engagement</td>
                              <td>
                                {(() => {
                                  // Use backend value if available and non-zero
                                  const backendEngagement = media_analysis.feed_stats.average_engagement;
                                  if (backendEngagement && backendEngagement > 0) {
                                    return backendEngagement < 1 
                                      ? formatPercentage(backendEngagement * 100)
                                      : formatPercentage(backendEngagement);
                                  }
                                  
                                  // Otherwise calculate from media list
                                  const calculatedEngagement = calculateAverageEngagement('FEED');
                                  if (calculatedEngagement > 0) {
                                    return (
                                      <span title="Calculated from individual media items">
                                        {formatPercentage(calculatedEngagement)}
                                        <i className="bi bi-calculator ms-1 text-info small"></i>
                                      </span>
                                    );
                                  }
                                  
                                  // If still 0, show with info icon
                                  return (
                                    <span className="text-muted">
                                      0.0% <i className="bi bi-info-circle ms-1" title="No engagement data available"></i>
                                    </span>
                                  );
                                })()}
                              </td>
                            </tr>
                            <tr>
                              <td>Total Value</td>
                              <td className="text-success">{formatCurrency(media_analysis.feed_stats.total_value_euros)}</td>
                            </tr>
                          </tbody>
                        </Table>
                      </Card.Body>
                    </Card>
                  )}

                  {/* Reels Stats */}
                  {media_analysis.reels_stats && (
                    <Card className="mb-4">
                      <Card.Header>
                        <h6 className="mb-0">Reels Performance</h6>
                      </Card.Header>
                      <Card.Body>
                        <Table responsive>
                          <thead>
                            <tr>
                              <th>Metric</th>
                              <th>Value</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td>Total Reels</td>
                              <td>{formatNumber(media_analysis.reels_stats.count)}</td>
                            </tr>
                            <tr>
                              <td>Average Views</td>
                              <td>{formatNumber(media_analysis.reels_stats.average_views)}</td>
                            </tr>
                            <tr>
                              <td>Average Interactions</td>
                              <td>{formatNumber(media_analysis.reels_stats.average_interaction)}</td>
                            </tr>
                            <tr>
                              <td>Average Engagement</td>
                              <td>
                                {(() => {
                                  // Use backend value if available and non-zero
                                  const backendEngagement = media_analysis.reels_stats.average_engagement;
                                  if (backendEngagement && backendEngagement > 0) {
                                    return backendEngagement < 1 
                                      ? formatPercentage(backendEngagement * 100)
                                      : formatPercentage(backendEngagement);
                                  }
                                  
                                  // Otherwise calculate from media list
                                  const calculatedEngagement = calculateAverageEngagement('REELS');
                                  if (calculatedEngagement > 0) {
                                    return (
                                      <span title="Calculated from individual media items">
                                        {formatPercentage(calculatedEngagement)}
                                        <i className="bi bi-calculator ms-1 text-info small"></i>
                                      </span>
                                    );
                                  }
                                  
                                  // If still 0, show with info icon
                                  return (
                                    <span className="text-muted">
                                      0.0% <i className="bi bi-info-circle ms-1" title="No engagement data available"></i>
                                    </span>
                                  );
                                })()}
                              </td>
                            </tr>
                            <tr>
                              <td>Total Value</td>
                              <td className="text-success">{formatCurrency(media_analysis.reels_stats.total_value_euros)}</td>
                            </tr>
                          </tbody>
                        </Table>
                      </Card.Body>
                    </Card>
                  )}

                  {/* Media List Component */}
                  <Card>
                    <Card.Header>
                      <h6 className="mb-0">
                        <i className="bi bi-collection me-2"></i>
                        Individual Media Performance
                      </h6>
                    </Card.Header>
                    <Card.Body>
                      <MediaListComponent />
                    </Card.Body>
                  </Card>
                </Col>

                <Col md={4}>
                  {media_analysis.date_range && (
                    <Card>
                      <Card.Header>
                        <h6 className="mb-0">Analysis Period</h6>
                      </Card.Header>
                      <Card.Body>
                        <p><strong>Start:</strong><br />
                        <small>{formatDate(media_analysis.date_range.start)}</small></p>
                        <p><strong>End:</strong><br />
                        <small>{formatDate(media_analysis.date_range.end)}</small></p>
                        <p><strong>Duration:</strong><br />
                        <Badge bg="info">{media_analysis.date_range.days_analyzed} days</Badge></p>
                      </Card.Body>
                    </Card>
                  )}
                </Col>
              </Row>
            )}
          </Tab>

          <Tab eventKey="growth" title="Growth & Activity">
            <GrowthAnalysisTab
              growth_analysis={growth_analysis}
              activity_patterns={activity_patterns}
              chartInterval={chartInterval}
              setChartInterval={setChartInterval}
              formatNumber={formatNumber}
              formatPercentage={formatPercentage}
              isInfluencer={isInfluencer}
              currentFollowerCount={profile_summary?.followers_count}
            />
          </Tab>

          <Tab eventKey="mediaPerformance" title="Media Performance">
            {/* Media Performance Charts */}
            {allMediaList && allMediaList.length > 0 ? (
              <>
                {/* Interval Selector */}
                <Card className="mb-4">
                  <Card.Header className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">
                      <i className="bi bi-film me-2"></i>
                      Media Performance Analysis
                    </h5>
                    <div className="btn-group" role="group" aria-label="Media chart interval selector">
                      <Button 
                        variant={mediaChartInterval === 'daily' ? 'primary' : 'outline-primary'}
                        size="sm"
                        onClick={() => setMediaChartInterval('daily')}
                      >
                        Daily
                      </Button>
                      <Button 
                        variant={mediaChartInterval === 'weekly' ? 'primary' : 'outline-primary'}
                        size="sm"
                        onClick={() => setMediaChartInterval('weekly')}
                      >
                        Weekly
                      </Button>
                      <Button 
                        variant={mediaChartInterval === 'monthly' ? 'primary' : 'outline-primary'}
                        size="sm"
                        onClick={() => setMediaChartInterval('monthly')}
                      >
                        Monthly
                      </Button>
                    </div>
                  </Card.Header>
                </Card>

                {/* Row 1: Engagement Timeline (Full Width) */}
                <Row className="mb-4">
                  <Col xs={12}>
                    <MediaEngagementChart
                      data={aggregateMediaDataByInterval(allMediaList, 'engagement', mediaChartInterval)}
                      interval={mediaChartInterval}
                      height={350}
                    />
                  </Col>
                </Row>

                {/* Row 2: Value Timeline and Content Type Comparison */}
                <Row className="mb-4">
                  <Col lg={6} className="mb-4 mb-lg-0">
                    <MediaValueChart
                      data={aggregateMediaDataByInterval(allMediaList, 'value', mediaChartInterval)}
                      interval={mediaChartInterval}
                      height={350}
                    />
                  </Col>
                  <Col lg={6}>
                    <ContentTypeComparison
                      data={aggregateMediaDataByInterval(allMediaList, 'contentType', mediaChartInterval)}
                      interval={mediaChartInterval}
                      height={350}
                    />
                  </Col>
                </Row>

                {/* Row 3: Post Frequency vs Performance (Full Width) */}
                <Row className="mb-4">
                  <Col xs={12}>
                    <PostFrequencyChart
                      data={aggregateMediaDataByInterval(allMediaList, 'frequency', mediaChartInterval)}
                      interval={mediaChartInterval}
                      height={350}
                    />
                  </Col>
                </Row>

                {/* Follower Growth Attribution Section */}
                {growth_analysis?.follower_timeline && (
                  <>
                    <hr className="my-4" />
                    <h5 className="mb-4">
                      <i className="bi bi-people-fill me-2"></i>
                      Follower Growth Attribution Analysis
                    </h5>
                    
                    {/* Row 4: Attribution Chart (Full Width) */}
                    <Row className="mb-4">
                      <Col xs={12}>
                        <FollowerAttributionChart
                          data={aggregateAttributionByInterval(
                            mergeFollowerMediaData(growth_analysis.follower_timeline, allMediaList),
                            mediaChartInterval
                          )}
                          interval={mediaChartInterval}
                          height={400}
                        />
                      </Col>
                    </Row>

                    {/* Row 5: Attribution Percentage and Metrics */}
                    <Row className="mb-4">
                      <Col lg={7} className="mb-4 mb-lg-0">
                        <AttributionPercentageChart
                          data={calculateAttributionPercentages(
                            aggregateAttributionByInterval(
                              mergeFollowerMediaData(growth_analysis.follower_timeline, allMediaList),
                              mediaChartInterval
                            )
                          )}
                          interval={mediaChartInterval}
                          height={350}
                        />
                      </Col>
                      <Col lg={5}>
                        <AttributionMetricsCard
                          summary={calculateAttributionSummary(
                            aggregateAttributionByInterval(
                              mergeFollowerMediaData(growth_analysis.follower_timeline, allMediaList),
                              mediaChartInterval
                            )
                          )}
                        />
                      </Col>
                    </Row>
                  </>
                )}

                {/* Media Summary Stats */}
                {media_analysis && (
                  <Card>
                    <Card.Header>
                      <h6 className="mb-0">Media Analysis Summary</h6>
                    </Card.Header>
                    <Card.Body>
                      <Row className="text-center">
                        <Col md={3}>
                          <h4 className="text-primary">{formatNumber(media_analysis.total_media_analyzed)}</h4>
                          <small className="text-muted">Total Media Analyzed</small>
                        </Col>
                        <Col md={3}>
                          <h4 className="text-info">{media_analysis.date_range?.days_analyzed || 'N/A'}</h4>
                          <small className="text-muted">Days Analyzed</small>
                        </Col>
                        <Col md={3}>
                          <h4 className="text-success">
                            {formatCurrency((media_analysis.feed_stats?.total_value_euros || 0) + 
                                          (media_analysis.reels_stats?.total_value_euros || 0))}
                          </h4>
                          <small className="text-muted">Total Value</small>
                        </Col>
                        <Col md={3}>
                          <h4 className="text-warning">
                            {formatPercentage(
                              ((media_analysis.feed_stats?.average_engagement || 0) + 
                               (media_analysis.reels_stats?.average_engagement || 0)) / 2
                            )}
                          </h4>
                          <small className="text-muted">Avg Engagement</small>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>
                )}
              </>
            ) : (
              <Alert variant="info">
                <i className="bi bi-info-circle me-2"></i>
                No media data available for performance analysis. Media data will be loaded when you visit the Media Analysis tab.
              </Alert>
            )}
          </Tab>

          {/* Inference Data Tab - Only show if inference_data or predicted_categories_result exists */}
          {(inference_data || predicted_categories_result) && (
            <Tab eventKey="inferenceData" title="Inference Data">
              <InferenceDataTab
                inferenceData={inference_data}
                predictedCategories={predicted_categories_result}
                resultId={resultId}
                isInfluencer={isInfluencer}
              />
            </Tab>
          )}

          {/* Insights Tab - Only show if inference_data exists */}
          {inference_data && (
            <Tab eventKey="insights" title="Insights">
              <InsightsTab
                resultId={analysisResult?.result_id || resultId}
                isInfluencer={isInfluencer}
                isActive={activeTab === 'insights'}
              />
            </Tab>
          )}

          {/* Media Kit Tab */}
          <Tab eventKey="mediaKit" title={<><i className="bi bi-file-earmark-pdf me-1"></i>Media Kit</>}>
            <MediaKitTab
              resultId={analysisResult?.result_id || resultId}
              profileSummary={profile_summary}
              isInfluencer={isInfluencer}
              allMediaList={allMediaList}
            />
          </Tab>
        </Tabs>
      </Container>
    </>
  );
};

export default InstagramAnalysisResult;