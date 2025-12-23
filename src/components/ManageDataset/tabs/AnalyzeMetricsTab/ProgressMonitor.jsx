import React from 'react';
import { Card, ProgressBar, Row, Col, Badge, Alert, Button, ListGroup } from 'react-bootstrap';
import { FaClock, FaUser, FaLayerGroup, FaCheckCircle, FaExclamationTriangle, FaSync } from 'react-icons/fa';

const ProgressMonitor = ({ 
  isAnalyzing, 
  analysisStatus, 
  analysisProgress,
  onRefresh 
}) => {
  const getProgressPercentage = () => {
    if (!analysisProgress) return 0;
    return analysisProgress.percentage_complete || 0;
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

  const getElapsedTime = () => {
    if (!analysisProgress?.start_time) return 'N/A';
    const now = Date.now() / 1000;
    const elapsed = now - analysisProgress.start_time;
    return formatTime(elapsed);
  };

  const getEstimatedTimeRemaining = () => {
    if (!analysisProgress?.estimated_completion) return 'Calculating...';
    const now = Date.now() / 1000;
    const remaining = analysisProgress.estimated_completion - now;
    
    if (remaining <= 0) return 'Almost done...';
    return formatTime(remaining);
  };

  const getProgressVariant = () => {
    const percentage = getProgressPercentage();
    if (percentage < 30) return 'danger';
    if (percentage < 60) return 'warning';
    if (percentage < 90) return 'info';
    return 'success';
  };

  const getStatusIcon = () => {
    if (!analysisStatus) return null;
    
    switch (analysisStatus.status) {
      case 'completed':
        return <FaCheckCircle className="text-success" />;
      case 'error':
        return <FaExclamationTriangle className="text-danger" />;
      case 'in_progress':
        return <FaClock className="text-primary" />;
      default:
        return null;
    }
  };

  if (!analysisStatus && !analysisProgress) {
    return (
      <Card>
        <Card.Body className="text-center py-5">
          <h5>No Analysis in Progress</h5>
          <p className="text-muted">Start an analysis from the Queue Management tab</p>
          <Button variant="outline-primary" onClick={onRefresh}>
            <FaSync className="me-2" />
            Check Status
          </Button>
        </Card.Body>
      </Card>
    );
  }

  return (
    <div>
      {/* Main Progress Card */}
      <Card className="mb-4">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              {getStatusIcon()} Analysis Progress
            </h5>
            <Button variant="outline-primary" size="sm" onClick={onRefresh}>
              <FaSync className="me-2" />
              Refresh
            </Button>
          </div>
        </Card.Header>
        <Card.Body>
          {/* Progress Bar */}
          <div className="mb-4">
            <div className="d-flex justify-content-between mb-2">
              <span>Overall Progress</span>
              <strong>{getProgressPercentage().toFixed(1)}%</strong>
            </div>
            <ProgressBar 
              now={getProgressPercentage()} 
              variant={getProgressVariant()}
              animated={isAnalyzing}
              striped={isAnalyzing}
              label={`${getProgressPercentage().toFixed(1)}%`}
            />
          </div>

          {/* Statistics Grid */}
          <Row className="mb-4">
            <Col md={3} sm={6} className="mb-3">
              <Card bg="light">
                <Card.Body className="text-center">
                  <h4>{analysisProgress?.analyzed_users || 0}</h4>
                  <small className="text-muted">Users Analyzed</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3} sm={6} className="mb-3">
              <Card bg="light">
                <Card.Body className="text-center">
                  <h4>{analysisProgress?.total_users || 0}</h4>
                  <small className="text-muted">Total Users</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3} sm={6} className="mb-3">
              <Card bg="light">
                <Card.Body className="text-center">
                  <h4>{analysisStatus?.errors_count || 0}</h4>
                  <small className="text-muted">Errors</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3} sm={6} className="mb-3">
              <Card bg="light">
                <Card.Body className="text-center">
                  <h4>
                    {analysisProgress?.total_users > 0 
                      ? (analysisProgress.total_users - analysisProgress.analyzed_users)
                      : 0}
                  </h4>
                  <small className="text-muted">Remaining</small>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Current Processing Info */}
          {analysisProgress?.current_user && (
            <Alert variant="info">
              <FaUser className="me-2" />
              <strong>Currently Processing:</strong> {analysisProgress.current_user}
              {analysisProgress.current_category && (
                <>
                  <Badge bg="secondary" className="ms-2">
                    <FaLayerGroup className="me-1" />
                    {analysisProgress.current_category}
                  </Badge>
                </>
              )}
            </Alert>
          )}

          {/* Time Information */}
          <ListGroup>
            <ListGroup.Item>
              <div className="d-flex justify-content-between">
                <span><FaClock className="me-2" />Elapsed Time:</span>
                <strong>{getElapsedTime()}</strong>
              </div>
            </ListGroup.Item>
            <ListGroup.Item>
              <div className="d-flex justify-content-between">
                <span><FaClock className="me-2" />Estimated Time Remaining:</span>
                <strong>{getEstimatedTimeRemaining()}</strong>
              </div>
            </ListGroup.Item>
            {analysisProgress?.start_time && (
              <ListGroup.Item>
                <div className="d-flex justify-content-between">
                  <span>Started At:</span>
                  <strong>{new Date(analysisProgress.start_time * 1000).toLocaleTimeString()}</strong>
                </div>
              </ListGroup.Item>
            )}
          </ListGroup>
        </Card.Body>
      </Card>

      {/* Status Messages */}
      {analysisStatus?.status === 'completed' && (
        <Alert variant="success">
          <FaCheckCircle className="me-2" />
          <strong>Analysis Complete!</strong> 
          <p className="mb-0 mt-2">
            Successfully analyzed {analysisProgress?.analyzed_users || 0} users.
            {analysisStatus.errors_count > 0 && (
              <> Encountered {analysisStatus.errors_count} errors during processing.</>
            )}
          </p>
        </Alert>
      )}

      {analysisStatus?.status === 'error' && (
        <Alert variant="danger">
          <FaExclamationTriangle className="me-2" />
          <strong>Analysis Stopped with Errors</strong>
          <p className="mb-0 mt-2">
            Analyzed {analysisProgress?.analyzed_users || 0} out of {analysisProgress?.total_users || 0} users.
            Encountered {analysisStatus.errors_count || 0} errors.
          </p>
        </Alert>
      )}

      {isAnalyzing && (
        <Alert variant="warning">
          <FaExclamationTriangle className="me-2" />
          <strong>Analysis in Progress</strong>
          <p className="mb-0 mt-2">
            Please keep this tab open. The analysis will continue running in the background.
          </p>
        </Alert>
      )}
    </div>
  );
};

export default ProgressMonitor;