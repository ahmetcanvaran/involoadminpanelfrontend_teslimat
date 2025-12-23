import React, { useState } from 'react';
import { Card, Row, Col, Form, Button, Alert, Spinner, ListGroup, Badge, Table } from 'react-bootstrap';
import { chunkingAPI } from '../../../../services/api';

const ChunkInspector = ({ processResult, selectedBatches, existingChunks, availableBatches, loadExistingChunksForBatches, loadingExistingChunks, metadataDetails, chunkSummaries, loadingChunkSummaries, onReloadSummaries }) => {
  const [selectedUser, setSelectedUser] = useState('');
  const [userChunks, setUserChunks] = useState(null);
  const [decodedChunks, setDecodedChunks] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedChunkIndex, setSelectedChunkIndex] = useState(0);
  const [showExistingChunks, setShowExistingChunks] = useState(true);
  const [chunksLoaded, setChunksLoaded] = useState(false);
  const [selectedBatchIds, setSelectedBatchIds] = useState([]);
  const [selectedSummaryRun, setSelectedSummaryRun] = useState(null);

  // Load first existing chunk when chunks are loaded
  React.useEffect(() => {
    if (existingChunks && existingChunks.length > 0 && !userChunks) {
      // Set the first user with existing chunks
      const firstUser = existingChunks[0];
      setSelectedUser(firstUser.username);
      setUserChunks(firstUser.data);
      setSelectedChunkIndex(0);
      setChunksLoaded(true);
    }
  }, [existingChunks]);

  // Set default selected summary run when summaries are loaded
  React.useEffect(() => {
    if (chunkSummaries && chunkSummaries.latest_run && !selectedSummaryRun) {
      setSelectedSummaryRun(chunkSummaries.latest_run);
    }
  }, [chunkSummaries]);

  const handleLoadBatchChunks = async () => {
    if (selectedBatchIds.length > 0) {
      await loadExistingChunksForBatches(selectedBatchIds);
    }
  };

  const handleBatchSelection = (batchId) => {
    setSelectedBatchIds(prev => {
      if (prev.includes(batchId)) {
        return prev.filter(id => id !== batchId);
      } else {
        return [...prev, batchId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedBatchIds.length === metadataDetails.batch_ids.length) {
      setSelectedBatchIds([]);
    } else {
      setSelectedBatchIds([...metadataDetails.batch_ids]);
    }
  };

  const handleLoadUserChunks = async () => {
    if (!selectedUser) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError(null);
    setUserChunks(null);
    setDecodedChunks(null);

    try {
      // Load user chunks
      const response = await chunkingAPI.loadUserChunks({
        ig_url: selectedUser.startsWith('@') ? selectedUser : `@${selectedUser}`
      });

      setUserChunks(response.data);
      setSelectedChunkIndex(0);
    } catch (err) {
      console.error('Error loading user chunks:', err);
      setError(err.response?.data?.message || 'Failed to load user chunks');
    } finally {
      setLoading(false);
    }
  };

  const handleDecodeChunks = async () => {
    if (!userChunks || !userChunks.chunks) {
      setError('No chunks to decode');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await chunkingAPI.decodeChunks({
        chunks: userChunks.chunks
      });

      setDecodedChunks(response.data.decoded_chunks);
    } catch (err) {
      console.error('Error decoding chunks:', err);
      setError(err.response?.data?.message || 'Failed to decode chunks');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentChunk = () => {
    if (!userChunks || !userChunks.chunks) return null;
    return userChunks.chunks[selectedChunkIndex];
  };

  const getCurrentDecodedChunk = () => {
    if (!decodedChunks) return null;
    return decodedChunks[selectedChunkIndex];
  };

  // Get the currently selected summary details
  const getSelectedSummary = () => {
    if (!chunkSummaries || !selectedSummaryRun || !chunkSummaries.raw_summaries) {
      return null;
    }
    return chunkSummaries.raw_summaries[selectedSummaryRun];
  };

  return (
    <div>
      {/* Chunk Summaries Section */}
      {loadingChunkSummaries && (
        <Alert variant="info" className="mb-3">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading chunk summaries...
        </Alert>
      )}
      
      {chunkSummaries && !loadingChunkSummaries && (
        <>
          <Row className="mb-4">
            <Col md={12}>
              <Card>
                <Card.Header>
                  <div className="d-flex justify-content-between align-items-center">
                    <h5>Chunk Processing Summary</h5>
                    <div className="d-flex gap-2 align-items-center">
                      {chunkSummaries.all_runs && chunkSummaries.all_runs.length > 1 && (
                        <Form.Select
                          size="sm"
                          value={selectedSummaryRun || chunkSummaries.latest_run}
                          onChange={(e) => setSelectedSummaryRun(e.target.value)}
                          style={{ width: 'auto' }}
                        >
                          {chunkSummaries.all_runs.map(run => (
                            <option key={run} value={run}>
                              {run === chunkSummaries.latest_run ? `${run} (Latest)` : run}
                            </option>
                          ))}
                        </Form.Select>
                      )}
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={onReloadSummaries}
                        disabled={loadingChunkSummaries}
                      >
                        <i className="bi bi-arrow-clockwise"></i>
                      </Button>
                    </div>
                  </div>
                </Card.Header>
                <Card.Body>
                  {/* Overall Statistics */}
                  <Row>
                    <Col md={2}>
                      <div className="text-center">
                        <h3 className="text-primary">{chunkSummaries.total_users || 0}</h3>
                        <p className="text-muted">Total Users</p>
                      </div>
                    </Col>
                    <Col md={2}>
                      <div className="text-center">
                        <h3 className="text-success">{chunkSummaries.total_chunks || 0}</h3>
                        <p className="text-muted">Total Chunks</p>
                      </div>
                    </Col>
                    <Col md={2}>
                      <div className="text-center">
                        <h3 className="text-info">{chunkSummaries.chunk_statistics?.avg_chunks_per_user?.toFixed(1) || 0}</h3>
                        <p className="text-muted">Avg Chunks/User</p>
                      </div>
                    </Col>
                    <Col md={2}>
                      <div className="text-center">
                        <h3 className="text-warning">{chunkSummaries.chunk_size || 512}</h3>
                        <p className="text-muted">Chunk Size</p>
                      </div>
                    </Col>
                    <Col md={2}>
                      <div className="text-center">
                        <h3 className="text-secondary">{chunkSummaries.chunk_statistics?.total_batches_processed || 0}</h3>
                        <p className="text-muted">Batches</p>
                      </div>
                    </Col>
                    <Col md={2}>
                      <div className="text-center">
                        <h3 className="text-primary">{chunkSummaries.total_runs || 1}</h3>
                        <p className="text-muted">Processing Runs</p>
                      </div>
                    </Col>
                  </Row>

                  {/* Configuration Info */}
                  <Alert variant="light" className="mt-3 mb-3">
                    <Row>
                      <Col md={3}>
                        <small className="text-muted">Model:</small>
                        <div className="fw-bold">{chunkSummaries.model_name || 'xlm-roberta-base'}</div>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted">Overlap Size:</small>
                        <div className="fw-bold">{chunkSummaries.overlap_size || 50} tokens</div>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted">Emoji Removal:</small>
                        <div className="fw-bold">{chunkSummaries.remove_emojis ? 'Enabled' : 'Disabled'}</div>
                      </Col>
                      <Col md={3}>
                        <small className="text-muted">Total Processing Time:</small>
                        <div className="fw-bold">{(chunkSummaries.total_processing_time / 60).toFixed(1)} minutes</div>
                      </Col>
                    </Row>
                  </Alert>

                  {/* Selected Run Details */}
                  {selectedSummaryRun && getSelectedSummary() && (
                    <Card className="mb-3">
                      <Card.Header>
                        <h6 className="mb-0">Processing Run Details: {selectedSummaryRun}</h6>
                      </Card.Header>
                      <Card.Body>
                        <Row>
                          <Col md={6}>
                            <small className="text-muted">Start Time:</small>
                            <div>{new Date(getSelectedSummary().start_time).toLocaleString()}</div>
                          </Col>
                          <Col md={6}>
                            <small className="text-muted">End Time:</small>
                            <div>{new Date(getSelectedSummary().end_time).toLocaleString()}</div>
                          </Col>
                        </Row>
                        <Row className="mt-2">
                          <Col md={3}>
                            <small className="text-muted">Users Processed:</small>
                            <div className="fw-bold">{getSelectedSummary().processed_users}</div>
                          </Col>
                          <Col md={3}>
                            <small className="text-muted">Total Chunks:</small>
                            <div className="fw-bold">{getSelectedSummary().total_chunks}</div>
                          </Col>
                          <Col md={3}>
                            <small className="text-muted">Failed Users:</small>
                            <div className="fw-bold text-danger">{getSelectedSummary().failed_users}</div>
                          </Col>
                          <Col md={3}>
                            <small className="text-muted">Processing Time:</small>
                            <div className="fw-bold">{(getSelectedSummary().total_processing_time / 60).toFixed(1)} min</div>
                          </Col>
                        </Row>
                      </Card.Body>
                    </Card>
                  )}
                  
                  {/* Batch Results Summary */}
                  {chunkSummaries.batch_results && Object.keys(chunkSummaries.batch_results).length > 0 && (
                    <div className="mt-4">
                      <h6>Processed Batches:</h6>
                      <div className="table-responsive" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        <Table responsive size="sm" striped>
                          <thead>
                            <tr>
                              <th>Batch ID</th>
                              <th>Users</th>
                              <th>Chunks</th>
                              <th>Failed</th>
                              <th>Time</th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.entries(chunkSummaries.batch_results).slice(0, 20).map(([batchId, result]) => (
                              <tr key={batchId}>
                                <td>
                                  <code style={{ fontSize: '0.75rem' }}>{batchId.substring(0, 8)}...</code>
                                </td>
                                <td>{result.users_processed}</td>
                                <td>{result.total_chunks}</td>
                                <td className={result.users_failed > 0 ? 'text-danger' : ''}>
                                  {result.users_failed}
                                </td>
                                <td>{(result.processing_time / 60).toFixed(1)}m</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                        {Object.keys(chunkSummaries.batch_results).length > 20 && (
                          <div className="text-center text-muted small mt-2">
                            ... and {Object.keys(chunkSummaries.batch_results).length - 20} more batches
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Errors Summary */}
                  {chunkSummaries.errors && chunkSummaries.errors.length > 0 && (
                    <Alert variant="warning" className="mt-3">
                      <strong>Processing Errors ({chunkSummaries.errors.length}):</strong>
                      <div style={{ maxHeight: '100px', overflowY: 'auto' }} className="mt-2">
                        {chunkSummaries.errors.slice(0, 5).map((error, idx) => (
                          <div key={idx} className="small">
                            • {error.error || JSON.stringify(error)}
                          </div>
                        ))}
                        {chunkSummaries.errors.length > 5 && (
                          <div className="small text-muted">... and {chunkSummaries.errors.length - 5} more errors</div>
                        )}
                      </div>
                    </Alert>
                  )}
                  
                  <Alert variant="success" className="mt-3 mb-0">
                    <strong>Quick Access:</strong> Chunks have been processed and are ready for inspection.
                    You can load chunks from specific batches below or search for individual users.
                  </Alert>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </>
      )}

      {/* Batch Chunks Loading Section */}
      {!chunksLoaded && metadataDetails?.batch_ids && metadataDetails.batch_ids.length > 0 && (
        <Card className="mb-4">
          <Card.Header>
            <h5>Load Existing Chunks from Batches</h5>
          </Card.Header>
          <Card.Body>
            <Alert variant="info">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <strong>{metadataDetails.batch_ids.length} batch(es) available</strong>
                  <div className="text-muted small mt-1">
                    Select the batches you want to load chunks from
                  </div>
                </div>
                <div>
                  <Badge bg="primary" className="p-2">
                    {selectedBatchIds.length} selected
                  </Badge>
                </div>
              </div>
            </Alert>
            
            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong>Available Batches ({metadataDetails.batch_ids.length} total):</strong>
                <Button 
                  size="sm" 
                  variant="outline-secondary"
                  onClick={handleSelectAll}
                >
                  {selectedBatchIds.length === metadataDetails.batch_ids.length ? 'Deselect All' : 'Select All'}
                </Button>
              </div>
              <div className="mt-2" style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #dee2e6', borderRadius: '0.375rem' }}>
                <ListGroup variant="flush">
                  {metadataDetails.batch_ids.map((batchId, idx) => (
                    <ListGroup.Item 
                      key={idx} 
                      className="d-flex justify-content-between align-items-center py-2"
                      style={{ 
                        backgroundColor: selectedBatchIds.includes(batchId) ? '#e7f3ff' : (idx % 2 === 0 ? '#f8f9fa' : 'white'),
                        cursor: 'pointer'
                      }}
                      onClick={() => handleBatchSelection(batchId)}
                    >
                      <div className="d-flex align-items-center">
                        <Form.Check
                          type="checkbox"
                          checked={selectedBatchIds.includes(batchId)}
                          onChange={() => handleBatchSelection(batchId)}
                          onClick={(e) => e.stopPropagation()}
                          className="me-3"
                        />
                        <Badge bg="secondary" className="me-2">
                          {idx + 1}
                        </Badge>
                        <code style={{ fontSize: '0.875rem' }}>{batchId}</code>
                      </div>
                      {availableBatches && availableBatches.find(b => b.batch_id === batchId) && (
                        <div className="text-muted small">
                          <Badge bg="light" text="dark">
                            {availableBatches.find(b => b.batch_id === batchId).category || 'Unknown'}
                          </Badge>
                        </div>
                      )}
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </div>
            </div>
            
            <Button 
              variant="primary" 
              onClick={handleLoadBatchChunks}
              disabled={loadingExistingChunks || selectedBatchIds.length === 0}
              className="w-100"
            >
              {loadingExistingChunks ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Loading Chunks from {selectedBatchIds.length} Batch(es)...
                </>
              ) : (
                selectedBatchIds.length === 0 ? 'Select Batches to Load' : `Load Chunks from ${selectedBatchIds.length} Selected Batch(es)`
              )}
            </Button>
          </Card.Body>
        </Card>
      )}

      {/* Existing Chunks Alert - shown after loading */}
      {chunksLoaded && existingChunks && existingChunks.length > 0 && (
        <Alert variant="success" className="mb-3">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <strong>Chunks loaded successfully!</strong> Found chunks for {existingChunks.length} user(s) in the selected batches.
            </div>
            <Button 
              size="sm" 
              variant="outline-success"
              onClick={() => setShowExistingChunks(!showExistingChunks)}
            >
              {showExistingChunks ? 'Hide' : 'Show'} Users
            </Button>
          </div>
          {showExistingChunks && (
            <div className="mt-2">
              <small>Users with existing chunks:</small>
              <div className="d-flex flex-wrap gap-2 mt-1">
                {existingChunks.map((chunk, idx) => (
                  <Badge 
                    key={idx}
                    bg={selectedUser === chunk.username ? 'primary' : 'secondary'}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSelectedUser(chunk.username);
                      setUserChunks(chunk.data);
                      setSelectedChunkIndex(0);
                      setDecodedChunks(null);
                    }}
                  >
                    {chunk.username} ({chunk.data.num_chunks} chunks)
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </Alert>
      )}

      {/* User Selection */}
      <Card className="mb-4">
        <Card.Header>
          <h5>Load User Chunks</h5>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={8}>
              <Form.Group>
                <Form.Label>Instagram Username</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Enter username (e.g., @username)"
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleLoadUserChunks()}
                />
                <Form.Text className="text-muted">
                  Enter the Instagram username to inspect their chunks
                </Form.Text>
              </Form.Group>
            </Col>
            <Col md={4} className="d-flex align-items-end">
              <Button 
                variant="primary" 
                onClick={handleLoadUserChunks}
                disabled={loading || !selectedUser}
                className="w-100"
              >
                {loading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading...
                  </>
                ) : (
                  'Load Chunks'
                )}
              </Button>
            </Col>
          </Row>

          {error && (
            <Alert variant="danger" className="mt-3" dismissible onClose={() => setError(null)}>
              {error}
            </Alert>
          )}
        </Card.Body>
      </Card>

      {/* Chunks Display */}
      {userChunks && (
        <Row>
          <Col md={4}>
            <Card>
              <Card.Header>
                <div className="d-flex justify-content-between align-items-center">
                  <h6 className="mb-0">Chunks List</h6>
                  <Badge bg="primary">{userChunks.num_chunks} chunks</Badge>
                </div>
              </Card.Header>
              <Card.Body style={{ maxHeight: '500px', overflowY: 'auto' }}>
                <ListGroup>
                  {userChunks.chunks.map((chunk, index) => (
                    <ListGroup.Item
                      key={index}
                      active={selectedChunkIndex === index}
                      action
                      onClick={() => setSelectedChunkIndex(index)}
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <strong>Chunk {index}</strong>
                          <div className="small text-muted">
                            Type: {chunk.chunk_type}
                          </div>
                        </div>
                        <Badge bg={chunk.chunk_type === 'biography' ? 'info' : 'secondary'}>
                          {chunk.input_ids ? chunk.input_ids.length : 0} tokens
                        </Badge>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>

                <div className="d-grid mt-3">
                  <Button 
                    variant="outline-primary"
                    onClick={handleDecodeChunks}
                    disabled={loading}
                  >
                    Decode All Chunks
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col md={8}>
            <Card>
              <Card.Header>
                <h6>Chunk Details</h6>
              </Card.Header>
              <Card.Body>
                {/* User Metadata */}
                {userChunks.metadata && (
                  <Alert variant="light" className="mb-3">
                    <Row>
                      <Col md={4}>
                        <small className="text-muted">Category:</small>
                        <div className="fw-bold">{userChunks.metadata.category || 'N/A'}</div>
                      </Col>
                      <Col md={4}>
                        <small className="text-muted">Subcategory:</small>
                        <div className="fw-bold">{userChunks.metadata.subcategory || 'N/A'}</div>
                      </Col>
                      <Col md={4}>
                        <small className="text-muted">Total Posts:</small>
                        <div className="fw-bold">{userChunks.metadata.total_post_tokens || 0}</div>
                      </Col>
                    </Row>
                  </Alert>
                )}

                {/* Current Chunk Info */}
                {getCurrentChunk() && (
                  <div>
                    <h6 className="mb-3">
                      Chunk {selectedChunkIndex} - {getCurrentChunk().chunk_type}
                    </h6>

                    {/* Token IDs Preview */}
                    <div className="mb-3">
                      <strong>Token IDs (first 50):</strong>
                      <div 
                        style={{
                          backgroundColor: '#f8f9fa',
                          border: '1px solid #dee2e6',
                          borderRadius: '0.375rem',
                          padding: '0.5rem',
                          fontFamily: 'monospace',
                          fontSize: '0.875rem',
                          maxHeight: '100px',
                          overflowY: 'auto'
                        }}
                      >
                        {getCurrentChunk().input_ids?.slice(0, 50).join(', ')}...
                      </div>
                    </div>

                    {/* Decoded Text */}
                    {getCurrentDecodedChunk() && (
                      <div>
                        <strong>Decoded Text:</strong>
                        <div 
                          style={{
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            borderRadius: '0.375rem',
                            padding: '1rem',
                            maxHeight: '300px',
                            overflowY: 'auto',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word'
                          }}
                        >
                          {getCurrentDecodedChunk().clean_decoded_text || getCurrentDecodedChunk().decoded_text}
                        </div>
                        
                        <Row className="mt-3">
                          <Col md={6}>
                            <small className="text-muted">Token Count:</small>
                            <div className="fw-bold">{getCurrentDecodedChunk().token_count}</div>
                          </Col>
                          <Col md={6}>
                            <small className="text-muted">Actual Token Count:</small>
                            <div className="fw-bold">{getCurrentDecodedChunk().actual_token_count}</div>
                          </Col>
                        </Row>
                      </div>
                    )}
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default ChunkInspector;