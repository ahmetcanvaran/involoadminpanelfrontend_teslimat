import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Alert, Badge, Spinner } from 'react-bootstrap';
import BatchSelector from './ChunkedTokensTab/BatchSelector';
import ProcessingStatus from './ChunkedTokensTab/ProcessingStatus';
import ChunkInspector from './ChunkedTokensTab/ChunkInspector';
import ExportInterface from './ChunkedTokensTab/ExportInterface';
import { chunkingAPI, datasetAPI } from '../../../services/api';

const ChunkedTokensTab = ({ metadataDetails }) => {
  // Main state
  const [selectedBatches, setSelectedBatches] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processResult, setProcessResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeSection, setActiveSection] = useState('process'); // process, inspect, export
  const [existingChunks, setExistingChunks] = useState(null);
  const [loadingExistingChunks, setLoadingExistingChunks] = useState(false);
  const [chunkSummaries, setChunkSummaries] = useState(null);
  const [loadingChunkSummaries, setLoadingChunkSummaries] = useState(false);

  // Batch state
  const [availableBatches, setAvailableBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(true);

  useEffect(() => {
    if (metadataDetails?.batch_ids && metadataDetails.batch_ids.length > 0) {
      fetchBatchDetails(metadataDetails.batch_ids);
      // Don't load chunks automatically anymore
    } else {
      setLoadingBatches(false);
      setAvailableBatches([]);
    }
  }, [metadataDetails]);

  // Load chunk summaries when inspect tab is opened
  useEffect(() => {
    if (activeSection === 'inspect' && !chunkSummaries && !loadingChunkSummaries) {
      loadChunkSummaries();
    }
  }, [activeSection]);

  const loadChunkSummaries = async () => {
    setLoadingChunkSummaries(true);
    try {
      console.log('Loading chunk summaries...');
      const response = await chunkingAPI.loadChunkSummaries();
      console.log('Chunk summaries response:', response);
      
      if (response?.data?.summaries) {
        // Process the summaries to extract and aggregate data
        const summariesData = response.data.summaries;
        const processedSummaries = processChunkSummaries(summariesData);
        setChunkSummaries(processedSummaries);
        console.log('Processed chunk summaries:', processedSummaries);
      }
    } catch (err) {
      console.error('Error loading chunk summaries:', err);
      setError('Failed to load chunk summaries');
    } finally {
      setLoadingChunkSummaries(false);
    }
  };

  // Process chunk summaries to aggregate data from multiple runs
  const processChunkSummaries = (summariesData) => {
    if (!summariesData || Object.keys(summariesData).length === 0) {
      return null;
    }

    // Get all summary keys (timestamps) and sort them to find the latest
    const summaryKeys = Object.keys(summariesData).sort().reverse();
    const latestSummary = summariesData[summaryKeys[0]];

    // Aggregate data across all summaries
    let totalUsers = 0;
    let totalChunks = 0;
    let totalProcessingTime = 0;
    let allBatchResults = {};
    let allErrors = [];
    
    // Collect category distribution across all runs
    const categoryDistribution = {};

    summaryKeys.forEach(key => {
      const summary = summariesData[key];
      totalUsers += summary.processed_users || 0;
      totalChunks += summary.total_chunks || 0;
      totalProcessingTime += summary.total_processing_time || 0;
      
      // Merge batch results
      if (summary.batch_results) {
        Object.assign(allBatchResults, summary.batch_results);
      }
      
      // Collect errors
      if (summary.errors) {
        allErrors = allErrors.concat(summary.errors);
      }
      
      // Process batch results for category distribution
      if (summary.batch_results) {
        Object.entries(summary.batch_results).forEach(([batchId, result]) => {
          // You might need to fetch batch details to get category info
          // For now, we'll use batch_id as a placeholder
          const category = 'batch_' + batchId.substring(0, 8);
          if (!categoryDistribution[category]) {
            categoryDistribution[category] = {
              user_count: 0,
              total_chunks: 0,
              batches: []
            };
          }
          categoryDistribution[category].user_count += result.users_processed || 0;
          categoryDistribution[category].total_chunks += result.total_chunks || 0;
          categoryDistribution[category].batches.push(batchId);
        });
      }
    });

    // Calculate statistics
    const avgChunksPerUser = totalUsers > 0 ? totalChunks / totalUsers : 0;
    const avgTokensPerChunk = latestSummary.chunk_size || 512; // Use chunk size from latest run

    return {
      // Summary metadata
      total_runs: summaryKeys.length,
      latest_run: summaryKeys[0],
      all_runs: summaryKeys,
      
      // Aggregated statistics
      total_users: totalUsers,
      total_chunks: totalChunks,
      total_processing_time: totalProcessingTime,
      failed_users: allErrors.length,
      
      // Chunk configuration from latest run
      model_name: latestSummary.model_name,
      chunk_size: latestSummary.chunk_size,
      overlap_size: latestSummary.overlap_size,
      remove_emojis: latestSummary.remove_emojis,
      
      // Calculated statistics
      chunk_statistics: {
        avg_chunks_per_user: avgChunksPerUser,
        avg_tokens_per_chunk: avgTokensPerChunk,
        total_batches_processed: Object.keys(allBatchResults).length
      },
      
      // Category distribution (simplified)
      category_distribution: categoryDistribution,
      
      // Batch results
      batch_results: allBatchResults,
      
      // All errors
      errors: allErrors,
      
      // Raw summaries for detailed view
      raw_summaries: summariesData
    };
  };

  const loadExistingChunksForBatches = async (batchIds) => {
    if (!batchIds || batchIds.length === 0) {
      console.log('No batch IDs provided for loading chunks');
      return;
    }
    
    console.log('Loading existing chunks for batches:', batchIds);
    setLoadingExistingChunks(true);
    
    try {
      const allChunksData = [];
      
      // Load chunks for up to 5 batches at a time
      const batchesToLoad = batchIds.slice(0, 5);
      console.log(`Loading chunks for ${batchesToLoad.length} batches`);
      
      // Create promises for loading batch chunks
      const batchPromises = batchesToLoad.map(async (batchId) => {
        try {
          console.log(`Loading chunks for batch: ${batchId}`);
          const response = await chunkingAPI.loadBatchChunks(batchId);
          console.log(`Response for batch ${batchId}:`, response);
          
          if (response?.data?.chunked_tokens?.users) {
            const users = response.data.chunked_tokens.users;
            const userCount = Object.keys(users).length;
            console.log(`Found ${userCount} users with chunks in batch ${batchId}`);
            
            // Convert the users object to array format for display
            const userChunks = Object.entries(users).map(([igUrl, userData]) => {
              // Extract username from Instagram URL
              const username = igUrl.includes('instagram.com/') 
                ? '@' + igUrl.split('instagram.com/')[1].replace('/', '')
                : igUrl;
              
              return {
                username: username,
                data: {
                  ig_url: igUrl,
                  num_chunks: userData.num_chunks,
                  chunks: userData.chunks,
                  metadata: userData.metadata
                }
              };
            });
            
            return userChunks;
          }
          return [];
        } catch (err) {
          console.error(`Error loading batch ${batchId}:`, err);
          // Continue with other batches even if one fails
          return [];
        }
      });
      
      // Wait for all batch loads to complete
      const batchResults = await Promise.all(batchPromises);
      
      // Flatten the results and take first 10 users total
      for (const userChunks of batchResults) {
        if (userChunks.length > 0) {
          // Take up to 10 users from each batch, stop when we have 10 total
          const usersToAdd = userChunks.slice(0, Math.max(0, 10 - allChunksData.length));
          allChunksData.push(...usersToAdd);
          
          if (allChunksData.length >= 10) {
            break;
          }
        }
      }
      
      console.log(`Total users with chunks found: ${allChunksData.length}`);
      
      if (allChunksData.length > 0) {
        setExistingChunks(allChunksData.slice(0, 10)); // Limit to 10 users for UI performance
        console.log('Set existing chunks for display');
      } else {
        console.log('No chunks found in any of the batches');
      }
      
    } catch (err) {
      console.error('Error in loadExistingChunksForBatches:', err);
    } finally {
      setLoadingExistingChunks(false);
    }
  };

  const fetchBatchDetails = async (batchIds) => {
    try {
      setLoadingBatches(true);
      
      // Fetch batch info for each batch ID
      const batchPromises = batchIds.map(async (batchId) => {
        try {
          const batchInfo = await datasetAPI.getBatchInfo(batchId);
          return {
            batch_id: batchId,
            category: batchInfo?.category || 'Unknown',
            user_count: batchInfo?.user_count || batchInfo?.users?.length || 0,
            created_at: batchInfo?.created_at,
            ...batchInfo
          };
        } catch (err) {
          console.error(`Error fetching batch ${batchId}:`, err);
          // Return basic info even if detailed fetch fails
          return {
            batch_id: batchId,
            category: 'Unknown',
            user_count: 0
          };
        }
      });
      
      const batchResults = await Promise.all(batchPromises);
      setAvailableBatches(batchResults);
    } catch (err) {
      console.error('Error fetching batch details:', err);
      setError('Failed to load batch information');
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleStartChunking = async () => {
    if (selectedBatches.length === 0) {
      setError('Please select at least one batch to process');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setProcessResult(null);

    try {
      const response = await chunkingAPI.createChunkedTokensAllUsers({
        batch_ids: selectedBatches.length > 0 ? selectedBatches : null,
        // Using backend defaults for all other parameters
      });

      setProcessResult(response.data);
      setIsProcessing(false);
      
      // Reload chunk summaries after processing
      await loadChunkSummaries();
    } catch (err) {
      console.error('Error creating chunked tokens:', err);
      setError(err.response?.data?.message || 'Failed to create chunked tokens');
      setIsProcessing(false);
    }
  };

  const handleClearResults = () => {
    setProcessResult(null);
    setError(null);
  };

  return (
    <Container fluid>
      {/* Header Section */}
      <Row className="mb-4">
        <Col>
          <Card>
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-2">Chunked Tokens Processing</h4>
                  <p className="text-muted mb-0">
                    Create tokenized chunks for ML model training using default settings
                  </p>
                </div>
                <div>
                  <Badge bg="info" className="me-2">XLM-RoBERTa</Badge>
                  <Badge bg="secondary">512 Tokens</Badge>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Navigation Tabs */}
      <Row className="mb-3">
        <Col>
          <div className="btn-group" role="group">
            <Button 
              variant={activeSection === 'process' ? 'primary' : 'outline-primary'}
              onClick={() => setActiveSection('process')}
            >
              Process
            </Button>
            <Button 
              variant={activeSection === 'inspect' ? 'primary' : 'outline-primary'}
              onClick={() => setActiveSection('inspect')}
              disabled={false}
            >
              Inspect {loadingExistingChunks && <Spinner animation="border" size="sm" className="ms-2" />}
            </Button>
            <Button 
              variant={activeSection === 'export' ? 'primary' : 'outline-primary'}
              onClick={() => setActiveSection('export')}
              disabled={!processResult && !chunkSummaries}
            >
              Export
            </Button>
          </div>
        </Col>
      </Row>

      {/* Error Alert */}
      {error && (
        <Row className="mb-3">
          <Col>
            <Alert variant="danger" dismissible onClose={() => setError(null)}>
              {error}
            </Alert>
          </Col>
        </Row>
      )}

      {/* Main Content Area */}
      {activeSection === 'process' && (
        <>
          <Row className="mb-4">
            <Col md={6}>
              <BatchSelector
                availableBatches={availableBatches}
                selectedBatches={selectedBatches}
                setSelectedBatches={setSelectedBatches}
                loadingBatches={loadingBatches}
                disabled={isProcessing}
              />
            </Col>
            <Col md={6}>
              <Card>
                <Card.Header>
                  <h5>Processing Configuration</h5>
                </Card.Header>
                <Card.Body>
                  <div className="mb-3">
                    <strong>Model:</strong> XLM-RoBERTa Base
                  </div>
                  <div className="mb-3">
                    <strong>Chunk Size:</strong> 512 tokens
                  </div>
                  <div className="mb-3">
                    <strong>Overlap:</strong> 50 tokens
                  </div>
                  <div className="mb-3">
                    <strong>Storage:</strong> Configured on backend
                  </div>
                  <div className="mb-3">
                    <strong>Selected Batches:</strong> {selectedBatches.length}
                  </div>
                  
                  <div className="d-grid gap-2">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleStartChunking}
                      disabled={isProcessing || selectedBatches.length === 0}
                    >
                      {isProcessing ? 'Processing...' : 'Start Chunking Process'}
                    </Button>
                    {processResult && (
                      <Button
                        variant="outline-secondary"
                        onClick={handleClearResults}
                      >
                        Clear Results
                      </Button>
                    )}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Processing Status */}
          {(isProcessing || processResult) && (
            <Row>
              <Col>
                <ProcessingStatus 
                  isProcessing={isProcessing}
                  processResult={processResult}
                />
              </Col>
            </Row>
          )}
        </>
      )}

      {activeSection === 'inspect' && (
        <ChunkInspector 
          processResult={processResult}
          selectedBatches={selectedBatches}
          existingChunks={existingChunks}
          availableBatches={availableBatches}
          loadExistingChunksForBatches={loadExistingChunksForBatches}
          loadingExistingChunks={loadingExistingChunks}
          metadataDetails={metadataDetails}
          chunkSummaries={chunkSummaries}
          loadingChunkSummaries={loadingChunkSummaries}
          onReloadSummaries={loadChunkSummaries}
        />
      )}

      {activeSection === 'export' && (processResult || chunkSummaries) && (
        <ExportInterface 
          processResult={processResult}
          selectedBatches={selectedBatches}
        />
      )}
    </Container>
  );
};

export default ChunkedTokensTab;