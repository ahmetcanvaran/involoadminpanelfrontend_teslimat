import React from 'react';
import { Card, Row, Col, Badge, ProgressBar } from 'react-bootstrap';

const AttributionMetricsCard = ({ summary }) => {
  if (!summary) {
    return null;
  }

  const { totals, percentages, effectiveness } = summary;
  
  // Content type colors
  const colors = {
    feed: '#0d6efd',
    reels: '#198754',
    organic: '#6c757d'
  };

  // Determine best performing content type
  const getBestPerformer = () => {
    const types = [
      { name: 'Feed', value: parseFloat(effectiveness.feed_per_post) || 0 },
      { name: 'Reels', value: parseFloat(effectiveness.reels_per_post) || 0 }
    ];

    const best = types.reduce((max, type) =>
      type.value > max.value ? type : max, types[0]
    );

    return best.value > 0 ? best : null;
  };

  const bestPerformer = getBestPerformer();

  return (
    <Card className="h-100">
      <Card.Header className="bg-light">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-speedometer2 me-2"></i>
          Attribution Effectiveness
        </h6>
      </Card.Header>
      <Card.Body>
        {/* Media Attribution Rate */}
        <div className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="fw-semibold">Media Attribution Rate</span>
            <Badge bg="primary" className="px-3 py-2">
              {percentages.media_attribution_rate}%
            </Badge>
          </div>
          <ProgressBar>
            <ProgressBar 
              variant="primary" 
              now={parseFloat(percentages.media_attribution_rate)} 
              label={`Media: ${percentages.media_attribution_rate}%`}
            />
            <ProgressBar 
              variant="secondary" 
              now={parseFloat(percentages.organic)} 
              label={`Organic: ${percentages.organic}%`}
            />
          </ProgressBar>
          <small className="text-muted">
            {percentages.media_attribution_rate}% of follower growth comes from your content
          </small>
        </div>

        {/* Content Type Breakdown */}
        <div className="mb-4">
          <h6 className="mb-3 text-dark">Attribution by Content Type</h6>
          <Row className="g-2">
            <Col xs={6}>
              <div className="text-center p-2 border rounded">
                <i className="bi bi-image" style={{ color: colors.feed, fontSize: '1.5rem' }}></i>
                <div className="mt-1">
                  <small className="d-block text-muted">Feed</small>
                  <strong style={{ color: colors.feed }}>{totals.feed.toLocaleString()}</strong>
                  <Badge bg="light" text="dark" className="d-block mt-1">
                    {percentages.feed}%
                  </Badge>
                </div>
              </div>
            </Col>
            <Col xs={6}>
              <div className="text-center p-2 border rounded">
                <i className="bi bi-play-circle" style={{ color: colors.reels, fontSize: '1.5rem' }}></i>
                <div className="mt-1">
                  <small className="d-block text-muted">Reels</small>
                  <strong style={{ color: colors.reels }}>{totals.reels.toLocaleString()}</strong>
                  <Badge bg="light" text="dark" className="d-block mt-1">
                    {percentages.reels}%
                  </Badge>
                </div>
              </div>
            </Col>
          </Row>
        </div>

        {/* Effectiveness Metrics */}
        <div className="mb-3">
          <h6 className="mb-3 text-dark">Follows per Post</h6>
          <div className="space-y-2">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="small">
                <i className="bi bi-image me-1" style={{ color: colors.feed }}></i>
                Feed Posts
              </span>
              <strong>{effectiveness.feed_per_post} follows/post</strong>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="small">
                <i className="bi bi-play-circle me-1" style={{ color: colors.reels }}></i>
                Reels
              </span>
              <strong>{effectiveness.reels_per_post} follows/post</strong>
            </div>
          </div>
        </div>

        {/* Best Performer Badge */}
        {bestPerformer && (
          <div className="mt-3 p-2 bg-light rounded text-center">
            <small className="text-muted d-block mb-1">Most Effective Content</small>
            <Badge bg="success" className="px-3 py-2">
              <i className="bi bi-trophy me-1"></i>
              {bestPerformer.name} - {bestPerformer.value} follows/post
            </Badge>
          </div>
        )}

        {/* Total Summary */}
        <div className="mt-3 pt-3 border-top">
          <Row className="text-center">
            <Col xs={6}>
              <h5 className="mb-0 text-primary">{totals.total.toLocaleString()}</h5>
              <small className="text-muted">Total New Follows</small>
            </Col>
            <Col xs={6}>
              <h5 className="mb-0 text-secondary">{totals.organic.toLocaleString()}</h5>
              <small className="text-muted">Organic Follows</small>
            </Col>
          </Row>
        </div>
      </Card.Body>
    </Card>
  );
};

export default AttributionMetricsCard;