import React from 'react';
import { Card, Button, Alert, Badge, ListGroup, Spinner } from 'react-bootstrap';
import { FaPlay, FaCheckCircle, FaExclamationTriangle, FaClock } from 'react-icons/fa';

const AnalysisControl = ({ 
  queueStatus, 
  isAnalyzing, 
  onStartAnalysis, 
  analysisStatus 
}) => {
  const canStartAnalysis = queueStatus?.total_users > 0 && !isAnalyzing;

  const getStatusBadge = () => {
    if (!analysisStatus) return null;

    switch (analysisStatus.status) {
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

  const formatTime = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString();
  };

  const getEstimatedTime = () => {
    if (!analysisStatus?.progress?.estimated_completion) return null;
    const now = Date.now() / 1000;
    const remaining = analysisStatus.progress.estimated_completion - now;
    
    if (remaining <= 0) return 'Almost done...';
    
    const minutes = Math.floor(remaining / 60);
    const seconds = Math.floor(remaining % 60);
    
    if (minutes > 0) {
      return `~${minutes}m ${seconds}s remaining`;
    }
    return `~${seconds}s remaining`;
  };

  return (
    <Card>
      <Card.Header>
        <h5 className="mb-0">Analysis Control</h5>
      </Card.Header>
      <Card.Body>
        {/* Current Status */}
        <div className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong>Status:</strong>
            {getStatusBadge()}
          </div>
          
          {analysisStatus && (
            <ListGroup variant="flush">
              <ListGroup.Item className="px-0 py-2">
                <div className="d-flex justify-content-between">
                  <span>Analysis Running:</span>
                  <strong>{isAnalyzing ? 'Yes' : 'No'}</strong>
                </div>
              </ListGroup.Item>
              
              {analysisStatus.progress && (
                <>
                  <ListGroup.Item className="px-0 py-2">
                    <div className="d-flex justify-content-between">
                      <span>Users Analyzed:</span>
                      <strong>
                        {analysisStatus.progress.analyzed_users || 0} / {analysisStatus.progress.total_users || 0}
                      </strong>
                    </div>
                  </ListGroup.Item>
                  
                  {analysisStatus.progress.current_user && (
                    <ListGroup.Item className="px-0 py-2">
                      <div className="d-flex justify-content-between">
                        <span>Current User:</span>
                        <strong className="text-truncate ms-2" style={{ maxWidth: '150px' }}>
                          {analysisStatus.progress.current_user}
                        </strong>
                      </div>
                    </ListGroup.Item>
                  )}
                  
                  {analysisStatus.errors_count > 0 && (
                    <ListGroup.Item className="px-0 py-2">
                      <div className="d-flex justify-content-between">
                        <span>Errors:</span>
                        <Badge bg="warning">{analysisStatus.errors_count}</Badge>
                      </div>
                    </ListGroup.Item>
                  )}
                </>
              )}
            </ListGroup>
          )}
        </div>

        {/* Queue Summary */}
        <div className="mb-4">
          <Alert variant={queueStatus?.total_users > 0 ? 'info' : 'secondary'}>
            <strong>Queue:</strong> {queueStatus?.total_users || 0} users ready
            {queueStatus?.total_users > 0 && queueStatus.categories && (
              <div className="mt-2">
                <small>
                  {Object.keys(queueStatus.categories).length} categories
                </small>
              </div>
            )}
          </Alert>
        </div>

        {/* Time Estimate */}
        {isAnalyzing && analysisStatus?.progress && (
          <div className="mb-4">
            <Alert variant="info">
              <FaClock className="me-2" />
              {getEstimatedTime() || 'Calculating time remaining...'}
            </Alert>
          </div>
        )}

        {/* Start Button */}
        <div className="d-grid">
          <Button
            variant={canStartAnalysis ? 'success' : 'secondary'}
            size="lg"
            onClick={onStartAnalysis}
            disabled={!canStartAnalysis}
          >
            {isAnalyzing ? (
              <>
                <Spinner size="sm" animation="border" className="me-2" />
                Analysis in Progress...
              </>
            ) : queueStatus?.total_users > 0 ? (
              <>
                <FaPlay className="me-2" />
                Start Analysis
              </>
            ) : (
              'Add Users to Queue First'
            )}
          </Button>
        </div>

        {/* Info Messages */}
        {canStartAnalysis && (
          <Alert variant="success" className="mt-3">
            <FaCheckCircle className="me-2" />
            Ready to analyze {queueStatus.total_users} users
          </Alert>
        )}

        {isAnalyzing && (
          <Alert variant="warning" className="mt-3">
            <FaExclamationTriangle className="me-2" />
            Do not close this tab while analysis is running
          </Alert>
        )}

        {/* Analysis Info */}
        <div className="mt-3">
          <small className="text-muted">
            <strong>Note:</strong> Analysis runs in the background and processes users individually. 
            Errors on individual users won't stop the overall process.
          </small>
        </div>
      </Card.Body>
    </Card>
  );
};

export default AnalysisControl;