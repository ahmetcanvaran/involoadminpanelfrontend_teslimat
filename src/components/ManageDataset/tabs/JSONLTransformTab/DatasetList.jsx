import React from 'react';
import { Card, Table, Button, Badge, Spinner, Row, Col } from 'react-bootstrap';
import { FaDatabase, FaCloud, FaTrash, FaCheckCircle, FaDownload, FaEye } from 'react-icons/fa';

const DatasetList = ({ 
  datasets, 
  loadingDatasets, 
  onRefresh, 
  onDelete, 
  onValidate 
}) => {
  const formatBytes = (bytes) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    // Parse timestamp format: 20250907_143022
    const year = timestamp.substring(0, 4);
    const month = timestamp.substring(4, 6);
    const day = timestamp.substring(6, 8);
    const hour = timestamp.substring(9, 11);
    const minute = timestamp.substring(11, 13);
    const second = timestamp.substring(13, 15);
    
    const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}`);
    return date.toLocaleString();
  };

  const renderDatasetRow = (dataset, location) => {
    const hasAllSplits = dataset.splits?.includes('train') && 
                         dataset.splits?.includes('val') && 
                         dataset.splits?.includes('test');
    
    return (
      <tr key={`${location}-${dataset.timestamp}`}>
        <td>
          <Badge bg={location === 's3' ? 'primary' : 'secondary'}>
            {location === 's3' ? <FaCloud /> : <FaDatabase />} {location.toUpperCase()}
          </Badge>
        </td>
        <td>
          <strong>{dataset.timestamp}</strong>
          <br />
          <small className="text-muted">{formatTimestamp(dataset.timestamp)}</small>
        </td>
        <td>
          {dataset.splits ? (
            <div>
              {dataset.splits.map(split => (
                <Badge key={split} bg="info" className="me-1">{split}</Badge>
              ))}
            </div>
          ) : (
            <span className="text-muted">N/A</span>
          )}
        </td>
        <td>{formatBytes(dataset.total_size_bytes)}</td>
        <td>
          {hasAllSplits && (
            <Badge bg="success">
              <FaCheckCircle /> Complete
            </Badge>
          )}
        </td>
        <td>
          <div className="d-flex gap-2">
            <Button
              size="sm"
              variant="outline-info"
              onClick={() => onValidate(dataset)}
              title="Validate Dataset"
            >
              <FaEye />
            </Button>
            <Button
              size="sm"
              variant="outline-danger"
              onClick={() => onDelete(dataset.timestamp, location)}
              title="Delete Dataset"
            >
              <FaTrash />
            </Button>
          </div>
        </td>
      </tr>
    );
  };

  const allDatasets = [
    ...datasets.s3.map(d => ({ ...d, location: 's3' })),
    ...datasets.local.map(d => ({ ...d, location: 'local' }))
  ];

  return (
    <div>
      <Row className="mb-3">
        <Col>
          <h4>Available JSONL Datasets</h4>
        </Col>
        <Col xs="auto">
          <Button 
            variant="outline-primary" 
            onClick={onRefresh}
            disabled={loadingDatasets}
          >
            {loadingDatasets ? (
              <>
                <Spinner size="sm" animation="border" className="me-2" />
                Refreshing...
              </>
            ) : (
              'Refresh'
            )}
          </Button>
        </Col>
      </Row>

      {loadingDatasets ? (
        <Card>
          <Card.Body className="text-center py-5">
            <Spinner animation="border" />
            <p className="mt-3">Loading datasets...</p>
          </Card.Body>
        </Card>
      ) : allDatasets.length === 0 ? (
        <Card>
          <Card.Body className="text-center py-5">
            <p className="text-muted">No JSONL datasets found</p>
            <p className="text-muted small">Transform some chunks to create your first dataset</p>
          </Card.Body>
        </Card>
      ) : (
        <Card>
          <Card.Body>
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Timestamp</th>
                  <th>Splits</th>
                  <th>Size</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {datasets.s3.map(dataset => renderDatasetRow(dataset, 's3'))}
                {datasets.local.map(dataset => renderDatasetRow(dataset, 'local'))}
              </tbody>
            </Table>

            <div className="mt-3">
              <Row>
                <Col md={6}>
                  <Card bg="light">
                    <Card.Body>
                      <h6><FaCloud /> S3 Datasets</h6>
                      <p className="mb-0">
                        <strong>{datasets.s3.length}</strong> dataset{datasets.s3.length !== 1 ? 's' : ''}
                      </p>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={6}>
                  <Card bg="light">
                    <Card.Body>
                      <h6><FaDatabase /> Local Datasets</h6>
                      <p className="mb-0">
                        <strong>{datasets.local.length}</strong> dataset{datasets.local.length !== 1 ? 's' : ''}
                      </p>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
            </div>
          </Card.Body>
        </Card>
      )}
    </div>
  );
};

export default DatasetList;