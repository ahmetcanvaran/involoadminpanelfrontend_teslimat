import React from 'react';
import { 
  Card, 
  Button, 
  ProgressBar, 
  Row, 
  Col, 
  Badge,
  Alert,
  Spinner
} from 'react-bootstrap';

const ProgressMonitoring = ({ 
  analysisState, 
  onStartAnalysis, 
  isMonitoring,
  queueSize 
}) => {
  const formatTime = (seconds) => {
    if (!seconds || seconds === 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'idle': return 'secondary';
      case 'in_progress': return 'primary';
      case 'success': return 'success';
      case 'completed_with_errors': return 'warning';
      case 'error': return 'danger';
      default: return 'secondary';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'idle': return 'bi-play-circle';
      case 'in_progress': return 'bi-arrow-repeat';
      case 'success': return 'bi-check-circle';
      case 'completed_with_errors': return 'bi-exclamation-circle';
      case 'error': return 'bi-x-circle';
      default: return 'bi-question-circle';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'idle': return 'Ready';
      case 'in_progress': return 'In Progress';
      case 'success': return 'Completed';
      case 'completed_with_errors': return 'Completed with Errors';
      case 'error': return 'Failed';
      default: return status.replace('_', ' ').toUpperCase();
    }
  };

  const canStartAnalysis = analysisState.status === 'idle' && queueSize > 0;

  return (
    <Card className="mb-4">
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Analysis Progress</h5>
          <div className="d-flex gap-2">
            <Badge bg={getStatusColor(analysisState.status)} className="d-flex align-items-center">
              <i className={`${getStatusIcon(analysisState.status)} me-1`}></i>
              {getStatusText(analysisState.status)}
            </Badge>
            {isMonitoring && (
              <Badge bg="info" className="d-flex align-items-center">
                <Spinner animation="border" size="sm" className="me-1" />
                Monitoring
              </Badge>
            )}
          </div>
        </div>
      </Card.Header>
      <Card.Body>
        {analysisState.status === 'in_progress' && (
          <>
            <div className="mb-4">
              <div className="d-flex justify-content-between mb-2">
                <span>Overall Progress</span>
                <span className="fw-bold">
                  {analysisState.progressPercentage.toFixed(1)}%
                </span>
              </div>
              <ProgressBar 
                now={analysisState.progressPercentage} 
                animated 
                striped 
                variant="primary"
                label={`${analysisState.analyzedUsers} / ${analysisState.totalUsers} users`}
              />
            </div>
            
            <Row className="text-center">
              <Col md={3}>
                <div className="mb-3">
                  <small className="text-muted d-block">Current User</small>
                  <div className="fw-bold text-truncate">
                    {analysisState.currentUser || 'Initializing...'}
                  </div>
                </div>
              </Col>
              <Col md={3}>
                <div className="mb-3">
                  <small className="text-muted d-block">Progress</small>
                  <div className="fw-bold">
                    {analysisState.analyzedUsers} / {analysisState.totalUsers}
                  </div>
                </div>
              </Col>
              <Col md={3}>
                <div className="mb-3">
                  <small className="text-muted d-block">Elapsed Time</small>
                  <div className="fw-bold">
                    {formatTime(analysisState.elapsedTime)}
                  </div>
                </div>
              </Col>
              <Col md={3}>
                <div className="mb-3">
                  <small className="text-muted d-block">Errors</small>
                  <div className={`fw-bold ${analysisState.errorsCount > 0 ? 'text-danger' : ''}`}>
                    {analysisState.errorsCount}
                  </div>
                </div>
              </Col>
            </Row>

            {analysisState.errorsCount > 0 && (
              <Alert variant="warning" className="mb-0">
                <i className="bi bi-exclamation-triangle me-2"></i>
                {analysisState.errorsCount} user(s) encountered errors during analysis
              </Alert>
            )}
          </>
        )}
        
        {analysisState.status === 'idle' && (
          <div className="text-center py-4">
            <i className="bi bi-play-circle text-muted" style={{ fontSize: '3rem' }}></i>
            <p className="mt-3 mb-3 text-muted">
              {queueSize > 0 
                ? `Ready to analyze ${queueSize} user${queueSize !== 1 ? 's' : ''}` 
                : 'Add users to queue before starting analysis'}
            </p>
            <Button 
              variant="success" 
              size="lg"
              onClick={onStartAnalysis}
              disabled={!canStartAnalysis}
            >
              <i className="bi bi-play-fill me-2"></i>
              Start Analysis
            </Button>
          </div>
        )}
        
        {analysisState.status === 'success' && (
          <div className="text-center py-4">
            <i className="bi bi-check-circle text-success" style={{ fontSize: '3rem' }}></i>
            <h5 className="mt-3 text-success">Analysis Completed Successfully!</h5>
            <p className="text-muted">
              Analyzed {analysisState.analyzedUsers} users in {formatTime(analysisState.elapsedTime)}
            </p>
          </div>
        )}

        {analysisState.status === 'completed_with_errors' && (
          <div className="text-center py-4">
            <i className="bi bi-exclamation-circle text-warning" style={{ fontSize: '3rem' }}></i>
            <h5 className="mt-3 text-warning">Analysis Completed with Errors</h5>
            <p className="text-muted">
              Successfully analyzed {analysisState.analyzedUsers - analysisState.errorsCount} of {analysisState.totalUsers} users
            </p>
            <p className="text-danger">
              {analysisState.errorsCount} user(s) failed
            </p>
          </div>
        )}

        {analysisState.status === 'error' && (
          <div className="text-center py-4">
            <i className="bi bi-x-circle text-danger" style={{ fontSize: '3rem' }}></i>
            <h5 className="mt-3 text-danger">Analysis Failed</h5>
            <p className="text-muted">
              An error occurred during the analysis process
            </p>
            <Button 
              variant="primary" 
              onClick={onStartAnalysis}
              disabled={queueSize === 0}
            >
              <i className="bi bi-arrow-clockwise me-2"></i>
              Retry Analysis
            </Button>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default ProgressMonitoring;