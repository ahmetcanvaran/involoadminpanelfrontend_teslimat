import React from 'react';
import { Card, ListGroup, Badge, ProgressBar, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

const BatchCard = ({ batch, index, metadata }) => {
  const navigate = useNavigate();
  
  // Get download count from metadata statistics
  const downloadedCount = metadata?.statistics?.downloaded_users_per_batch?.[batch.batch_id] || 0;
  const totalCount = batch.number_of_users || 0;
  const downloadPercentage = totalCount > 0 ? (downloadedCount / totalCount * 100) : 0;
  
  // Determine if batch has downloads
  const hasDownloads = downloadedCount > 0;
  
  // Determine progress bar variant
  const getProgressVariant = () => {
    if (downloadPercentage >= 100) return 'success';
    if (downloadPercentage >= 50) return 'info';
    if (downloadPercentage > 0) return 'warning';
    return 'secondary';
  };

  const handleViewBatchDetails = () => {
    navigate(`/batch/${batch.batch_id}`);
  };

  // Format the last edited date
  const formatLastEdited = (dateString) => {
    if (!dateString) return 'Never';
    
    // Check if the date is in DD/MM/YYYY HH:MM:SS format
    if (dateString.includes('/')) {
      // Parse DD/MM/YYYY HH:MM:SS format
      const [datePart, timePart] = dateString.split(' ');
      const [day, month, year] = datePart.split('/');
      const [hours, minutes, seconds] = timePart ? timePart.split(':') : ['00', '00', '00'];
      
      const date = new Date(year, month - 1, day, hours, minutes, seconds);
      return date.toLocaleString();
    }
    
    // Otherwise, try to parse as ISO date
    try {
      return new Date(dateString).toLocaleString();
    } catch (e) {
      return dateString;
    }
  };

  return (
    <Card className="h-100 batch-card">
      <Card.Header className={`batch-card-header ${hasDownloads ? 'complete' : ''}`}>
        <div className="d-flex justify-content-between align-items-center">
          <h6 className="mb-0">
            <i className="bi bi-collection me-2"></i>
            Batch #{index + 1}
          </h6>
          <div className="d-flex gap-2">
            {hasDownloads && (
              <Badge bg="success" className="batch-status-badge">
                {downloadedCount} downloaded
              </Badge>
            )}
            <Badge bg="info" className="batch-status-badge">
              {totalCount} total
            </Badge>
          </div>
        </div>
      </Card.Header>
      <Card.Body>
        <ListGroup variant="flush">
          <ListGroup.Item className="px-0 batch-info-item">
            <div className="batch-info-label">Batch ID:</div>
            <code className="batch-id-code">{batch.batch_id}</code>
          </ListGroup.Item>
          
          <ListGroup.Item className="px-0 batch-info-item">
            <div className="batch-info-label">
              <i className="bi bi-cloud-download me-1"></i>
              Download Progress:
            </div>
            <div className="mt-2">
              <div className="d-flex justify-content-between mb-1">
                <small className="text-muted">
                  {downloadedCount} / {totalCount} users
                </small>
                <small className="text-muted">
                  {downloadPercentage.toFixed(1)}%
                </small>
              </div>
              <ProgressBar 
                now={downloadPercentage} 
                variant={getProgressVariant()}
                className="batch-progress-bar"
                striped={downloadPercentage > 0 && downloadPercentage < 100}
                animated={downloadPercentage > 0 && downloadPercentage < 100}
              />
            </div>
          </ListGroup.Item>
          
          <ListGroup.Item className="px-0 d-flex justify-content-between batch-info-item">
            <span className="batch-info-label">
              <i className="bi bi-people me-1"></i>
              Total Users:
            </span>
            <strong>{totalCount}</strong>
          </ListGroup.Item>
          
          <ListGroup.Item className="px-0 batch-info-item">
            <div className="batch-info-label">
              <i className="bi bi-clock-history me-1"></i>
              Last Edited:
            </div>
            <small className="text-muted">
              {formatLastEdited(batch.last_edited)}
            </small>
          </ListGroup.Item>
        </ListGroup>
        
        <div className="mt-3 d-grid gap-2">
          <Button 
            variant="primary" 
            size="sm"
            onClick={handleViewBatchDetails}
            className="batch-view-btn"
          >
            <i className="bi bi-eye me-2"></i>
            View Details
          </Button>
          {downloadPercentage === 100 && (
            <Button 
              variant="success" 
              size="sm"
              className="batch-download-btn"
              onClick={() => console.log('Download batch', batch.batch_id)}
            >
              <i className="bi bi-download me-2"></i>
              Download Complete Data
            </Button>
          )}
        </div>
      </Card.Body>
    </Card>
  );
};

export default BatchCard;