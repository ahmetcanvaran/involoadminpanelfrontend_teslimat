import React from 'react';
import { Row, Col, Card, Table, Badge, ProgressBar } from 'react-bootstrap';
import { 
  FaUsers, FaHeart, FaChartLine, FaClock, 
  FaVideo, FaImage, FaHashtag 
} from 'react-icons/fa';
import FollowerSegments from './FollowerSegments';

const CategoryMetrics = ({ category, metrics }) => {
  if (!metrics) {
    return (
      <Card>
        <Card.Body>
          <p className="text-muted">No metrics available for {category}</p>
        </Card.Body>
      </Card>
    );
  }

  const formatNumber = (num) => {
    if (!num) return '0';
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return Math.round(num).toLocaleString();
  };

  const getPostingHourDistribution = () => {
    if (!metrics.posting_hours) return null;
    
    const total = Object.values(metrics.posting_hours).reduce((sum, val) => sum + val, 0);
    const maxValue = Math.max(...Object.values(metrics.posting_hours));
    
    return Object.entries(metrics.posting_hours).map(([timeRange, count]) => {
      const percentage = total > 0 ? (count / total) * 100 : 0;
      const barHeight = maxValue > 0 ? (count / maxValue) * 100 : 0;
      
      return { timeRange, count, percentage, barHeight };
    });
  };

  const getContentRatio = () => {
    if (!metrics.content_type_counts) return null;
    
    const feed = metrics.content_type_counts.FEED || 0;
    const reels = metrics.content_type_counts.REELS || 0;
    const total = feed + reels;
    
    if (total === 0) return null;
    
    return {
      feedPercentage: (feed / total) * 100,
      reelsPercentage: (reels / total) * 100,
      total
    };
  };

  const contentRatio = getContentRatio();
  const postingDistribution = getPostingHourDistribution();

  return (
    <div>
      {/* Overview Cards */}
      <Row className="mb-4">
        <Col md={3} sm={6} className="mb-3">
          <Card>
            <Card.Body>
              <div className="d-flex align-items-center">
                <FaUsers className="text-primary me-3" size={24} />
                <div>
                  <h5 className="mb-0">{metrics.total_users || 0}</h5>
                  <small className="text-muted">Total Users</small>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3} sm={6} className="mb-3">
          <Card>
            <Card.Body>
              <div className="d-flex align-items-center">
                <FaHeart className="text-danger me-3" size={24} />
                <div>
                  <h5 className="mb-0">{formatNumber(metrics.total_follower_count)}</h5>
                  <small className="text-muted">Total Followers</small>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3} sm={6} className="mb-3">
          <Card>
            <Card.Body>
              <div className="d-flex align-items-center">
                <FaChartLine className="text-success me-3" size={24} />
                <div>
                  <h5 className="mb-0">{formatNumber(metrics.total_engagement)}</h5>
                  <small className="text-muted">Total Engagement</small>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3} sm={6} className="mb-3">
          <Card>
            <Card.Body>
              <div className="d-flex align-items-center">
                <FaClock className="text-warning me-3" size={24} />
                <div>
                  <h5 className="mb-0">{metrics.posting_frequency_per_week?.toFixed(1) || '0'}</h5>
                  <small className="text-muted">Posts/Week</small>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        {/* Subcategories */}
        {metrics.subcategories && Object.keys(metrics.subcategories).length > 0 && (
          <Col lg={6} className="mb-4">
            <Card>
              <Card.Header>
                <h6 className="mb-0">
                  <FaHashtag className="me-2" />
                  Subcategories
                </h6>
              </Card.Header>
              <Card.Body>
                <Table responsive striped bordered hover size="sm">
                  <thead>
                    <tr>
                      <th>Subcategory</th>
                      <th>Users</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(metrics.subcategories).map(([subcat, count]) => {
                      const percentage = metrics.total_users > 0 
                        ? ((count / metrics.total_users) * 100).toFixed(1)
                        : 0;
                      return (
                        <tr key={subcat}>
                          <td>{subcat}</td>
                          <td>{count}</td>
                          <td>
                            <ProgressBar 
                              now={percentage} 
                              label={`${percentage}%`}
                              variant="info"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Engagement Metrics */}
        <Col lg={6} className="mb-4">
          <Card>
            <Card.Header>
              <h6 className="mb-0">Engagement Statistics</h6>
            </Card.Header>
            <Card.Body>
              <Table responsive striped size="sm">
                <tbody>
                  <tr>
                    <td>Average Followers</td>
                    <td className="text-end">
                      <strong>{formatNumber(metrics.avg_follower_count)}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Median Followers</td>
                    <td className="text-end">
                      <strong>{formatNumber(metrics.median_follower_count)}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Average Engagement</td>
                    <td className="text-end">
                      <strong>{formatNumber(metrics.avg_engagement)}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Median Engagement</td>
                    <td className="text-end">
                      <strong>{formatNumber(metrics.median_engagement)}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Avg Engagement per Content</td>
                    <td className="text-end">
                      <strong>{formatNumber(metrics.avg_engagement_per_content)}</strong>
                    </td>
                  </tr>
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        {/* Content Type Distribution */}
        {contentRatio && (
          <Col lg={6} className="mb-4">
            <Card>
              <Card.Header>
                <h6 className="mb-0">Content Type Distribution</h6>
              </Card.Header>
              <Card.Body>
                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-2">
                    <span><FaImage className="me-2" />Feed Posts</span>
                    <strong>{metrics.content_type_counts?.FEED || 0}</strong>
                  </div>
                  <ProgressBar 
                    now={contentRatio.feedPercentage} 
                    variant="primary"
                    label={`${contentRatio.feedPercentage.toFixed(1)}%`}
                  />
                </div>
                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-2">
                    <span><FaVideo className="me-2" />Reels</span>
                    <strong>{metrics.content_type_counts?.REELS || 0}</strong>
                  </div>
                  <ProgressBar 
                    now={contentRatio.reelsPercentage} 
                    variant="success"
                    label={`${contentRatio.reelsPercentage.toFixed(1)}%`}
                  />
                </div>
                <div className="text-center mt-3">
                  <Badge bg="secondary">
                    Feed:Reels Ratio = {metrics.content_type_ratios?.FEED_to_REELS?.toFixed(2) || 'N/A'}
                  </Badge>
                </div>

                {/* Engagement by Content Type */}
                {metrics.avg_eng_per_content_type && (
                  <div className="mt-4">
                    <h6>Engagement by Content Type</h6>
                    <Table responsive size="sm">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th className="text-end">Average</th>
                          {metrics.median_eng_per_content_type && (
                            <th className="text-end">Median</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Feed</td>
                          <td className="text-end">
                            {formatNumber(metrics.avg_eng_per_content_type.FEED)}
                          </td>
                          {metrics.median_eng_per_content_type && (
                            <td className="text-end">
                              {formatNumber(metrics.median_eng_per_content_type.FEED)}
                            </td>
                          )}
                        </tr>
                        <tr>
                          <td>Reels</td>
                          <td className="text-end">
                            {formatNumber(metrics.avg_eng_per_content_type.REELS)}
                          </td>
                          {metrics.median_eng_per_content_type && (
                            <td className="text-end">
                              {formatNumber(metrics.median_eng_per_content_type.REELS)}
                            </td>
                          )}
                        </tr>
                      </tbody>
                    </Table>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Posting Hours Distribution */}
        {postingDistribution && (
          <Col lg={6} className="mb-4">
            <Card>
              <Card.Header>
                <h6 className="mb-0">
                  <FaClock className="me-2" />
                  Posting Time Distribution
                </h6>
              </Card.Header>
              <Card.Body>
                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {postingDistribution.map(({ timeRange, count, percentage, barHeight }) => (
                    <div key={timeRange} className="mb-2">
                      <div className="d-flex justify-content-between mb-1">
                        <small>{timeRange}</small>
                        <small>{count} posts ({percentage.toFixed(1)}%)</small>
                      </div>
                      <ProgressBar 
                        now={barHeight} 
                        variant="info"
                        style={{ height: '10px' }}
                      />
                    </div>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </Col>
        )}
      </Row>

      {/* Follower Segments */}
      {metrics.follower_segments && (
        <FollowerSegments segments={metrics.follower_segments} />
      )}

      {/* Summary Statistics */}
      <Card>
        <Card.Header>
          <h6 className="mb-0">Category Summary</h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={4}>
              <p className="mb-2">
                <strong>Total Users:</strong> {metrics.total_users || 0}
              </p>
              <p className="mb-2">
                <strong>Total Followers:</strong> {formatNumber(metrics.total_follower_count)}
              </p>
              <p className="mb-2">
                <strong>Total Engagement:</strong> {formatNumber(metrics.total_engagement)}
              </p>
            </Col>
            <Col md={4}>
              <p className="mb-2">
                <strong>Avg Followers:</strong> {formatNumber(metrics.avg_follower_count)}
              </p>
              <p className="mb-2">
                <strong>Avg Engagement:</strong> {formatNumber(metrics.avg_engagement)}
              </p>
              <p className="mb-2">
                <strong>Posts/Week:</strong> {metrics.posting_frequency_per_week?.toFixed(2) || '0'}
              </p>
            </Col>
            <Col md={4}>
              <p className="mb-2">
                <strong>Feed Posts:</strong> {metrics.content_type_counts?.FEED || 0}
              </p>
              <p className="mb-2">
                <strong>Reels:</strong> {metrics.content_type_counts?.REELS || 0}
              </p>
              <p className="mb-2">
                <strong>Subcategories:</strong> {metrics.subcategories ? Object.keys(metrics.subcategories).length : 0}
              </p>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    </div>
  );
};

export default CategoryMetrics;