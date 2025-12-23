import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Badge,
  Alert,
  Table,
  ListGroup,
  ProgressBar,
  Accordion,
  Button,
  OverlayTrigger,
  Tooltip,
  Nav,
  Tab,
  Pagination,
  Spinner,
  Modal
} from 'react-bootstrap';
import { instagramAPI, datasetAPI } from '../services/api';
import '../styles/inferenceData.css';

const InferenceDataTab = ({ inferenceData, predictedCategories, resultId, isInfluencer = false }) => {
  const [activeSubTab, setActiveSubTab] = useState('overview');
  const [postTextsPage, setPostTextsPage] = useState(1);
  const [chunksPage, setChunksPage] = useState(1);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [labelMappings, setLabelMappings] = useState(null);
  const [labelMappingsLoading, setLabelMappingsLoading] = useState(true);
  const postsPerPage = 10;
  const chunksPerPage = 5;
  
  // Fetch label mappings on component mount
  useEffect(() => {
    const fetchLabelMappings = async () => {
      try {
        setLabelMappingsLoading(true);
        const mappings = await datasetAPI.getLabelMappings();
        setLabelMappings(mappings);
      } catch (error) {
        console.error('Error fetching label mappings:', error);
        // Fallback to default mappings if API fails
        setLabelMappings(null);
      } finally {
        setLabelMappingsLoading(false);
      }
    };
    
    fetchLabelMappings();
  }, []);
  
  // Extract prediction result if it exists
  const predictionResult = predictedCategories?.data?.result;
  
  // Handle comparison results - just log for debugging
  const handleGetComparisonResults = async () => {
    if (!resultId) {
      console.error('Result ID is not available');
      return;
    }
    
    setComparisonLoading(true);
    console.log('Fetching comparison results for resultId:', resultId);
    
    try {
      const response = await instagramAPI.getComparisonResults(resultId);
      console.log('Comparison Results Response:', response);
    } catch (error) {
      console.error('Error fetching comparison results:', error);
      console.error('Error details:', error.response);
    } finally {
      setComparisonLoading(false);
    }
  };

  // Helper functions
  const formatNumber = (num) => {
    if (!num && num !== 0) return 'N/A';
    return num.toLocaleString();
  };

  const formatPercentage = (num) => {
    if (!num && num !== 0) return 'N/A';
    return `${num.toFixed(1)}%`;
  };

  // Check if inference data or prediction results exist
  if (!inferenceData && !predictionResult) {
    return (
      <Alert variant="info">
        <i className="bi bi-info-circle me-2"></i>
        No inference data available for this analysis.
      </Alert>
    );
  }
  
  // Get category label from mappings or use fallback
  const getCategoryLabel = (categoryId) => {
    // If mappings are still loading or not available, use a fallback
    if (!labelMappings) {
      // Fallback to default mappings
      const fallbackLabels = {
        0: "Arts & Entertainment",
        1: "Business",
        2: "Beauty",
        3: "Comedy",
        4: "Education",
        5: "Family",
        6: "Fashion",
        7: "Food",
        8: "Gaming",
        9: "Health & Wellness",
        10: "Home & Garden",
        11: "Lifestyle",
        12: "Music",
        13: "News & Politics",
        14: "Pets & Animals",
        15: "Photography",
        16: "Science & Technology",
        17: "Shopping & Retail",
        18: "Society & Culture",
        19: "Sports & Fitness",
        20: "Sports",
        21: "Travel",
        22: "Vehicles & Transportation",
        23: "Other"
      };
      return fallbackLabels[categoryId] || `Category ${categoryId}`;
    }
    
    // Use the dynamic mappings from the API
    const categories = labelMappings.labels.categories;
    const categories_by_id = categories?.by_id || {};
    console.log('Categories by ID:', categories_by_id);
    if (categories_by_id) {
      return categories_by_id[categoryId] || `Category ${categoryId}`;
    }
    
    return `Category ${categoryId}`;
  };

  // Prediction Results Component
  const PredictionResultsCard = () => {
    if (!predictionResult) return null;
    
    const { 
      final_label, 
      confidence, 
      category_probabilities
    } = predictionResult;
    
    // Sort category probabilities by value
    const sortedCategories = category_probabilities 
      ? Object.entries(category_probabilities)
          .map(([id, prob]) => ({
            id: parseInt(id),
            label: getCategoryLabel(id),
            probability: prob * 100
          }))
          .sort((a, b) => b.probability - a.probability)
      : [];
    
    return (
      <Card className="mb-4 border-primary">
        <Card.Header className="bg-primary text-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0">
            <i className="bi bi-trophy-fill me-2"></i>
            AI Category Prediction Results
          </h5>
          <Button 
            variant="light" 
            size="sm"
            onClick={handleGetComparisonResults}
            disabled={comparisonLoading}
          >
            {comparisonLoading ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Loading...
              </>
            ) : (
              <>
                <i className="bi bi-bar-chart-line me-2"></i>
                Compare Metrics
              </>
            )}
          </Button>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <div className="text-center mb-4">
                <h6 className="text-muted mb-2">Predicted Category</h6>
                <h2 className="text-primary mb-2">{final_label}</h2>
                <Badge bg="success" className="px-3 py-2" style={{ fontSize: '1rem' }}>
                  {formatPercentage(confidence * 100)} Confidence
                </Badge>
              </div>
              
              {/* Top Category Probabilities */}
              <div className="mb-3">
                <h6 className="text-muted mb-3">Top Predicted Categories</h6>
                {labelMappingsLoading ? (
                  <div className="text-center py-3">
                    <Spinner animation="border" size="sm" className="me-2" />
                    <span className="text-muted">Loading category labels...</span>
                  </div>
                ) : (
                  sortedCategories.slice(0, 5).map((cat, index) => (
                  <div key={cat.id} className="mb-2">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span>
                        {index === 0 && <i className="bi bi-star-fill text-warning me-2"></i>}
                        {cat.label}
                      </span>
                      <Badge bg={index === 0 ? 'primary' : 'secondary'}>
                        {formatPercentage(cat.probability)}
                      </Badge>
                    </div>
                    <ProgressBar 
                      now={cat.probability} 
                      variant={index === 0 ? 'primary' : 'secondary'}
                      style={{ height: '8px' }}
                    />
                  </div>
                  ))
                )}
              </div>
            </Col>
            
            {!isInfluencer && (
              <Col md={6}>
                {/* Additional Metadata */}
                <div className="mt-4">
                  <h6 className="text-muted mb-2">Analysis Details</h6>
                  <ListGroup variant="flush" className="small">
                    <ListGroup.Item className="px-0 d-flex justify-content-between">
                      <span>Result ID:</span>
                      <code>{predictionResult.result_id}</code>
                    </ListGroup.Item>
                    <ListGroup.Item className="px-0 d-flex justify-content-between">
                      <span>Analysis Time:</span>
                      <span>{new Date(predictionResult.result_time).toLocaleString()}</span>
                    </ListGroup.Item>
                  </ListGroup>
                </div>
              </Col>
            )}
          </Row>
          
          {/* Show all category probabilities in expandable section */}
          {sortedCategories.length > 5 && (
            <Accordion className="mt-4">
              <Accordion.Item eventKey="0">
                <Accordion.Header>
                  View All Category Probabilities ({sortedCategories.length} categories)
                </Accordion.Header>
                <Accordion.Body>
                  <Row>
                    {sortedCategories.map((cat) => (
                      <Col md={6} key={cat.id} className="mb-2">
                        <div className="d-flex justify-content-between align-items-center">
                          <span className="small">{cat.label}</span>
                          <Badge bg="light" text="dark" className="small">
                            {formatPercentage(cat.probability)}
                          </Badge>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </Accordion.Body>
              </Accordion.Item>
            </Accordion>
          )}
        </Card.Body>
      </Card>
    );
  };
  
  // Overview Cards Component
  const OverviewCards = () => {
    if (!inferenceData) return null;
    
    return (
      <Row className="mb-4">
        <Col md={3}>
        <Card className="h-100 inference-overview-card">
          <Card.Body className="text-center">
            <h5 className="mb-3 text-dark">Inference Status</h5>
            <div className="mb-2">
              <span className="me-2">Enabled:</span>
              <Badge bg={inferenceData.enabled ? 'success' : 'secondary'}>
                {inferenceData.enabled ? 'Yes' : 'No'}
              </Badge>
            </div>
            <div>
              <span className="me-2">Prepared:</span>
              <Badge bg={inferenceData.prepared ? 'success' : 'warning'}>
                {inferenceData.prepared ? 'Ready' : 'Not Ready'}
              </Badge>
            </div>
          </Card.Body>
        </Card>
      </Col>
      
      <Col md={3}>
        <Card className="h-100 inference-overview-card">
          <Card.Body className="text-center">
            <h3 className="text-primary">{formatNumber(inferenceData.metadata?.total_chunks)}</h3>
            <small className="text-muted">Total Chunks</small>
            <hr />
            <small>
              Chunk Size: {inferenceData.metadata?.chunk_size || 'N/A'}<br />
              Overlap: {inferenceData.metadata?.overlap_size || 'N/A'}
            </small>
          </Card.Body>
        </Card>
      </Col>

      <Col md={3}>
        <Card className="h-100 inference-overview-card">
          <Card.Body className="text-center">
            <h3 className="text-success">{formatNumber(inferenceData.metadata?.num_posts_analyzed)}</h3>
            <small className="text-muted">Posts Analyzed</small>
            <hr />
            <small>
              Biography Length: {inferenceData.metadata?.biography_length || 'N/A'}
            </small>
          </Card.Body>
        </Card>
      </Col>

      <Col md={3}>
        <Card className="h-100 inference-overview-card">
          <Card.Body className="text-center">
            <h3 className="text-warning">{formatNumber(inferenceData.metadata?.num_hashtags)}</h3>
            <small className="text-muted">Unique Hashtags</small>
            <hr />
            <small>
              Model: {inferenceData.metadata?.model_name || 'N/A'}
            </small>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
  };

  // Text Data Section Component
  const TextDataSection = () => {
    const { text_data } = inferenceData;
    
    if (!text_data) {
      return (
        <Alert variant="warning">
          <i className="bi bi-exclamation-triangle me-2"></i>
          Text data is not available.
        </Alert>
      );
    }

    // Pagination for post texts
    const totalPosts = text_data.post_texts?.length || 0;
    const totalPostPages = Math.ceil(totalPosts / postsPerPage);
    const startIndex = (postTextsPage - 1) * postsPerPage;
    const endIndex = startIndex + postsPerPage;
    const currentPosts = text_data.post_texts?.slice(startIndex, endIndex) || [];

    // Sort hashtags by frequency
    const sortedHashtags = text_data.hashtag_dict 
      ? Object.entries(text_data.hashtag_dict)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 20) // Show top 20
      : [];

    return (
      <div>
        {/* Biography Section */}
        {text_data.biography && (
          <Card className="mb-4">
            <Card.Header>
              <h6 className="mb-0">
                <i className="bi bi-person-lines-fill me-2"></i>
                Biography
              </h6>
            </Card.Header>
            <Card.Body>
              <p className="mb-2">{text_data.biography}</p>
              <small className="text-muted">
                Character count: {text_data.biography.length}
              </small>
            </Card.Body>
          </Card>
        )}

        {/* Hashtags Section */}
        {sortedHashtags.length > 0 && (
          <Card className="mb-4">
            <Card.Header>
              <h6 className="mb-0">
                <i className="bi bi-hash me-2"></i>
                Top Hashtags
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="d-flex flex-wrap gap-2">
                {sortedHashtags.map(([hashtag, count]) => (
                  <OverlayTrigger
                    key={hashtag}
                    placement="top"
                    overlay={<Tooltip>Used {count} times</Tooltip>}
                  >
                    <Badge 
                      bg="primary" 
                      className="px-3 py-2 hashtag-badge"
                      style={{ fontSize: `${Math.min(1 + (count / 10) * 0.2, 1.5)}rem` }}
                    >
                      #{hashtag} ({count})
                    </Badge>
                  </OverlayTrigger>
                ))}
              </div>
            </Card.Body>
          </Card>
        )}

        {/* Post Texts Section */}
        {currentPosts.length > 0 && (
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h6 className="mb-0">
                <i className="bi bi-file-text me-2"></i>
                Post Texts ({totalPosts} total)
              </h6>
              <small className="text-muted">
                Showing {startIndex + 1}-{Math.min(endIndex, totalPosts)} of {totalPosts}
              </small>
            </Card.Header>
            <Card.Body>
              <Accordion className="post-text-accordion">
                {currentPosts.map((post, index) => (
                  <Accordion.Item key={startIndex + index} eventKey={String(startIndex + index)}>
                    <Accordion.Header>
                      Post #{startIndex + index + 1} - {post.substring(0, 100)}...
                    </Accordion.Header>
                    <Accordion.Body>
                      <p>{post}</p>
                      <small className="text-muted">
                        Character count: {post.length}
                      </small>
                    </Accordion.Body>
                  </Accordion.Item>
                ))}
              </Accordion>
              
              {totalPostPages > 1 && (
                <div className="d-flex justify-content-center mt-3">
                  <Pagination size="sm">
                    <Pagination.First 
                      onClick={() => setPostTextsPage(1)}
                      disabled={postTextsPage === 1}
                    />
                    <Pagination.Prev 
                      onClick={() => setPostTextsPage(postTextsPage - 1)}
                      disabled={postTextsPage === 1}
                    />
                    {[...Array(Math.min(5, totalPostPages))].map((_, i) => {
                      const pageNum = i + 1;
                      return (
                        <Pagination.Item
                          key={pageNum}
                          active={pageNum === postTextsPage}
                          onClick={() => setPostTextsPage(pageNum)}
                        >
                          {pageNum}
                        </Pagination.Item>
                      );
                    })}
                    <Pagination.Next 
                      onClick={() => setPostTextsPage(postTextsPage + 1)}
                      disabled={postTextsPage === totalPostPages}
                    />
                    <Pagination.Last 
                      onClick={() => setPostTextsPage(totalPostPages)}
                      disabled={postTextsPage === totalPostPages}
                    />
                  </Pagination>
                </div>
              )}
            </Card.Body>
          </Card>
        )}
      </div>
    );
  };

  // User Information Section
  const UserInfoSection = () => {
    const { user_info } = inferenceData;
    
    if (!user_info) {
      return (
        <Alert variant="warning">
          <i className="bi bi-exclamation-triangle me-2"></i>
          User information is not available.
        </Alert>
      );
    }

    return (
      <Card>
        <Card.Header>
          <h6 className="mb-0">
            <i className="bi bi-person-badge me-2"></i>
            User Information
          </h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <ListGroup variant="flush" className="user-info-list">
                <ListGroup.Item className="d-flex justify-content-between">
                  <span>Account Type:</span>
                  <Badge bg="info">{user_info.account_type || 'N/A'}</Badge>
                </ListGroup.Item>
                <ListGroup.Item className="d-flex justify-content-between">
                  <span>Followers:</span>
                  <strong>{formatNumber(user_info.followers)}</strong>
                </ListGroup.Item>
              </ListGroup>
            </Col>
            <Col md={6}>
              <ListGroup variant="flush" className="user-info-list">
                <ListGroup.Item className="d-flex justify-content-between">
                  <span>Verified:</span>
                  <Badge bg={user_info.is_verified ? 'success' : 'secondary'}>
                    {user_info.is_verified ? 'Yes' : 'No'}
                  </Badge>
                </ListGroup.Item>
                <ListGroup.Item className="d-flex justify-content-between">
                  <span>Posts Count:</span>
                  <strong>{formatNumber(user_info.posts_count)}</strong>
                </ListGroup.Item>
              </ListGroup>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    );
  };

  // Metadata Section
  const MetadataSection = () => {
    const { metadata } = inferenceData;
    
    if (!metadata) {
      return (
        <Alert variant="warning">
          <i className="bi bi-exclamation-triangle me-2"></i>
          Metadata is not available.
        </Alert>
      );
    }

    return (
      <Card>
        <Card.Header>
          <h6 className="mb-0">
            <i className="bi bi-gear me-2"></i>
            Model Configuration & Preprocessing
          </h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <h6 className="text-muted mb-3">Model Settings</h6>
              <Table responsive size="sm" borderless className="metadata-table">
                <tbody>
                  <tr>
                    <td>Model Name:</td>
                    <td><Badge bg="dark">{metadata.model_name || 'N/A'}</Badge></td>
                  </tr>
                  <tr>
                    <td>Chunk Size:</td>
                    <td>{metadata.chunk_size || 'N/A'}</td>
                  </tr>
                  <tr>
                    <td>Overlap Size:</td>
                    <td>{metadata.overlap_size || 'N/A'}</td>
                  </tr>
                  <tr>
                    <td>Total Chunks:</td>
                    <td>{metadata.total_chunks || 'N/A'}</td>
                  </tr>
                </tbody>
              </Table>
            </Col>
            
            <Col md={6}>
              <h6 className="text-muted mb-3">Preprocessing Settings</h6>
              <Table responsive size="sm" borderless className="metadata-table">
                <tbody>
                  <tr>
                    <td>Emojis Removed:</td>
                    <td>
                      <Badge bg={metadata.preprocessing?.emojis_removed ? 'success' : 'secondary'}>
                        {metadata.preprocessing?.emojis_removed ? 'Yes' : 'No'}
                      </Badge>
                    </td>
                  </tr>
                  <tr>
                    <td>Hashtags Included:</td>
                    <td>
                      <Badge bg={metadata.preprocessing?.hashtags_included ? 'success' : 'secondary'}>
                        {metadata.preprocessing?.hashtags_included ? 'Yes' : 'No'}
                      </Badge>
                    </td>
                  </tr>
                  <tr>
                    <td>Biography Length:</td>
                    <td>{formatNumber(metadata.biography_length)}</td>
                  </tr>
                  <tr>
                    <td>Posts Analyzed:</td>
                    <td>{formatNumber(metadata.num_posts_analyzed)}</td>
                  </tr>
                </tbody>
              </Table>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    );
  };

  // Chunks Visualization Section
  const ChunksSection = () => {
    const { chunks } = inferenceData;
    
    if (!chunks || chunks.length === 0) {
      return (
        <Alert variant="info">
          <i className="bi bi-info-circle me-2"></i>
          No chunk data available.
        </Alert>
      );
    }

    // Pagination for chunks
    const totalChunks = chunks.length;
    const totalChunkPages = Math.ceil(totalChunks / chunksPerPage);
    const startIndex = (chunksPage - 1) * chunksPerPage;
    const endIndex = startIndex + chunksPerPage;
    const currentChunks = chunks.slice(startIndex, endIndex);

    return (
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h6 className="mb-0">
            <i className="bi bi-segmented-nav me-2"></i>
            Tokenized Chunks ({totalChunks} total)
          </h6>
          <small className="text-muted">
            Showing {startIndex + 1}-{Math.min(endIndex, totalChunks)} of {totalChunks}
          </small>
        </Card.Header>
        <Card.Body>
          <Accordion className="chunk-accordion">
            {currentChunks.map((chunk, index) => (
              <Accordion.Item key={startIndex + index} eventKey={String(startIndex + index)}>
                <Accordion.Header>
                  <div className="d-flex align-items-center gap-3">
                    <Badge bg="primary">Chunk #{chunk.chunk_index}</Badge>
                    <Badge bg="secondary">{chunk.chunk_type || 'Unknown Type'}</Badge>
                    <small className="text-muted">
                      Tokens: {chunk.input_ids?.length || 0}
                    </small>
                  </div>
                </Accordion.Header>
                <Accordion.Body>
                  <Row>
                    <Col md={6}>
                      <h6 className="text-muted">Chunk Information</h6>
                      <Table responsive size="sm" borderless className="metadata-table">
                        <tbody>
                          <tr>
                            <td>Chunk Index:</td>
                            <td>{chunk.chunk_index}</td>
                          </tr>
                          <tr>
                            <td>Chunk Type:</td>
                            <td><Badge bg="info">{chunk.chunk_type || 'N/A'}</Badge></td>
                          </tr>
                          <tr>
                            <td>Input IDs Length:</td>
                            <td>{chunk.input_ids?.length || 0}</td>
                          </tr>
                          <tr>
                            <td>Attention Mask Length:</td>
                            <td>{chunk.attention_mask?.length || 0}</td>
                          </tr>
                        </tbody>
                      </Table>
                    </Col>
                    <Col md={6}>
                      <h6 className="text-muted">Token Statistics</h6>
                      <div className="mb-2">
                        <small className="text-muted">Attention Mask Coverage</small>
                        <ProgressBar 
                          className="attention-mask-progress"
                          now={chunk.attention_mask ? 
                            (chunk.attention_mask.filter(x => x === 1).length / chunk.attention_mask.length) * 100 : 0
                          } 
                          label={`${chunk.attention_mask ? 
                            Math.round((chunk.attention_mask.filter(x => x === 1).length / chunk.attention_mask.length) * 100) : 0
                          }%`}
                        />
                      </div>
                      <small className="text-muted">
                        Active Tokens: {chunk.attention_mask?.filter(x => x === 1).length || 0} / {chunk.attention_mask?.length || 0}
                      </small>
                    </Col>
                  </Row>
                  
                  {/* Optional: Show first few token IDs */}
                  <div className="mt-3">
                    <h6 className="text-muted">Sample Token IDs (first 20)</h6>
                    <div className="d-flex flex-wrap gap-1">
                      {chunk.input_ids?.slice(0, 20).map((tokenId, idx) => (
                        <Badge key={idx} bg="light" text="dark" className="font-monospace chunk-token-badge">
                          {tokenId}
                        </Badge>
                      ))}
                      {chunk.input_ids?.length > 20 && (
                        <Badge bg="secondary">... +{chunk.input_ids.length - 20} more</Badge>
                      )}
                    </div>
                  </div>
                </Accordion.Body>
              </Accordion.Item>
            ))}
          </Accordion>
          
          {totalChunkPages > 1 && (
            <div className="d-flex justify-content-center mt-3">
              <Pagination size="sm">
                <Pagination.First 
                  onClick={() => setChunksPage(1)}
                  disabled={chunksPage === 1}
                />
                <Pagination.Prev 
                  onClick={() => setChunksPage(chunksPage - 1)}
                  disabled={chunksPage === 1}
                />
                {[...Array(Math.min(5, totalChunkPages))].map((_, i) => {
                  const pageNum = i + 1;
                  return (
                    <Pagination.Item
                      key={pageNum}
                      active={pageNum === chunksPage}
                      onClick={() => setChunksPage(pageNum)}
                    >
                      {pageNum}
                    </Pagination.Item>
                  );
                })}
                <Pagination.Next 
                  onClick={() => setChunksPage(chunksPage + 1)}
                  disabled={chunksPage === totalChunkPages}
                />
                <Pagination.Last 
                  onClick={() => setChunksPage(totalChunkPages)}
                  disabled={chunksPage === totalChunkPages}
                />
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>
    );
  };

  return (
    <div>
      {/* Prediction Results Card - Show at the top if available */}
      <PredictionResultsCard />

      {/* Only show sections below for non-influencer users */}
      {!isInfluencer && (
        <>
          {/* Overview Cards */}
          {inferenceData && <OverviewCards />}

          {/* Sub-tabs for different sections - Only show if inference data exists */}
          {inferenceData && (
            <Tab.Container activeKey={activeSubTab} onSelect={setActiveSubTab}>
              <Card>
              <Card.Header className="inference-card-header">
                <Nav variant="tabs" className="inference-subtabs">
                  <Nav.Item>
                    <Nav.Link eventKey="overview">
                      <i className="bi bi-grid-3x3-gap me-2"></i>
                      Text Data
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link eventKey="userinfo">
                      <i className="bi bi-person-badge me-2"></i>
                      User Info
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link eventKey="metadata">
                      <i className="bi bi-gear me-2"></i>
                      Model Config
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link eventKey="chunks">
                      <i className="bi bi-segmented-nav me-2"></i>
                      Chunks
                    </Nav.Link>
                  </Nav.Item>
                </Nav>
              </Card.Header>
              <Card.Body>
                <Tab.Content>
                  <Tab.Pane eventKey="overview">
                    <TextDataSection />
                  </Tab.Pane>
                  <Tab.Pane eventKey="userinfo">
                    <UserInfoSection />
                  </Tab.Pane>
                  <Tab.Pane eventKey="metadata">
                    <MetadataSection />
                  </Tab.Pane>
                  <Tab.Pane eventKey="chunks">
                    <ChunksSection />
                  </Tab.Pane>
                </Tab.Content>
              </Card.Body>
            </Card>
          </Tab.Container>
          )}
        </>
      )}
    </div>
  );
};

export default InferenceDataTab;