import React from 'react';
import { Row, Col, Card, ProgressBar, Badge, Alert, ListGroup } from 'react-bootstrap';
import { FaClock, FaUser, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

const DualProgressMonitor = ({
  textAnalysisState,
  isTextMonitoring,
  metricsAnalysisStatus,
  metricsAnalysisProgress,
  isMetricsAnalyzing
}) => {
  // Text Analysis Progress
  const getTextProgressPercentage = () => {
    if (!textAnalysisState) return 0;
    // Use progressPercentage directly from analysisState
    return textAnalysisState.progressPercentage || 0;
  };

  const getTextProgressVariant = () => {
    const percentage = getTextProgressPercentage();
    if (percentage < 30) return 'danger';
    if (percentage < 60) return 'warning';
    if (percentage < 90) return 'info';
    return 'success';
  };

  // Metrics Analysis Progress
  const getMetricsProgressPercentage = () => {
    if (!metricsAnalysisProgress) return 0;
    return metricsAnalysisProgress.percentage_complete || 0;
  };

  const getMetricsProgressVariant = () => {
    const percentage = getMetricsProgressPercentage();
    if (percentage < 30) return 'danger';
    if (percentage < 60) return 'warning';
    if (percentage < 90) return 'info';
    return 'success';
  };

  const formatTime = (seconds) => {
    if (!seconds) return 'N/A';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const getMetricsElapsedTime = () => {
    if (!metricsAnalysisProgress?.start_time) return 'N/A';
    const now = Date.now() / 1000;
    const elapsed = now - metricsAnalysisProgress.start_time;
    return formatTime(elapsed);
  };

  const getMetricsEstimatedTimeRemaining = () => {
    if (!metricsAnalysisProgress?.estimated_completion) return 'Calculating...';
    const now = Date.now() / 1000;
    const remaining = metricsAnalysisProgress.estimated_completion - now;
    
    if (remaining <= 0) return 'Almost done...';
    return formatTime(remaining);
  };

  return (
    <div className="mb-4">
      <h4 className="mb-3">Analysis Progress</h4>
      
      <Row>
        {/* Text Analysis Progress */}
        <Col lg={6}>
          <Card className="h-100">
            <Card.Header className="bg-success text-white">
              <h6 className="mb-0">Text Analysis Progress</h6>
            </Card.Header>
            <Card.Body>
              {(textAnalysisState?.status === 'in_progress' || textAnalysisState?.running) ? (
                <>
                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-2">
                      <span>Overall Progress</span>
                      <strong>{getTextProgressPercentage().toFixed(1)}%</strong>
                    </div>
                    <ProgressBar 
                      now={getTextProgressPercentage()} 
                      variant={getTextProgressVariant()}
                      animated
                      striped
                      label={`${getTextProgressPercentage().toFixed(1)}%`}
                    />
                  </div>

                  {/* Statistics */}
                  <ListGroup variant="flush">
                    {textAnalysisState.analyzedUsers !== undefined && (
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>Users Analyzed:</span>
                          <strong>
                            {textAnalysisState.analyzedUsers} / {textAnalysisState.totalUsers || '?'}
                          </strong>
                        </div>
                      </ListGroup.Item>
                    )}
                    {textAnalysisState.currentUser && (
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span><FaUser className="me-2" />Current User:</span>
                          <strong className="text-truncate ms-2" style={{ maxWidth: '200px' }}>
                            {textAnalysisState.currentUser}
                          </strong>
                        </div>
                      </ListGroup.Item>
                    )}
                    {textAnalysisState.errorsCount > 0 && (
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>Errors:</span>
                          <Badge bg="warning">{textAnalysisState.errorsCount}</Badge>
                        </div>
                      </ListGroup.Item>
                    )}
                    {textAnalysisState.elapsedTime && (
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span><FaClock className="me-2" />Elapsed Time:</span>
                          <strong>{formatTime(textAnalysisState.elapsedTime)}</strong>
                        </div>
                      </ListGroup.Item>
                    )}
                  </ListGroup>

                  <Alert variant="info" className="mt-3">
                    <FaClock className="me-2" />
                    Text analysis in progress...
                  </Alert>
                </>
              ) : (
                <Alert variant="secondary">
                  Text analysis is not currently running
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Metrics Analysis Progress */}
        <Col lg={6}>
          <Card className="h-100">
            <Card.Header className="bg-primary text-white">
              <h6 className="mb-0">Metrics Analysis Progress</h6>
            </Card.Header>
            <Card.Body>
              {isMetricsAnalyzing ? (
                <>
                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-2">
                      <span>Overall Progress</span>
                      <strong>{getMetricsProgressPercentage().toFixed(1)}%</strong>
                    </div>
                    <ProgressBar 
                      now={getMetricsProgressPercentage()} 
                      variant={getMetricsProgressVariant()}
                      animated
                      striped
                      label={`${getMetricsProgressPercentage().toFixed(1)}%`}
                    />
                  </div>

                  {/* Statistics */}
                  <ListGroup variant="flush">
                    <ListGroup.Item className="px-0 py-2">
                      <div className="d-flex justify-content-between">
                        <span>Users Analyzed:</span>
                        <strong>
                          {metricsAnalysisProgress?.analyzed_users || 0} / {metricsAnalysisProgress?.total_users || 0}
                        </strong>
                      </div>
                    </ListGroup.Item>
                    {metricsAnalysisProgress?.current_user && (
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span><FaUser className="me-2" />Current User:</span>
                          <strong className="text-truncate ms-2" style={{ maxWidth: '200px' }}>
                            {metricsAnalysisProgress.current_user}
                          </strong>
                        </div>
                      </ListGroup.Item>
                    )}
                    {metricsAnalysisProgress?.current_category && (
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>Category:</span>
                          <Badge bg="info">{metricsAnalysisProgress.current_category}</Badge>
                        </div>
                      </ListGroup.Item>
                    )}
                    {metricsAnalysisStatus?.errors_count > 0 && (
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>Errors:</span>
                          <Badge bg="warning">{metricsAnalysisStatus.errors_count}</Badge>
                        </div>
                      </ListGroup.Item>
                    )}
                  </ListGroup>

                  {/* Time Information */}
                  <Card className="mt-3 bg-light">
                    <Card.Body>
                      <Row>
                        <Col>
                          <small className="text-muted">Elapsed:</small>
                          <div><strong>{getMetricsElapsedTime()}</strong></div>
                        </Col>
                        <Col>
                          <small className="text-muted">Remaining:</small>
                          <div><strong>{getMetricsEstimatedTimeRemaining()}</strong></div>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>

                  <Alert variant="info" className="mt-3">
                    <FaClock className="me-2" />
                    Metrics analysis in progress...
                  </Alert>
                </>
              ) : (
                <Alert variant="secondary">
                  Metrics analysis is not currently running
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Combined Status */}
      {(textAnalysisState?.status === 'in_progress' || textAnalysisState?.running || isMetricsAnalyzing) && (
        <Alert variant="warning" className="mt-3">
          <FaExclamationTriangle className="me-2" />
          <strong>Analyses Running</strong>
          <p className="mb-0 mt-2">
            {(textAnalysisState?.status === 'in_progress' || textAnalysisState?.running) && 'Text analysis is running. '}
            {isMetricsAnalyzing && 'Metrics analysis is running. '}
            Please keep this tab open.
          </p>
        </Alert>
      )}

      {/* Completion Messages */}
      {(textAnalysisState?.status === 'success' || textAnalysisState?.status === 'completed_with_errors') && !textAnalysisState?.running && !isMetricsAnalyzing && (
        <Alert variant="success" className="mt-3">
          <FaCheckCircle className="me-2" />
          Text analysis completed {textAnalysisState?.status === 'completed_with_errors' ? 'with errors' : 'successfully'}!
        </Alert>
      )}

      {metricsAnalysisStatus?.status === 'completed' && textAnalysisState?.status !== 'in_progress' && (
        <Alert variant="success" className="mt-3">
          <FaCheckCircle className="me-2" />
          Metrics analysis completed successfully!
        </Alert>
      )}
    </div>
  );
};

export default DualProgressMonitor;