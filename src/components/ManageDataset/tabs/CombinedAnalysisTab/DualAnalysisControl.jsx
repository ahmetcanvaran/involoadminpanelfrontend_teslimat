import React from 'react';
import { Row, Col, Card, Button, Alert, Badge, ListGroup, Spinner } from 'react-bootstrap';
import { FaPlay, FaCheckCircle, FaExclamationTriangle, FaClock, FaRocket } from 'react-icons/fa';

const DualAnalysisControl = ({
  // Text Analysis Props
  textQueueSize,
  textAnalysisState,
  onStartTextAnalysis,
  isTextAnalyzing,
  
  // Metrics Analysis Props
  metricsQueueStatus,
  metricsAnalysisStatus,
  onStartMetricsAnalysis,
  isMetricsAnalyzing
}) => {
  const canStartTextAnalysis = textQueueSize > 0 && !isTextAnalyzing;
  const canStartMetricsAnalysis = metricsQueueStatus?.total_users > 0 && !isMetricsAnalyzing;

  const getTextStatusBadge = () => {
    if (!textAnalysisState) return null;
    
    switch (textAnalysisState.status) {
      case 'in_progress':
        return <Badge bg="primary">In Progress</Badge>;
      case 'success':
      case 'completed_with_errors':
        return <Badge bg="success">Completed</Badge>;
      case 'error':
        return <Badge bg="danger">Error</Badge>;
      case 'idle':
        return <Badge bg="secondary">Idle</Badge>;
      default:
        return null;
    }
  };

  const getMetricsStatusBadge = () => {
    if (!metricsAnalysisStatus) return null;

    switch (metricsAnalysisStatus.status) {
      case 'in_progress':
        return <Badge bg="primary">In Progress</Badge>;
      case 'completed':
        return <Badge bg="success">Completed</Badge>;
      case 'error':
        return <Badge bg="danger">Error</Badge>;
      case 'idle':
        return <Badge bg="secondary">Idle</Badge>;
      default:
        return null;
    }
  };

  const handleStartBoth = async () => {
    if (canStartTextAnalysis) {
      await onStartTextAnalysis();
    }
    if (canStartMetricsAnalysis) {
      await onStartMetricsAnalysis();
    }
  };

  const canStartBoth = canStartTextAnalysis && canStartMetricsAnalysis;

  return (
    <div className="mb-4">
      <h4 className="mb-3">Analysis Control</h4>
      
      {/* Combined Start Button */}
      {canStartBoth && (
        <Card className="mb-3 border-warning">
          <Card.Body className="text-center">
            <h5 className="mb-3">Start Both Analyses</h5>
            <Button
              variant="warning"
              size="lg"
              onClick={handleStartBoth}
              className="px-5"
            >
              <FaRocket className="me-2" />
              Start Both Text & Metrics Analysis
            </Button>
            <div className="mt-3">
              <small className="text-muted">
                This will start both analyses simultaneously for optimal efficiency
              </small>
            </div>
          </Card.Body>
        </Card>
      )}

      <Row>
        {/* Text Analysis Control */}
        <Col lg={6}>
          <Card className="h-100">
            <Card.Header className="bg-success text-white">
              <h6 className="mb-0">Text Analysis Control</h6>
            </Card.Header>
            <Card.Body>
              {/* Status */}
              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <strong>Status:</strong>
                  {getTextStatusBadge()}
                </div>
                
                <ListGroup variant="flush">
                  <ListGroup.Item className="px-0 py-2">
                    <div className="d-flex justify-content-between">
                      <span>Queue Size:</span>
                      <strong>{textQueueSize || 0} users</strong>
                    </div>
                  </ListGroup.Item>
                  <ListGroup.Item className="px-0 py-2">
                    <div className="d-flex justify-content-between">
                      <span>Analysis Running:</span>
                      <strong>{isTextAnalyzing || textAnalysisState?.running ? 'Yes' : 'No'}</strong>
                    </div>
                  </ListGroup.Item>
                  {textAnalysisState?.progressPercentage !== undefined && (
                    <>
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>Progress:</span>
                          <strong>{textAnalysisState.progressPercentage || 0}%</strong>
                        </div>
                      </ListGroup.Item>
                      {textAnalysisState.currentUser && (
                        <ListGroup.Item className="px-0 py-2">
                          <div className="d-flex justify-content-between">
                            <span>Current:</span>
                            <strong className="text-truncate ms-2" style={{ maxWidth: '150px' }}>
                              {textAnalysisState.currentUser}
                            </strong>
                          </div>
                        </ListGroup.Item>
                      )}
                    </>
                  )}
                </ListGroup>
              </div>

              {/* Queue Summary */}
              <Alert variant={textQueueSize > 0 ? 'info' : 'secondary'}>
                <strong>Queue:</strong> {textQueueSize || 0} users ready
              </Alert>

              {/* Start Button */}
              <div className="d-grid">
                <Button
                  variant={canStartTextAnalysis ? 'success' : 'secondary'}
                  size="lg"
                  onClick={onStartTextAnalysis}
                  disabled={!canStartTextAnalysis}
                >
                  {isTextAnalyzing ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Text Analysis in Progress...
                    </>
                  ) : textQueueSize > 0 ? (
                    <>
                      <FaPlay className="me-2" />
                      Start Text Analysis
                    </>
                  ) : (
                    'Add Users to Queue First'
                  )}
                </Button>
              </div>

              {canStartTextAnalysis && (
                <Alert variant="success" className="mt-3">
                  <FaCheckCircle className="me-2" />
                  Ready to analyze {textQueueSize} users for text
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Metrics Analysis Control */}
        <Col lg={6}>
          <Card className="h-100">
            <Card.Header className="bg-primary text-white">
              <h6 className="mb-0">Metrics Analysis Control</h6>
            </Card.Header>
            <Card.Body>
              {/* Status */}
              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <strong>Status:</strong>
                  {getMetricsStatusBadge()}
                </div>
                
                <ListGroup variant="flush">
                  <ListGroup.Item className="px-0 py-2">
                    <div className="d-flex justify-content-between">
                      <span>Queue Size:</span>
                      <strong>{metricsQueueStatus?.total_users || 0} users</strong>
                    </div>
                  </ListGroup.Item>
                  <ListGroup.Item className="px-0 py-2">
                    <div className="d-flex justify-content-between">
                      <span>Analysis Running:</span>
                      <strong>{isMetricsAnalyzing ? 'Yes' : 'No'}</strong>
                    </div>
                  </ListGroup.Item>
                  {metricsAnalysisStatus?.progress && (
                    <>
                      <ListGroup.Item className="px-0 py-2">
                        <div className="d-flex justify-content-between">
                          <span>Progress:</span>
                          <strong>
                            {metricsAnalysisStatus.progress.analyzed_users || 0} / {metricsAnalysisStatus.progress.total_users || 0}
                          </strong>
                        </div>
                      </ListGroup.Item>
                      {metricsAnalysisStatus.progress.current_user && (
                        <ListGroup.Item className="px-0 py-2">
                          <div className="d-flex justify-content-between">
                            <span>Current:</span>
                            <strong className="text-truncate ms-2" style={{ maxWidth: '150px' }}>
                              {metricsAnalysisStatus.progress.current_user}
                            </strong>
                          </div>
                        </ListGroup.Item>
                      )}
                      {metricsAnalysisStatus.errors_count > 0 && (
                        <ListGroup.Item className="px-0 py-2">
                          <div className="d-flex justify-content-between">
                            <span>Errors:</span>
                            <Badge bg="warning">{metricsAnalysisStatus.errors_count}</Badge>
                          </div>
                        </ListGroup.Item>
                      )}
                    </>
                  )}
                </ListGroup>
              </div>

              {/* Queue Summary */}
              <Alert variant={metricsQueueStatus?.total_users > 0 ? 'info' : 'secondary'}>
                <strong>Queue:</strong> {metricsQueueStatus?.total_users || 0} users ready
                {metricsQueueStatus?.total_users > 0 && metricsQueueStatus.categories && (
                  <div className="mt-2">
                    <small>
                      {Object.keys(metricsQueueStatus.categories).length} categories
                    </small>
                  </div>
                )}
              </Alert>

              {/* Start Button */}
              <div className="d-grid">
                <Button
                  variant={canStartMetricsAnalysis ? 'primary' : 'secondary'}
                  size="lg"
                  onClick={onStartMetricsAnalysis}
                  disabled={!canStartMetricsAnalysis}
                >
                  {isMetricsAnalyzing ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Metrics Analysis in Progress...
                    </>
                  ) : metricsQueueStatus?.total_users > 0 ? (
                    <>
                      <FaPlay className="me-2" />
                      Start Metrics Analysis
                    </>
                  ) : (
                    'Add Users to Queue First'
                  )}
                </Button>
              </div>

              {canStartMetricsAnalysis && (
                <Alert variant="info" className="mt-3">
                  <FaCheckCircle className="me-2" />
                  Ready to analyze {metricsQueueStatus.total_users} users for metrics
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Warning Messages */}
      {(isTextAnalyzing || isMetricsAnalyzing) && (
        <Alert variant="warning" className="mt-3">
          <FaExclamationTriangle className="me-2" />
          Do not close this tab while analysis is running. The analyses run in the background on the server.
        </Alert>
      )}

      {/* Info */}
      <div className="mt-3">
        <small className="text-muted">
          <strong>Note:</strong> Text and Metrics analyses run independently. You can start one, both, or run them at different times. 
          Errors on individual users won't stop the overall process.
        </small>
      </div>
    </div>
  );
};

export default DualAnalysisControl;