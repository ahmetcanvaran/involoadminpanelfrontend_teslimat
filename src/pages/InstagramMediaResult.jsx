import React, { useState, useEffect } from 'react';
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
  ListGroup
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { useAuth } from '../contexts/AuthContext';
import { instagramAPI } from '../services/api';
import { formatDateTimeLocale } from '../utils/dateFormatUtils';

const InstagramMediaResult = () => {
  const { mediaDetailId } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isInfluencer } = useAuth();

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

  const [mediaData, setMediaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMediaData();
  }, [mediaDetailId]);

  const fetchMediaData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await instagramAPI.getMediaById(mediaDetailId);
      
      if (response.status === 'success') {
        setMediaData(response.data);
      } else {
        setError(response.message || 'Failed to load media data');
      }
    } catch (err) {
      console.error('Error fetching media data:', err);
      
      // Handle specific error cases
      if (err.response?.status === 404) {
        setError('Media not found. This media may not exist or may have been removed.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view this media data.');
      } else {
        setError(err.response?.data?.message || 'Failed to load media data. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Using centralized date formatting utility
  const formatDate = (dateString) => {
    return formatDateTimeLocale(dateString, 'en-US');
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
      return `${parsed.toFixed(2)}%`;
    }
    return `${num.toFixed(2)}%`;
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

  const getMediaTypeIcon = (mediaType) => {
    switch (mediaType?.toUpperCase()) {
      case 'IMAGE':
        return <i className="bi bi-image text-primary" style={{ fontSize: '2rem' }}></i>;
      case 'VIDEO':
        return <i className="bi bi-play-circle text-success" style={{ fontSize: '2rem' }}></i>;
      case 'CAROUSEL_ALBUM':
        return <i className="bi bi-collection text-info" style={{ fontSize: '2rem' }}></i>;
      default:
        return <i className="bi bi-file-earmark text-secondary" style={{ fontSize: '2rem' }}></i>;
    }
  };

  const getEngagementColor = (rate) => {
    if (!rate) return 'secondary';
    if (rate < 1) return 'danger';
    if (rate < 3) return 'warning';
    if (rate < 6) return 'info';
    return 'success';
  };

  const calculateEngagementRate = (metrics) => {
    if (!metrics || !metrics.views) return 0;
    const totalEngagement = (metrics.likes || 0) + (metrics.comments || 0) + (metrics.shares || 0) + (metrics.saves || 0);
    return (totalEngagement / metrics.views) * 100;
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
              <strong>Note:</strong> The Instagram Media API endpoints might not be fully implemented yet.
            </Alert>
          ) : null}
          <Button variant="primary" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left me-2"></i>
            Go Back
          </Button>
        </Container>
      </>
    );
  }

  if (!mediaData) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="warning">Media data not found</Alert>
          <Button variant="primary" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left me-2"></i>
            Go Back
          </Button>
        </Container>
      </>
    );
  }

  const engagementRate = mediaData.calculated_metrics?.engagement_rate || calculateEngagementRate(mediaData.metrics);

  return (
    <>
      <Navigation />
      <Container className="mt-4">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h1>
              <i className="bi bi-film me-2"></i>
              Media Details
            </h1>
            <small className="text-muted">Media ID: {mediaData.media_detail_id}</small>
          </div>
          <div>
            <Button 
              variant="outline-secondary"
              onClick={() => navigate(-1)}
            >
              <i className="bi bi-arrow-left me-2"></i>
              Back
            </Button>
          </div>
        </div>

        <Row>
          {/* Left Column - Media Info */}
          <Col lg={8}>
            {/* Media Overview Card */}
            <Card className="mb-4">
              <Card.Header className="bg-primary text-white">
                <div className="d-flex align-items-center">
                  {getMediaTypeIcon(mediaData.media_type)}
                  <div className="ms-3">
                    <h5 className="mb-0">{mediaData.media_type || 'Unknown Type'}</h5>
                    <small className="opacity-75">
                      Published on {formatDate(mediaData.timestamp)}
                    </small>
                  </div>
                </div>
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md={6}>
                    <div className="mb-3">
                      <strong>Media Product Type:</strong>
                      <br />
                      {mediaData.media_product_type ? (
                        <Badge bg="secondary" className="mt-1">
                          {mediaData.media_product_type}
                        </Badge>
                      ) : (
                        <span className="text-muted">Not specified</span>
                      )}
                    </div>
                    
                    {/* Show caption if available */}
                    {mediaData.media_metadata?.caption && (
                      <div className="mb-3">
                        <strong>Caption:</strong>
                        <div className="mt-2 media-caption">
                          {mediaData.media_metadata.caption}
                        </div>
                      </div>
                    )}
                  </Col>
                  <Col md={6}>
                    {/* Show thumbnail for reels */}
                    {mediaData.media_product_type === 'REELS' && mediaData.media_metadata?.thumbnail_url && (
                      <div className="text-center mb-3">
                        <div className="position-relative d-inline-block">
                          <img 
                            src={mediaData.media_metadata.thumbnail_url} 
                            alt="Reel thumbnail" 
                            className="img-fluid rounded shadow"
                            style={{ maxHeight: '200px', maxWidth: '100%' }}
                          />
                          <div 
                            className="position-absolute top-50 start-50 translate-middle"
                            style={{ 
                              backgroundColor: 'rgba(0,0,0,0.7)', 
                              borderRadius: '50%', 
                              padding: '0.75rem',
                              color: 'white'
                            }}
                          >
                            <i className="bi bi-play-fill" style={{ fontSize: '1.5rem' }}></i>
                          </div>
                        </div>
                        <small className="text-muted d-block mt-2">Reel Thumbnail</small>
                      </div>
                    )}
                    
                    {/* Engagement Rate Display */}
                    <div className="text-center">
                      <h3 className={`text-${getEngagementColor(engagementRate)}`}>
                        {formatPercentage(engagementRate)}
                      </h3>
                      <small className="text-muted">Engagement Rate</small>
                      <ProgressBar 
                        now={Math.min(engagementRate, 10)} 
                        max={10}
                        variant={getEngagementColor(engagementRate)}
                        className="mt-2"
                      />
                      <small className="text-muted">Out of 10%</small>
                    </div>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Performance Metrics */}
            <Card className="mb-4">
              <Card.Header>
                <h5 className="mb-0">
                  <i className="bi bi-graph-up me-2"></i>
                  Performance Metrics
                </h5>
              </Card.Header>
              <Card.Body>
                {mediaData.metrics ? (
                  <Row>
                    <Col md={6} className="mb-3">
                      <Table responsive borderless size="sm">
                        <tbody>
                          <tr>
                            <td><i className="bi bi-eye text-primary me-2"></i>Views:</td>
                            <td className="text-end"><strong>{formatNumber(mediaData.metrics.views)}</strong></td>
                          </tr>
                          <tr>
                            <td><i className="bi bi-heart text-danger me-2"></i>Likes:</td>
                            <td className="text-end"><strong>{formatNumber(mediaData.metrics.likes)}</strong></td>
                          </tr>
                          <tr>
                            <td><i className="bi bi-chat text-info me-2"></i>Comments:</td>
                            <td className="text-end"><strong>{formatNumber(mediaData.metrics.comments)}</strong></td>
                          </tr>
                          <tr>
                            <td><i className="bi bi-people text-success me-2"></i>Reach:</td>
                            <td className="text-end"><strong>{formatNumber(mediaData.metrics.reach)}</strong></td>
                          </tr>
                        </tbody>
                      </Table>
                    </Col>
                    <Col md={6} className="mb-3">
                      <Table responsive borderless size="sm">
                        <tbody>
                          <tr>
                            <td><i className="bi bi-share text-success me-2"></i>Shares:</td>
                            <td className="text-end"><strong>{formatNumber(mediaData.metrics.shares)}</strong></td>
                          </tr>
                          <tr>
                            <td><i className="bi bi-bookmark text-warning me-2"></i>Saves:</td>
                            <td className="text-end"><strong>{formatNumber(mediaData.metrics.saves)}</strong></td>
                          </tr>
                          <tr>
                            <td><i className="bi bi-person-plus text-info me-2"></i>Follows Generated:</td>
                            <td className="text-end"><strong>{formatNumber(mediaData.metrics.follows_generated)}</strong></td>
                          </tr>
                          <tr>
                            <td><i className="bi bi-activity text-secondary me-2"></i>Total Engagement:</td>
                            <td className="text-end">
                              <strong>{formatNumber(mediaData.metrics.engagement)}</strong>
                            </td>
                          </tr>
                        </tbody>
                      </Table>
                    </Col>
                  </Row>
                ) : (
                  <Alert variant="info">
                    <i className="bi bi-info-circle me-2"></i>
                    Metrics data is not available for this media.
                  </Alert>
                )}
              </Card.Body>
            </Card>

            {/* Additional Metrics */}
            {mediaData.calculated_metrics && (
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">
                    <i className="bi bi-calculator me-2"></i>
                    Calculated Metrics
                  </h5>
                </Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={6}>
                      <div className="text-center">
                        <h4 className="text-success">{formatCurrency(mediaData.calculated_metrics.estimated_value_euros)}</h4>
                        <small className="text-muted">Estimated Value</small>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="text-center">
                        <h4 className="text-info">{formatPercentage(mediaData.calculated_metrics.engagement_rate)}</h4>
                        <small className="text-muted">Calculated Engagement Rate</small>
                      </div>
                    </Col>
                  </Row>
                  <hr />
                  <Row>
                    <Col md={6}>
                      <div className="text-center">
                        <h4 className="text-warning">{mediaData.calculated_metrics.influencialness?.toFixed(2) || 'N/A'}</h4>
                        <small className="text-muted">Influencialness Score</small>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="text-center">
                        <h4 className={`${mediaData.calculated_metrics.performance_vs_average >= 0 ? 'text-success' : 'text-danger'}`}>
                          {mediaData.calculated_metrics.performance_vs_average >= 0 ? '+' : ''}
                          {formatPercentage(mediaData.calculated_metrics.performance_vs_average)}
                        </h4>
                        <small className="text-muted">Performance vs Average</small>
                      </div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            )}
          </Col>

          {/* Right Column - Summary & Actions */}
          <Col lg={4}>
            {/* Quick Stats */}
            <Card className="mb-4">
              <Card.Header>
                <h6 className="mb-0">Quick Stats</h6>
              </Card.Header>
              <Card.Body>
                <ListGroup variant="flush">
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Media Type:</span>
                    <Badge bg="primary">{mediaData.media_type || 'Unknown'}</Badge>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Product Type:</span>
                    <Badge bg="secondary">{mediaData.media_product_type || 'N/A'}</Badge>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Comments Enabled:</span>
                    <Badge bg={mediaData.media_metadata?.is_comment_enabled ? 'success' : 'danger'}>
                      {mediaData.media_metadata?.is_comment_enabled ? 'Yes' : 'No'}
                    </Badge>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Timestamp:</span>
                    <small>{formatDate(mediaData.timestamp)}</small>
                  </ListGroup.Item>
                  <ListGroup.Item className="d-flex justify-content-between">
                    <span>Retrieved:</span>
                    <small>{formatDate(mediaData.retrieved_at)}</small>
                  </ListGroup.Item>
                </ListGroup>
              </Card.Body>
            </Card>

            {/* Action Links */}
            {(mediaData.permalink || mediaData.media_metadata?.media_url) && (
              <Card className="mb-4">
                <Card.Header>
                  <h6 className="mb-0">Actions</h6>
                </Card.Header>
                <Card.Body className="d-grid gap-2">
                  {mediaData.permalink && (
                    <a 
                      href={mediaData.permalink} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-outline-primary"
                    >
                      <i className="bi bi-instagram me-2"></i>
                      View on Instagram
                    </a>
                  )}
                  {mediaData.media_metadata?.media_url && (
                    <a 
                      href={mediaData.media_metadata.media_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-outline-secondary"
                    >
                      <i className="bi bi-download me-2"></i>
                      Direct Media Link
                    </a>
                  )}
                </Card.Body>
              </Card>
            )}

            {/* Technical Details */}
            <Card className="mb-4">
              <Card.Header>
                <h6 className="mb-0">Technical Details</h6>
              </Card.Header>
              <Card.Body>
                <Table responsive borderless size="sm">
                  <tbody>
                    <tr>
                      <td>Media Detail ID:</td>
                      <td className="text-end">
                        <code className="small">{mediaData.media_detail_id}</code>
                      </td>
                    </tr>
                    {mediaData.media_id && (
                      <tr>
                        <td>IG Media ID:</td>
                        <td className="text-end">
                          <code className="small">{mediaData.media_id}</code>
                        </td>
                      </tr>
                    )}
                    {mediaData.result_id && (
                      <tr>
                        <td>Result ID:</td>
                        <td className="text-end">
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() => navigate(`/instagram-result/${mediaData.result_id}`)}
                            className="p-0"
                          >
                            {mediaData.result_id}
                          </Button>
                        </td>
                      </tr>
                    )}
                    {mediaData.errors && mediaData.errors.length > 0 && (
                      <tr>
                        <td colSpan={2}>
                          <Alert variant="warning" className="mb-0">
                            <strong>Errors:</strong>
                            <ul className="mb-0 mt-1">
                              {mediaData.errors.map((error, idx) => (
                                <li key={idx}>{error}</li>
                              ))}
                            </ul>
                          </Alert>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default InstagramMediaResult;