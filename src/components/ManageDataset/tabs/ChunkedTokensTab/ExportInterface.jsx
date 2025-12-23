import React, { useState } from 'react';
import { Card, Row, Col, Button, Alert, Spinner, Form, Badge, ListGroup } from 'react-bootstrap';
import { chunkingAPI } from '../../../../services/api';

const ExportInterface = ({ processResult, selectedBatches }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState(null);
  const [error, setError] = useState(null);
  const [splitMethod, setSplitMethod] = useState('hash');
  const [saveToS3, setSaveToS3] = useState(true);
  const [saveLocally, setSaveLocally] = useState(false);

  const handleExportToJSONL = async () => {
    setIsExporting(true);
    setError(null);
    setExportResult(null);

    try {
      const response = await chunkingAPI.transformChunksToJSONL({
        batch_ids: selectedBatches.length > 0 ? selectedBatches : null,
        split_method: splitMethod,
        save_to_s3: saveToS3,
        save_locally: saveLocally
      });

      setExportResult(response.data);
    } catch (err) {
      console.error('Error exporting to JSONL:', err);
      setError(err.response?.data?.message || 'Failed to export chunks to JSONL');
    } finally {
      setIsExporting(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  return (
    <div>
      {/* Export Configuration */}
      <Card className="mb-4">
        <Card.Header>
          <h5>Export Configuration</h5>
        </Card.Header>
        <Card.Body>
          <Row className="mb-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Split Method</Form.Label>
                <Form.Select 
                  value={splitMethod} 
                  onChange={(e) => setSplitMethod(e.target.value)}
                  disabled={isExporting}
                >
                  <option value="hash">Hash-based Split (80/10/10)</option>
                  <option value="mapping">Custom Mapping</option>
                </Form.Select>
                <Form.Text className="text-muted">
                  Method for splitting data into train/validation/test sets
                </Form.Text>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Storage Options</Form.Label>
                <Form.Check
                  type="checkbox"
                  label="Save to S3"
                  checked={saveToS3}
                  onChange={(e) => setSaveToS3(e.target.checked)}
                  disabled={isExporting}
                />
                <Form.Check
                  type="checkbox"
                  label="Save Locally"
                  checked={saveLocally}
                  onChange={(e) => setSaveLocally(e.target.checked)}
                  disabled={isExporting}
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Summary from Processing */}
          {processResult && (
            <Alert variant="info">
              <h6>Ready to Export</h6>
              <Row>
                <Col md={4}>
                  <small className="text-muted">Total Chunks:</small>
                  <div className="fw-bold">{processResult.total_chunks || 0}</div>
                </Col>
                <Col md={4}>
                  <small className="text-muted">Processed Users:</small>
                  <div className="fw-bold">{processResult.processed_users || 0}</div>
                </Col>
                <Col md={4}>
                  <small className="text-muted">Selected Batches:</small>
                  <div className="fw-bold">{selectedBatches.length || 'All'}</div>
                </Col>
              </Row>
            </Alert>
          )}

          <div className="d-grid">
            <Button
              variant="primary"
              size="lg"
              onClick={handleExportToJSONL}
              disabled={isExporting || (!saveToS3 && !saveLocally)}
            >
              {isExporting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Exporting to JSONL...
                </>
              ) : (
                'Export to JSONL Format'
              )}
            </Button>
          </div>

          {error && (
            <Alert variant="danger" className="mt-3" dismissible onClose={() => setError(null)}>
              {error}
            </Alert>
          )}
        </Card.Body>
      </Card>

      {/* Export Results */}
      {exportResult && (
        <Card>
          <Card.Header>
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Export Results</h5>
              <Badge bg="success">Completed</Badge>
            </div>
          </Card.Header>
          <Card.Body>
            {/* Export Summary */}
            <Alert variant="success">
              <h6>Export Successful!</h6>
              <div>
                <strong>Transformation ID:</strong> {exportResult.transformation_id}
              </div>
              <div>
                <strong>Created At:</strong> {new Date(exportResult.created_at).toLocaleString()}
              </div>
            </Alert>

            {/* Output Files */}
            <h6 className="mb-3">Generated Files</h6>
            <ListGroup className="mb-4">
              {exportResult.output_files && Object.entries(exportResult.output_files).map(([split, fileInfo]) => (
                <ListGroup.Item key={split}>
                  <Row>
                    <Col md={8}>
                      <div className="d-flex align-items-center">
                        <Badge bg={split === 'train' ? 'primary' : split === 'val' ? 'warning' : 'info'} className="me-2">
                          {split.toUpperCase()}
                        </Badge>
                        <div>
                          <div className="fw-bold">{fileInfo.filename}</div>
                          <small className="text-muted">
                            {fileInfo.num_chunks} chunks • {fileInfo.num_users} users • {formatFileSize(fileInfo.size_bytes)}
                          </small>
                        </div>
                      </div>
                    </Col>
                    <Col md={4} className="text-end">
                      {exportResult.s3_directory && (
                        <Button variant="outline-primary" size="sm">
                          <i className="bi bi-download me-1"></i>
                          Download
                        </Button>
                      )}
                    </Col>
                  </Row>
                </ListGroup.Item>
              ))}
            </ListGroup>

            {/* Statistics */}
            {exportResult.statistics && (
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="mb-3">Dataset Statistics</h6>
                  <Row>
                    <Col md={3}>
                      <small className="text-muted">Total Chunks:</small>
                      <div className="fw-bold">{exportResult.statistics.total_chunks}</div>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted">Total Users:</small>
                      <div className="fw-bold">{exportResult.statistics.total_users}</div>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted">Avg Chunks/User:</small>
                      <div className="fw-bold">
                        {exportResult.statistics.chunks_per_user?.mean?.toFixed(2) || 'N/A'}
                      </div>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted">Chunk Range:</small>
                      <div className="fw-bold">
                        {exportResult.statistics.chunks_per_user?.min || 0} - {exportResult.statistics.chunks_per_user?.max || 0}
                      </div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            )}

            {/* S3 Path */}
            {exportResult.s3_directory && (
              <Alert variant="info">
                <i className="bi bi-cloud-check me-2"></i>
                <strong>S3 Location:</strong> 
                <code className="ms-2">{exportResult.s3_directory}</code>
              </Alert>
            )}
          </Card.Body>
        </Card>
      )}
    </div>
  );
};

export default ExportInterface;