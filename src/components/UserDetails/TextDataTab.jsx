import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Nav, 
  Spinner, 
  Alert, 
  Badge, 
  ProgressBar,
  Button,
  Row,
  Col,
  Table
} from 'react-bootstrap';
import { analysisAPI } from '../../services/api';

const TextDataTab = ({ igUrl }) => {
  const [textData, setTextData] = useState(null);
  const [preprocessedData, setPreprocessedData] = useState(null);
  const [tokenStats, setTokenStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState('preview');

  useEffect(() => {
    if (igUrl) {
      loadTextData();
    }
  }, [igUrl]);

  const loadTextData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [rawData, processedData, chunkedData] = await Promise.all([
        analysisAPI.getTextBasedUserData(igUrl),
        analysisAPI.getPreprocessedTextBasedUserData(igUrl),
        analysisAPI.tokenizeUserDataChunked(igUrl, 512, 50) // Using chunked endpoint with default params
      ]);
      
      setTextData(rawData);
      setPreprocessedData(processedData);
      
      // Process chunked data to extract token statistics
      if (chunkedData && chunkedData.chunks) {
        // Each chunk has input_ids array - the length is the token count
        const tokenCounts = chunkedData.chunks.map(chunk => 
          chunk.input_ids ? chunk.input_ids.length : 0
        );
        const totalTokens = tokenCounts.reduce((sum, count) => sum + count, 0);
        
        const tokenStats = {
          total_tokens: totalTokens,
          total_chunks: chunkedData.chunks.length,
          avg_tokens_per_chunk: chunkedData.chunks.length > 0 ? totalTokens / chunkedData.chunks.length : 0,
          max_tokens: tokenCounts.length > 0 ? Math.max(...tokenCounts) : 0,
          min_tokens: tokenCounts.length > 0 ? Math.min(...tokenCounts) : 0,
          chunk_size: 512,
          overlap_size: 50,
          chunks: chunkedData.chunks,
          // Create token distribution from chunks
          token_distribution: {
            '0-128': tokenCounts.filter(c => c <= 128).length,
            '129-256': tokenCounts.filter(c => c > 128 && c <= 256).length,
            '257-384': tokenCounts.filter(c => c > 256 && c <= 384).length,
            '385-512': tokenCounts.filter(c => c > 384 && c <= 512).length,
            '512+': tokenCounts.filter(c => c > 512).length
          }
        };
        
        setTokenStats(tokenStats);
      } else {
        setTokenStats(null);
      }
    } catch (error) {
      console.error('Error loading text data:', error);
      setError('Failed to load text data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const PreviewContent = ({ data }) => {
    if (!data) return null;

    const exportToFile = (content, filename) => {
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    };

    // Debug: log the data structure
    console.log('Preprocessed data structure:', data);

    // Handle different possible data structures
    const biography = data.biography || data.user_biography || data.bio || null;
    const posts = data.posts || data.user_posts || [];
    
    // Check if data is a string (combined text)
    const isCombinedText = typeof data === 'string';
    
    // Check if data has a specific text field
    const hasTextField = data.text || data.combined_text || data.all_text;

    return (
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h6 className="mb-0">Preprocessed Text Content</h6>
          <Button 
            size="sm" 
            variant="outline-primary"
            onClick={() => exportToFile(JSON.stringify(data, null, 2), `text_data_${igUrl}.json`)}
          >
            <i className="bi bi-download me-1"></i>Export
          </Button>
        </Card.Header>
        <Card.Body>
          {/* If data is a simple string, display it directly */}
          {isCombinedText && (
            <div className="mb-4">
              <h6 className="text-muted mb-2">Combined Text</h6>
              <div className="p-3 bg-light rounded">
                <pre style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
                  {data}
                </pre>
              </div>
            </div>
          )}

          {/* If data has a text field */}
          {hasTextField && (
            <div className="mb-4">
              <h6 className="text-muted mb-2">Processed Text</h6>
              <div className="p-3 bg-light rounded">
                <pre style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
                  {data.text || data.combined_text || data.all_text}
                </pre>
              </div>
            </div>
          )}

          {/* Display biography if it exists */}
          {biography && typeof biography === 'object' && (
            <div className="mb-4">
              <h6 className="text-muted mb-2">Biography</h6>
              <div className="p-3 bg-light rounded">
                <pre style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
                  {biography.text || biography.original || biography.content || JSON.stringify(biography, null, 2)}
                </pre>
                {biography.cleaned_text && biography.cleaned_text !== biography.text && (
                  <div className="mt-3 pt-3 border-top">
                    <Badge bg="info" className="mb-2">Cleaned Version</Badge>
                    <pre style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
                      {biography.cleaned_text}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Display biography if it's a string in the data */}
          {biography && typeof biography === 'string' && (
            <div className="mb-4">
              <h6 className="text-muted mb-2">Biography</h6>
              <div className="p-3 bg-light rounded">
                <pre style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>
                  {biography}
                </pre>
              </div>
            </div>
          )}

          {/* Display posts if they exist */}
          {posts && posts.length > 0 && (
            <div>
              <h6 className="text-muted mb-2">Posts ({posts.length})</h6>
              <div className="accordion" id="postsAccordion">
                {posts.slice(0, 10).map((post, index) => {
                  // Handle different post structures
                  const caption = post.caption || post.text || post.content || post;
                  const displayCaption = typeof caption === 'string' ? caption : JSON.stringify(caption, null, 2);
                  
                  return (
                    <div className="accordion-item" key={index}>
                      <h2 className="accordion-header">
                        <button 
                          className="accordion-button collapsed" 
                          type="button" 
                          data-bs-toggle="collapse" 
                          data-bs-target={`#post-${index}`}
                        >
                          Post {index + 1} - {displayCaption ? `${displayCaption.substring(0, 50)}...` : 'No caption'}
                        </button>
                      </h2>
                      <div 
                        id={`post-${index}`} 
                        className="accordion-collapse collapse" 
                        data-bs-parent="#postsAccordion"
                      >
                        <div className="accordion-body">
                          <pre style={{ whiteSpace: 'pre-wrap' }}>
                            {displayCaption || 'No caption available'}
                          </pre>
                          {post.cleaned_caption && post.cleaned_caption !== caption && (
                            <div className="mt-3 pt-3 border-top">
                              <Badge bg="info" className="mb-2">Cleaned Version</Badge>
                              <pre style={{ whiteSpace: 'pre-wrap' }}>
                                {post.cleaned_caption}
                              </pre>
                            </div>
                          )}
                          {post.cleaned_text && post.cleaned_text !== caption && (
                            <div className="mt-3 pt-3 border-top">
                              <Badge bg="info" className="mb-2">Cleaned Version</Badge>
                              <pre style={{ whiteSpace: 'pre-wrap' }}>
                                {post.cleaned_text}
                              </pre>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {posts.length > 10 && (
                <Alert variant="info" className="mt-3">
                  Showing first 10 posts out of {posts.length} total posts
                </Alert>
              )}
            </div>
          )}

          {/* Fallback: Display raw data if structure is unknown */}
          {!isCombinedText && !hasTextField && !biography && (!posts || posts.length === 0) && (
            <div className="mb-4">
              <h6 className="text-muted mb-2">Raw Preprocessed Data</h6>
              <div className="p-3 bg-light rounded">
                <pre style={{ whiteSpace: 'pre-wrap', marginBottom: 0, fontSize: '0.9em' }}>
                  {JSON.stringify(data, null, 2)}
                </pre>
              </div>
              <Alert variant="info" className="mt-3">
                <i className="bi bi-info-circle me-2"></i>
                The data structure is not in the expected format. Displaying raw data.
              </Alert>
            </div>
          )}
        </Card.Body>
      </Card>
    );
  };

  const StatisticsView = ({ stats }) => {
    if (!stats) return null;

    const formatNumber = (num) => {
      return new Intl.NumberFormat().format(num);
    };

    return (
      <Card>
        <Card.Header>
          <h6 className="mb-0">Tokenization Statistics (Chunked)</h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="text-muted">Overall Statistics</h6>
                  <Table responsive size="sm" bordered>
                    <tbody>
                      <tr>
                        <td>Total Tokens</td>
                        <td className="text-end"><strong>{formatNumber(stats.total_tokens || 0)}</strong></td>
                      </tr>
                      <tr>
                        <td>Total Chunks</td>
                        <td className="text-end"><strong>{formatNumber(stats.total_chunks || 0)}</strong></td>
                      </tr>
                      <tr>
                        <td>Chunk Size</td>
                        <td className="text-end"><strong>{stats.chunk_size || 512}</strong></td>
                      </tr>
                      <tr>
                        <td>Overlap Size</td>
                        <td className="text-end"><strong>{stats.overlap_size || 50}</strong></td>
                      </tr>
                      <tr>
                        <td>Average Tokens per Chunk</td>
                        <td className="text-end"><strong>{stats.avg_tokens_per_chunk?.toFixed(2) || 0}</strong></td>
                      </tr>
                      <tr>
                        <td>Max Tokens in Chunk</td>
                        <td className="text-end"><strong>{formatNumber(stats.max_tokens || 0)}</strong></td>
                      </tr>
                      <tr>
                        <td>Min Tokens in Chunk</td>
                        <td className="text-end"><strong>{formatNumber(stats.min_tokens || 0)}</strong></td>
                      </tr>
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="text-muted">Chunk Distribution</h6>
                  {stats.token_distribution && (
                    <div>
                      <div className="mb-3">
                        <div className="d-flex justify-content-between mb-1">
                          <small>0-128 tokens</small>
                          <small>{stats.token_distribution['0-128'] || 0} chunks</small>
                        </div>
                        <ProgressBar 
                          now={(stats.token_distribution['0-128'] || 0) / (stats.total_chunks || 1) * 100} 
                          variant="danger"
                        />
                      </div>
                      <div className="mb-3">
                        <div className="d-flex justify-content-between mb-1">
                          <small>129-256 tokens</small>
                          <small>{stats.token_distribution['129-256'] || 0} chunks</small>
                        </div>
                        <ProgressBar 
                          now={(stats.token_distribution['129-256'] || 0) / (stats.total_chunks || 1) * 100} 
                          variant="warning"
                        />
                      </div>
                      <div className="mb-3">
                        <div className="d-flex justify-content-between mb-1">
                          <small>257-384 tokens</small>
                          <small>{stats.token_distribution['257-384'] || 0} chunks</small>
                        </div>
                        <ProgressBar 
                          now={(stats.token_distribution['257-384'] || 0) / (stats.total_chunks || 1) * 100} 
                          variant="info"
                        />
                      </div>
                      <div className="mb-3">
                        <div className="d-flex justify-content-between mb-1">
                          <small>385-512 tokens</small>
                          <small>{stats.token_distribution['385-512'] || 0} chunks</small>
                        </div>
                        <ProgressBar 
                          now={(stats.token_distribution['385-512'] || 0) / (stats.total_chunks || 1) * 100} 
                          variant="primary"
                        />
                      </div>
                      <div className="mb-3">
                        <div className="d-flex justify-content-between mb-1">
                          <small>512+ tokens</small>
                          <small>{stats.token_distribution['512+'] || 0} chunks</small>
                        </div>
                        <ProgressBar 
                          now={(stats.token_distribution['512+'] || 0) / (stats.total_chunks || 1) * 100} 
                          variant="success"
                        />
                      </div>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Chunk Details Preview */}
          {stats.chunks && stats.chunks.length > 0 && (
            <Card className="mt-3">
              <Card.Body>
                <h6 className="text-muted mb-3">Chunk Preview (First 5)</h6>
                <ChunkAccordion chunks={stats.chunks.slice(0, 5)} />
                {stats.chunks.length > 5 && (
                  <Alert variant="info" className="mt-3">
                    Showing first 5 chunks out of {stats.chunks.length} total chunks
                  </Alert>
                )}
              </Card.Body>
            </Card>
          )}
        </Card.Body>
      </Card>
    );
  };

  // Separate component for chunk accordion to manage state properly
  const ChunkAccordion = ({ chunks }) => {
    const [expandedIndex, setExpandedIndex] = useState(null);

    const toggleExpanded = (index) => {
      setExpandedIndex(expandedIndex === index ? null : index);
    };

    return (
      <div>
        {chunks.map((chunk, index) => {
          const tokenCount = chunk.input_ids ? chunk.input_ids.length : 0;
          const isExpanded = expandedIndex === index;
          
          return (
            <div className="border rounded mb-2" key={index}>
              <div 
                className="p-3 d-flex justify-content-between align-items-center"
                style={{ cursor: 'pointer', backgroundColor: isExpanded ? '#f8f9fa' : 'white' }}
                onClick={() => toggleExpanded(index)}
              >
                <div>
                  <strong>Chunk {chunk.chunk_index || index + 1}</strong>
                  <Badge bg="info" className="ms-2">{tokenCount} tokens</Badge>
                  <Badge bg="secondary" className="ms-2">{chunk.chunk_type || 'unknown'}</Badge>
                </div>
                <i className={`bi bi-chevron-${isExpanded ? 'up' : 'down'}`}></i>
              </div>
              
              {isExpanded && (
                <div className="p-3 border-top">
                  <div className="mb-3">
                    <h6 className="text-muted">Chunk Information</h6>
                    <Table responsive size="sm" bordered>
                      <tbody>
                        <tr>
                          <td>Chunk Index</td>
                          <td>{chunk.chunk_index || index}</td>
                        </tr>
                        <tr>
                          <td>Chunk Type</td>
                          <td><Badge bg="info">{chunk.chunk_type || 'unknown'}</Badge></td>
                        </tr>
                        <tr>
                          <td>Token Count</td>
                          <td>{tokenCount}</td>
                        </tr>
                        <tr>
                          <td>Has Attention Mask</td>
                          <td>{chunk.attention_mask ? 'Yes' : 'No'}</td>
                        </tr>
                      </tbody>
                    </Table>
                  </div>
                  
                  <div className="mb-3">
                    <h6 className="text-muted">Token IDs (First 50)</h6>
                    <div className="p-2 bg-light rounded" style={{ fontSize: '0.85em', fontFamily: 'monospace' }}>
                      {chunk.input_ids ? 
                        chunk.input_ids.slice(0, 50).join(', ') + 
                        (chunk.input_ids.length > 50 ? '...' : '') 
                        : 'No token IDs available'}
                    </div>
                  </div>
                  
                  {chunk.attention_mask && (
                    <div>
                      <h6 className="text-muted">Attention Mask (First 50)</h6>
                      <div className="p-2 bg-light rounded" style={{ fontSize: '0.85em', fontFamily: 'monospace' }}>
                        {chunk.attention_mask.slice(0, 50).join(', ') + 
                        (chunk.attention_mask.length > 50 ? '...' : '')}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const TrainingFormatView = ({ data }) => {
    if (!preprocessedData) return null;

    const generateTrainingFormat = () => {
      const trainingData = {
        input_ids: [],
        attention_mask: [],
        labels: [],
        text_segments: []
      };

      // Combine biography and posts for training
      if (preprocessedData.biography?.cleaned_text) {
        trainingData.text_segments.push({
          type: 'biography',
          text: preprocessedData.biography.cleaned_text,
          tokens: preprocessedData.biography.token_count || 0
        });
      }

      if (preprocessedData.posts && preprocessedData.posts.length > 0) {
        preprocessedData.posts.forEach((post, idx) => {
          if (post.cleaned_caption) {
            trainingData.text_segments.push({
              type: 'post',
              index: idx,
              text: post.cleaned_caption,
              tokens: post.token_count || 0
            });
          }
        });
      }

      return trainingData;
    };

    const trainingData = generateTrainingFormat();

    const exportTrainingData = () => {
      const blob = new Blob([JSON.stringify(trainingData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `training_data_${igUrl}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h6 className="mb-0">XLM-RoBERTa Training Format</h6>
          <Button 
            size="sm" 
            variant="outline-success"
            onClick={exportTrainingData}
          >
            <i className="bi bi-download me-1"></i>Export Training Data
          </Button>
        </Card.Header>
        <Card.Body>
          <Alert variant="info">
            <i className="bi bi-info-circle me-2"></i>
            Data formatted for XLM-RoBERTa model training with special token handling
          </Alert>

          <div className="mb-4">
            <h6 className="text-muted mb-2">Training Segments</h6>
            <Table responsive striped bordered hover size="sm">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Content Preview</th>
                  <th>Tokens</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {trainingData.text_segments.map((segment, idx) => (
                  <tr key={idx}>
                    <td>
                      <Badge bg={segment.type === 'biography' ? 'primary' : 'secondary'}>
                        {segment.type}
                      </Badge>
                    </td>
                    <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {segment.text.substring(0, 100)}...
                    </td>
                    <td>{segment.tokens}</td>
                    <td>
                      <Badge bg="success">Ready</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>

          <Row>
            <Col md={6}>
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="text-muted">Training Configuration</h6>
                  <pre className="bg-light p-2 rounded">
{`{
  "model": "xlm-roberta-base",
  "max_length": 512,
  "padding": "max_length",
  "truncation": true,
  "return_attention_mask": true,
  "return_token_type_ids": false
}`}
                  </pre>
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="text-muted">Data Summary</h6>
                  <Table responsive size="sm">
                    <tbody>
                      <tr>
                        <td>Total Segments</td>
                        <td className="text-end">{trainingData.text_segments.length}</td>
                      </tr>
                      <tr>
                        <td>Total Tokens</td>
                        <td className="text-end">
                          {trainingData.text_segments.reduce((sum, seg) => sum + seg.tokens, 0)}
                        </td>
                      </tr>
                      <tr>
                        <td>Biography Segments</td>
                        <td className="text-end">
                          {trainingData.text_segments.filter(s => s.type === 'biography').length}
                        </td>
                      </tr>
                      <tr>
                        <td>Post Segments</td>
                        <td className="text-end">
                          {trainingData.text_segments.filter(s => s.type === 'post').length}
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Card.Body>
      </Card>
    );
  };

  return (
    <div>
      <Nav variant="pills" className="mb-3">
        <Nav.Item>
          <Nav.Link 
            active={activeView === 'preview'}
            onClick={() => setActiveView('preview')}
          >
            <i className="bi bi-eye me-2"></i>Preview
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            active={activeView === 'statistics'}
            onClick={() => setActiveView('statistics')}
          >
            <i className="bi bi-bar-chart me-2"></i>Statistics
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            active={activeView === 'training'}
            onClick={() => setActiveView('training')}
          >
            <i className="bi bi-cpu me-2"></i>Training Format
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3">Loading text data...</p>
        </div>
      ) : error ? (
        <Alert variant="danger">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
          <Button 
            variant="outline-danger" 
            size="sm" 
            className="ms-3"
            onClick={loadTextData}
          >
            Retry
          </Button>
        </Alert>
      ) : (
        <div>
          {activeView === 'preview' && <PreviewContent data={preprocessedData} />}
          {activeView === 'statistics' && <StatisticsView stats={tokenStats} />}
          {activeView === 'training' && <TrainingFormatView data={preprocessedData} />}
        </div>
      )}
    </div>
  );
};

export default TextDataTab;