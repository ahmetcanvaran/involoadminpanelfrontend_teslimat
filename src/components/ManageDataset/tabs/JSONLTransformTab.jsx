import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Alert, Nav, Spinner } from 'react-bootstrap';
import SourceSelection from './JSONLTransformTab/SourceSelection';
import DatasetList from './JSONLTransformTab/DatasetList';
import DatasetValidation from './JSONLTransformTab/DatasetValidation';
import ProcessingStatus from './JSONLTransformTab/ProcessingStatus';
import { jsonlTransformAPI, datasetAPI } from '../../../services/api';

const JSONLTransformTab = ({ metadataDetails }) => {
  // Main state
  const [activeSection, setActiveSection] = useState('transform');
  const [selectedBatches, setSelectedBatches] = useState([]);
  const [availableBatches, setAvailableBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  
  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState('');
  const [processResult, setProcessResult] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  
  // Dataset state
  const [datasets, setDatasets] = useState({ local: [], s3: [] });
  const [loadingDatasets, setLoadingDatasets] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  
  // Chunk summaries state
  const [chunkSummaries, setChunkSummaries] = useState(null);
  const [loadingChunkSummaries, setLoadingChunkSummaries] = useState(false);

  // Load batch details on mount
  useEffect(() => {
    if (metadataDetails?.batch_ids && metadataDetails.batch_ids.length > 0) {
      fetchBatchDetails(metadataDetails.batch_ids);
    } else {
      setLoadingBatches(false);
      setAvailableBatches([]);
    }
  }, [metadataDetails]);

  // Load datasets when datasets section is active
  useEffect(() => {
    if (activeSection === 'datasets') {
      loadDatasets();
    }
  }, [activeSection]);

  const fetchBatchDetails = async (batchIds) => {
    try {
      setLoadingBatches(true);
      const batchPromises = batchIds.map(async (batchId) => {
        try {
          const response = await datasetAPI.getBatchInfo(batchId);
          return {
            id: batchId,
            ...response.data
          };
        } catch (err) {
          console.error(`Error fetching batch ${batchId}:`, err);
          return {
            id: batchId,
            user_count: 0,
            category: 'Unknown'
          };
        }
      });
      
      const batchDetails = await Promise.all(batchPromises);
      setAvailableBatches(batchDetails);
    } catch (err) {
      console.error('Error fetching batch details:', err);
      setError('Failed to load batch information');
    } finally {
      setLoadingBatches(false);
    }
  };

  const loadDatasets = async () => {
    setLoadingDatasets(true);
    setError(null);
    try {
      const response = await jsonlTransformAPI.getDatasetInfo();
      if (response?.data) {
        setDatasets({
          local: response.data.local_datasets || [],
          s3: response.data.s3_datasets || []
        });
      }
    } catch (err) {
      console.error('Error loading datasets:', err);
      setError('Failed to load dataset information');
    } finally {
      setLoadingDatasets(false);
    }
  };

  const loadChunkSummaries = async () => {
    setLoadingChunkSummaries(true);
    try {
      const response = await jsonlTransformAPI.getChunkSummaries();
      if (response?.data?.summaries) {
        setChunkSummaries(response.data.summaries);
      }
    } catch (err) {
      console.error('Error loading chunk summaries:', err);
      setError('Failed to load chunk summaries');
    } finally {
      setLoadingChunkSummaries(false);
    }
  };

  const handleTransform = async () => {
    if (selectedBatches.length === 0) {
      setError('Please select at least one batch to transform');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setSuccessMessage(null);
    setProcessResult(null);

    try {
      // Step 1: Check if chunks exist, if not create them
      setProcessStep('Checking for existing chunks...');
      const chunkSummariesResponse = await jsonlTransformAPI.getChunkSummaries();
      
      const hasChunks = chunkSummariesResponse?.data?.summaries && 
                       Object.keys(chunkSummariesResponse.data.summaries).length > 0;
      if (!hasChunks) {
        // Create chunks first
        setProcessStep('Creating chunked tokens for selected batches...');
        const chunkResult = await jsonlTransformAPI.createChunkedTokens({
          batchIds: selectedBatches,
          modelName: 'xlm-roberta-base',
          chunkSize: 512,
          overlapSize: 50,
          removeEmojis: true,
          saveToS3: true,
          saveLocally: false
        });
        
        if (!chunkResult?.success) {
          throw new Error('Failed to create chunked tokens');
        }
        
        console.log('Chunks created:', chunkResult);
      }

      // Step 2: Transform chunks to JSONL
      setProcessStep('Transforming chunks to JSONL format...');
      const transformResult = await jsonlTransformAPI.transformChunksToJsonl({
        batchIds: selectedBatches,
        modelName: 'xlm-roberta-base',
        saveToS3: true,
        saveLocally: false,
        splitMethod: 'hash'
      });

      if (!transformResult?.success) {
        throw new Error(transformResult?.message || 'Failed to transform chunks to JSONL');
      }

      setProcessResult(transformResult.data);
      
      // Step 3: Validate the created dataset
      if (transformResult.data?.timestamp) {
        setProcessStep('Validating created dataset...');
        const validationResult = await jsonlTransformAPI.validateDataset(
          transformResult.data.output_dir || '/data/jsonl/',
          transformResult.data.timestamp
        );
        
        if (validationResult?.success) {
          setValidationResult(validationResult.data);
        }
      }

      setSuccessMessage(`Successfully created JSONL dataset with ${transformResult.data?.statistics?.total_chunks || 0} chunks from ${transformResult.data?.statistics?.total_users || 0} users`);
      
      // Reload datasets
      if (activeSection === 'datasets') {
        await loadDatasets();
      }
      
    } catch (err) {
      console.error('Error during transformation:', err);
      setError(err.response?.data?.message || err.message || 'Failed to transform data to JSONL');
    } finally {
      setIsProcessing(false);
      setProcessStep('');
    }
  };

  const handleDeleteDataset = async (timestamp, location) => {
    if (!window.confirm(`Are you sure you want to delete dataset ${timestamp}?`)) {
      return;
    }

    try {
      const response = await jsonlTransformAPI.deleteDataset(
        timestamp,
        location === 's3',
        location === 'local'
      );
      
      if (response?.success) {
        setSuccessMessage(`Dataset ${timestamp} deleted successfully`);
        await loadDatasets();
      }
    } catch (err) {
      console.error('Error deleting dataset:', err);
      setError('Failed to delete dataset');
    }
  };

  const handleValidateDataset = async (dataset) => {
    setSelectedDataset(dataset);
    setValidationResult(null);
    setError(null);
    
    try {
      const response = await jsonlTransformAPI.validateDataset(
        dataset.path || '/data/jsonl/',
        dataset.timestamp
      );
      
      if (response?.success) {
        setValidationResult(response.data);
        setActiveSection('validation');
      }
    } catch (err) {
      console.error('Error validating dataset:', err);
      setError('Failed to validate dataset');
    }
  };

  return (
    <Container fluid>
      {/* Navigation */}
      <Nav variant="tabs" activeKey={activeSection} className="mb-4">
        <Nav.Item>
          <Nav.Link 
            eventKey="transform" 
            onClick={() => setActiveSection('transform')}
          >
            Transform
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            eventKey="datasets" 
            onClick={() => setActiveSection('datasets')}
          >
            Datasets
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            eventKey="validation" 
            onClick={() => setActiveSection('validation')}
            disabled={!validationResult}
          >
            Validation
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {/* Error and Success Messages */}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {successMessage && (
        <Alert variant="success" dismissible onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {/* Transform Section */}
      {activeSection === 'transform' && (
        <Row>
          <Col lg={8}>
            <Card>
              <Card.Header>
                <h5>Transform Chunks to JSONL</h5>
              </Card.Header>
              <Card.Body>
                {loadingBatches ? (
                  <div className="text-center">
                    <Spinner animation="border" />
                    <p>Loading batch information...</p>
                  </div>
                ) : (
                  <>
                    <SourceSelection
                      availableBatches={availableBatches}
                      selectedBatches={selectedBatches}
                      setSelectedBatches={setSelectedBatches}
                      onLoadChunkSummaries={loadChunkSummaries}
                      chunkSummaries={chunkSummaries}
                      loadingChunkSummaries={loadingChunkSummaries}
                    />
                    
                    <div className="mt-4">
                      <h6>Default Settings</h6>
                      <ul className="text-muted">
                        <li>Model: xlm-roberta-base</li>
                        <li>Chunk Size: 512 tokens</li>
                        <li>Overlap: 50 tokens</li>
                        <li>Split Method: Hash-based (80/10/10)</li>
                        <li>Storage: S3</li>
                        <li>Emoji Removal: Enabled</li>
                      </ul>
                    </div>

                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleTransform}
                      disabled={isProcessing || selectedBatches.length === 0}
                      className="mt-3"
                    >
                      {isProcessing ? 'Processing...' : 'Transform to JSONL'}
                    </Button>
                  </>
                )}
              </Card.Body>
            </Card>
          </Col>
          
          <Col lg={4}>
            <ProcessingStatus
              isProcessing={isProcessing}
              processStep={processStep}
              processResult={processResult}
            />
          </Col>
        </Row>
      )}

      {/* Datasets Section */}
      {activeSection === 'datasets' && (
        <DatasetList
          datasets={datasets}
          loadingDatasets={loadingDatasets}
          onRefresh={loadDatasets}
          onDelete={handleDeleteDataset}
          onValidate={handleValidateDataset}
        />
      )}

      {/* Validation Section */}
      {activeSection === 'validation' && validationResult && (
        <DatasetValidation
          validationResult={validationResult}
          selectedDataset={selectedDataset}
        />
      )}
    </Container>
  );
};

export default JSONLTransformTab;