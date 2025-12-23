import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Alert, Spinner } from 'react-bootstrap';
import { datasetAPI } from '../../../services/api';
import BatchCard from '../shared/BatchCard';

const BatchesTab = () => {
  const [batches, setBatches] = useState([]);
  const [batchesLoading, setBatchesLoading] = useState(true);
  const [metadataDetails, setMetadataDetails] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setBatchesLoading(true);
      
      // First fetch metadata details to get batch IDs
      const metadataResponse = await datasetAPI.getMetadataDetails();
      setMetadataDetails(metadataResponse);
      
      if (metadataResponse?.batch_ids && metadataResponse.batch_ids.length > 0) {
        // Fetch batch info for each batch ID
        const batchPromises = metadataResponse.batch_ids.map(async (batchId) => {
          try {
            const batchInfo = await datasetAPI.getBatchInfo(batchId);
            return batchInfo;
          } catch (err) {
            console.error(`Error fetching batch ${batchId}:`, err);
            return null;
          }
        });
        
        const batchResults = await Promise.all(batchPromises);
        const validBatches = batchResults.filter(batch => batch !== null);
        
        setBatches(validBatches);
      }
    } catch (err) {
      console.error('Error fetching batches:', err);
      setError('Failed to load batch information');
    } finally {
      setBatchesLoading(false);
    }
  };

  if (batchesLoading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" />
        <p className="mt-2">Loading batch information...</p>
      </div>
    );
  }

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }

  if (!metadataDetails) {
    return (
      <Alert variant="info">
        <i className="bi bi-info-circle me-2"></i>
        Failed to load dataset information.
      </Alert>
    );
  }

  return (
    <>
      {/* Batch Summary Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Total Batches</h5>
              <h2 className="mb-0">{batches.length}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Total Users</h5>
              <h2 className="mb-0 text-primary">
                {batches.reduce((sum, batch) => sum + (batch.number_of_users || 0), 0)}
              </h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Downloaded Users</h5>
              <h2 className="mb-0 text-success">
                {metadataDetails?.statistics?.downloaded_users || 0}
              </h2>
              {metadataDetails?.statistics?.download_percentage && (
                <small className="text-muted">
                  {metadataDetails.statistics.download_percentage.toFixed(1)}%
                </small>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Batches with Downloads</h5>
              <h2 className="mb-0 text-info">
                {metadataDetails?.statistics?.batch_statistics?.batches_with_downloads || 0}
              </h2>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Batch List */}
      <Row>
        {batches.map((batch, index) => (
          <Col md={6} lg={4} key={batch.batch_id} className="mb-4">
            <BatchCard 
              batch={batch} 
              index={index} 
              metadata={metadataDetails}
            />
          </Col>
        ))}
      </Row>
      
      {batches.length === 0 && (
        <Card>
          <Card.Body className="text-center py-5">
            <i className="bi bi-inbox text-muted" style={{ fontSize: '3rem' }}></i>
            <p className="text-muted mb-0 mt-3">No batches found in the dataset</p>
          </Card.Body>
        </Card>
      )}
    </>
  );
};

export default BatchesTab;