import React, { useState } from 'react';
import { Card, Table, Badge, Accordion, Row, Col, ProgressBar, Button } from 'react-bootstrap';
import { FaUsers, FaHeart, FaChartLine, FaChevronDown, FaChevronUp } from 'react-icons/fa';

const FollowerSegments = ({ segments }) => {
  const [expandedSegment, setExpandedSegment] = useState(null);

  if (!segments) {
    return null;
  }

  const formatNumber = (num) => {
    if (!num && num !== 0) return '0';
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return Math.round(num).toLocaleString();
  };

  const formatPercentage = (num) => {
    if (!num && num !== 0) return '0%';
    return num.toFixed(2) + '%';
  };

  const segmentOrder = [
    '0-2K', '2K-10K', '10K-50K', '50K-100K', 
    '100K-250K', '250K-500K', '500K-1M', '1M+'
  ];

  const segmentLabels = {
    '0-2K': 'Nano',
    '2K-10K': 'Micro (Lower)',
    '10K-50K': 'Micro (Upper)',
    '50K-100K': 'Mid-tier',
    '100K-250K': 'Macro (Lower)',
    '250K-500K': 'Macro (Upper)',
    '500K-1M': 'Mega',
    '1M+': 'Celebrity'
  };

  const getSegmentVariant = (segmentName) => {
    const variants = {
      '0-2K': 'secondary',
      '2K-10K': 'info',
      '10K-50K': 'primary',
      '50K-100K': 'success',
      '100K-250K': 'warning',
      '250K-500K': 'danger',
      '500K-1M': 'dark',
      '1M+': 'dark'
    };
    return variants[segmentName] || 'secondary';
  };

  const toggleSegment = (segmentName) => {
    setExpandedSegment(expandedSegment === segmentName ? null : segmentName);
  };

  const orderedSegments = segmentOrder.filter(key => segments[key]);

  return (
    <Card className="mb-4">
      <Card.Header>
        <h6 className="mb-0">
          <FaUsers className="me-2" />
          Follower Segments Analysis
        </h6>
      </Card.Header>
      <Card.Body>
        <Accordion activeKey={expandedSegment}>
          {orderedSegments.map(segmentName => {
            const segment = segments[segmentName];
            if (!segment) return null;

            const isExpanded = expandedSegment === segmentName;
            const hasUsers = segment.users && segment.users.length > 0;

            return (
              <Card key={segmentName} className="mb-2">
                <Card.Header 
                  className="d-flex justify-content-between align-items-center"
                  style={{ cursor: hasUsers ? 'pointer' : 'default' }}
                  onClick={() => hasUsers && toggleSegment(segmentName)}
                >
                  <div className="d-flex align-items-center">
                    <Badge 
                      bg={getSegmentVariant(segmentName)} 
                      className="me-2"
                    >
                      {segmentName}
                    </Badge>
                    <span className="text-muted small">
                      {segmentLabels[segmentName]}
                    </span>
                  </div>
                  <div className="d-flex align-items-center">
                    <Badge bg="light" text="dark" className="me-2">
                      {segment.count || 0} users
                    </Badge>
                    {hasUsers && (
                      isExpanded ? <FaChevronUp /> : <FaChevronDown />
                    )}
                  </div>
                </Card.Header>

                <Accordion.Collapse eventKey={segmentName}>
                  <Card.Body>
                    {/* Segment Metrics */}
                    <Row className="mb-3">
                      <Col md={3}>
                        <div className="text-center">
                          <h6>Total Followers</h6>
                          <p className="mb-0 fw-bold">{formatNumber(segment.total_follower_count)}</p>
                        </div>
                      </Col>
                      <Col md={3}>
                        <div className="text-center">
                          <h6>Avg Followers</h6>
                          <p className="mb-0 fw-bold">{formatNumber(segment.avg_follower_count)}</p>
                          <small className="text-muted">
                            Median: {formatNumber(segment.median_follower_count)}
                          </small>
                        </div>
                      </Col>
                      <Col md={3}>
                        <div className="text-center">
                          <h6>Total Engagement</h6>
                          <p className="mb-0 fw-bold">{formatNumber(segment.total_engagement)}</p>
                        </div>
                      </Col>
                      <Col md={3}>
                        <div className="text-center">
                          <h6>Avg Engagement</h6>
                          <p className="mb-0 fw-bold">{formatNumber(segment.avg_engagement)}</p>
                          <small className="text-muted">
                            Median: {formatNumber(segment.median_engagement)}
                          </small>
                        </div>
                      </Col>
                    </Row>

                    {/* Additional Metrics */}
                    <Row className="mb-3">
                      <Col md={4}>
                        <div>
                          <small className="text-muted">Engagement Rate</small>
                          <p className="mb-0 fw-bold">{formatPercentage(segment.avg_engagement_rate)}</p>
                        </div>
                      </Col>
                      <Col md={4}>
                        <div>
                          <small className="text-muted">Posting Frequency</small>
                          <p className="mb-0 fw-bold">{segment.avg_posting_frequency?.toFixed(2) || '0'}/week</p>
                        </div>
                      </Col>
                      <Col md={4}>
                        <div>
                          <small className="text-muted">Content Distribution</small>
                          <div className="d-flex align-items-center">
                            {segment.content_type_distribution && (
                              <>
                                <Badge bg="primary" className="me-1">
                                  Feed: {segment.content_type_distribution.FEED || 0}
                                </Badge>
                                <Badge bg="success">
                                  Reels: {segment.content_type_distribution.REELS || 0}
                                </Badge>
                              </>
                            )}
                          </div>
                        </div>
                      </Col>
                    </Row>

                    {/* Users List */}
                    {hasUsers && (
                      <div>
                        <h6 className="mb-2">Users in this segment</h6>
                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                          <Table responsive striped bordered hover size="sm">
                            <thead>
                              <tr>
                                <th>Instagram URL</th>
                                <th>Followers</th>
                                <th>Following</th>
                                <th>Ratio</th>
                              </tr>
                            </thead>
                            <tbody>
                              {segment.users.map((user, idx) => {
                                const ratio = user.following_count > 0 
                                  ? (user.follower_count / user.following_count).toFixed(2)
                                  : 'N/A';
                                return (
                                  <tr key={idx}>
                                    <td>
                                      <a 
                                        href={user.ig_url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-decoration-none"
                                      >
                                        {user.ig_url.replace('https://instagram.com/', '@')}
                                      </a>
                                    </td>
                                    <td>{formatNumber(user.follower_count)}</td>
                                    <td>{formatNumber(user.following_count)}</td>
                                    <td>
                                      <Badge 
                                        bg={ratio === 'N/A' ? 'secondary' : 
                                            parseFloat(ratio) > 10 ? 'success' : 
                                            parseFloat(ratio) > 1 ? 'primary' : 'warning'}
                                      >
                                        {ratio}
                                      </Badge>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </Card.Body>
                </Accordion.Collapse>
              </Card>
            );
          })}
        </Accordion>

        {/* Summary Stats */}
        {orderedSegments.length > 0 && (
          <Card className="mt-3 bg-light">
            <Card.Body>
              <h6 className="mb-3">Segment Distribution</h6>
              <Row>
                {orderedSegments.map(segmentName => {
                  const segment = segments[segmentName];
                  const count = segment?.count || 0;
                  const totalUsers = Object.values(segments).reduce((sum, seg) => sum + (seg?.count || 0), 0);
                  const percentage = totalUsers > 0 ? (count / totalUsers) * 100 : 0;

                  return (
                    <Col key={segmentName} xs={6} md={3} className="mb-2">
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <Badge bg={getSegmentVariant(segmentName)} className="me-1">
                            {segmentName}
                          </Badge>
                          <small>{count} users</small>
                        </div>
                        <ProgressBar 
                          now={percentage} 
                          variant={getSegmentVariant(segmentName)}
                          style={{ height: '8px' }}
                        />
                        <small className="text-muted">{percentage.toFixed(1)}%</small>
                      </div>
                    </Col>
                  );
                })}
              </Row>
            </Card.Body>
          </Card>
        )}
      </Card.Body>
    </Card>
  );
};

export default FollowerSegments;