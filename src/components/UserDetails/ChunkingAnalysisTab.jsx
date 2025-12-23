import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Form, 
  Button, 
  Alert, 
  Spinner,
  Badge,
  Row,
  Col,
  Table,
  ProgressBar,
  Nav
} from 'react-bootstrap';
import { analysisAPI } from '../../services/api';

const ChunkingAnalysisTab = ({ igUrl }) => {
  const [chunkingConfig, setChunkingConfig] = useState({
    chunkSize: 512,
    overlapSize: 50,
    strategy: 'sliding_window'
  });
  const [chunks, setChunks] = useState(null);
  const [chunkingAnalysis, setChunkingAnalysis] = useState(null);
  const [optimizedParams, setOptimizedParams] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState('configuration');
  const [selectedChunk, setSelectedChunk] = useState(null);

  const chunkingStrategies = [
    { value: 'sliding_window', label: 'Sliding Window', description: 'Fixed-size chunks with overlap' },
    { value: 'sentence_boundary', label: 'Sentence Boundary', description: 'Chunks end at sentence boundaries' },
    { value: 'paragraph', label: 'Paragraph', description: 'Chunks align with paragraphs' },
    { value: 'semantic', label: 'Semantic', description: 'Chunks based on semantic similarity' }
  ];

  const analyzeChunking = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get chunked data
      const chunkedData = await analysisAPI.tokenizeUserDataChunked(
        igUrl, 
        chunkingConfig.chunkSize, 
        chunkingConfig.overlapSize
      );
      setChunks(chunkedData);

      // Analyze chunking performance
      const analysis = await analysisAPI.analyzeChunking(igUrl, chunkingConfig);
      setChunkingAnalysis(analysis);

      // Get optimized parameters
      const optimized = await analysisAPI.optimizeChunkParameters(igUrl);
      setOptimizedParams(optimized);
    } catch (error) {
      console.error('Error analyzing chunking:', error);
      setError('Failed to analyze chunking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const ConfigurationView = () => (
    <Card>
      <Card.Header>
        <h6 className="mb-0">Chunking Configuration</h6>
      </Card.Header>
      <Card.Body>
        <Row>
          <Col md={6}>
            <Form.Group className="mb-3">
              <Form.Label>Chunking Strategy</Form.Label>
              <Form.Select
                value={chunkingConfig.strategy}
                onChange={(e) => setChunkingConfig(prev => ({ ...prev, strategy: e.target.value }))}
              >
                {chunkingStrategies.map(strategy => (
                  <option key={strategy.value} value={strategy.value}>
                    {strategy.label}
                  </option>
                ))}
              </Form.Select>
              <Form.Text className="text-muted">
                {chunkingStrategies.find(s => s.value === chunkingConfig.strategy)?.description}
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Chunk Size (tokens)</Form.Label>
              <Form.Range
                value={chunkingConfig.chunkSize}
                onChange={(e) => setChunkingConfig(prev => ({ ...prev, chunkSize: parseInt(e.target.value) }))}
                min="128"
                max="2048"
                step="128"
              />
              <div className="d-flex justify-content-between">
                <span>128</span>
                <span className="text-primary fw-bold">{chunkingConfig.chunkSize}</span>
                <span>2048</span>
              </div>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Overlap (tokens)</Form.Label>
              <Form.Range
                value={chunkingConfig.overlapSize}
                onChange={(e) => setChunkingConfig(prev => ({ ...prev, overlapSize: parseInt(e.target.value) }))}
                min="0"
                max="256"
                step="10"
              />
              <div className="d-flex justify-content-between">
                <span>0</span>
                <span className="text-primary fw-bold">{chunkingConfig.overlapSize}</span>
                <span>256</span>
              </div>
            </Form.Group>

            <Button 
              variant="primary" 
              onClick={analyzeChunking}
              disabled={loading}
              className="w-100"
            >
              {loading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Analyzing...
                </>
              ) : (
                <>
                  <i className="bi bi-play-fill me-2"></i>
                  Analyze Chunking
                </>
              )}
            </Button>
          </Col>

          <Col md={6}>
            {optimizedParams && (
              <Card className="border-success">
                <Card.Header className="bg-success text-white">
                  <h6 className="mb-0">
                    <i className="bi bi-lightbulb me-2"></i>
                    Recommended Parameters
                  </h6>
                </Card.Header>
                <Card.Body>
                  <Table responsive size="sm">
                    <tbody>
                      <tr>
                        <td>Optimal Chunk Size</td>
                        <td className="text-end">
                          <strong>{optimizedParams.optimal_chunk_size}</strong> tokens
                        </td>
                      </tr>
                      <tr>
                        <td>Optimal Overlap</td>
                        <td className="text-end">
                          <strong>{optimizedParams.optimal_overlap}</strong> tokens
                        </td>
                      </tr>
                      <tr>
                        <td>Expected Chunks</td>
                        <td className="text-end">
                          <strong>{optimizedParams.expected_chunks}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td>Memory Usage</td>
                        <td className="text-end">
                          <strong>{optimizedParams.memory_usage}</strong> MB
                        </td>
                      </tr>
                      <tr>
                        <td>Processing Time</td>
                        <td className="text-end">
                          <strong>{optimizedParams.processing_time}</strong> ms
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                  <Button 
                    variant="success" 
                    size="sm" 
                    className="w-100 mt-2"
                    onClick={() => {
                      setChunkingConfig({
                        ...chunkingConfig,
                        chunkSize: optimizedParams.optimal_chunk_size,
                        overlapSize: optimizedParams.optimal_overlap
                      });
                    }}
                  >
                    Apply Recommended Settings
                  </Button>
                </Card.Body>
              </Card>
            )}
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );

  const VisualizationView = () => {
    if (!chunks || !chunks.chunks) return null;

    // Calculate total tokens from the chunks
    const totalTokens = chunks.chunks.reduce((sum, chunk) => 
      sum + (chunk.input_ids ? chunk.input_ids.length : 0), 0
    );

    return (
      <Card>
        <Card.Header>
          <h6 className="mb-0">Chunk Visualization</h6>
        </Card.Header>
        <Card.Body>
          <div className="mb-3">
            <Badge bg="info" className="me-2">Total Chunks: {chunks.chunks.length}</Badge>
            <Badge bg="success" className="me-2">Total Tokens: {totalTokens}</Badge>
            <Badge bg="warning">Avg Tokens/Chunk: {chunks.chunks.length > 0 ? (totalTokens / chunks.chunks.length).toFixed(1) : 0}</Badge>
          </div>

          <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
            {chunks.chunks.map((chunk, index) => {
              const tokenCount = chunk.input_ids ? chunk.input_ids.length : 0;
              return (
                <Card 
                  key={index} 
                  className={`mb-2 ${selectedChunk === index ? 'border-primary' : ''}`}
                  onClick={() => setSelectedChunk(index)}
                  style={{ cursor: 'pointer' }}
                >
                  <Card.Body>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <div>
                        <Badge bg="secondary">Chunk {chunk.chunk_index !== undefined ? chunk.chunk_index : index + 1}</Badge>
                        <Badge bg="primary" className="ms-2">{chunk.chunk_type || 'unknown'}</Badge>
                      </div>
                      <div>
                        <Badge bg="info" className="me-1">
                          {tokenCount} tokens
                        </Badge>
                        {chunk.attention_mask && (
                          <Badge bg="success">Has Attention Mask</Badge>
                        )}
                      </div>
                    </div>
                    
                    {selectedChunk === index && (
                      <div className="mt-3 pt-3 border-top">
                        <h6 className="text-muted">Chunk Details</h6>
                        <Table responsive size="sm" bordered className="mb-3">
                          <tbody>
                            <tr>
                              <td width="30%">Chunk Index</td>
                              <td>{chunk.chunk_index !== undefined ? chunk.chunk_index : index}</td>
                            </tr>
                            <tr>
                              <td>Chunk Type</td>
                              <td>{chunk.chunk_type || 'unknown'}</td>
                            </tr>
                            <tr>
                              <td>Token Count</td>
                              <td>{tokenCount}</td>
                            </tr>
                            <tr>
                              <td>Attention Mask Length</td>
                              <td>{chunk.attention_mask ? chunk.attention_mask.length : 'N/A'}</td>
                            </tr>
                          </tbody>
                        </Table>
                        
                        <h6 className="text-muted">Input IDs (First 100)</h6>
                        <div className="p-2 bg-light rounded mb-3" style={{ fontSize: '0.85em', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                          {chunk.input_ids ? 
                            chunk.input_ids.slice(0, 100).join(', ') + 
                            (chunk.input_ids.length > 100 ? '...' : '') 
                            : 'No input IDs available'}
                        </div>
                        
                        {chunk.attention_mask && (
                          <>
                            <h6 className="text-muted">Attention Mask (First 100)</h6>
                            <div className="p-2 bg-light rounded" style={{ fontSize: '0.85em', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                              {chunk.attention_mask.slice(0, 100).join(', ') + 
                              (chunk.attention_mask.length > 100 ? '...' : '')}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </Card.Body>
                </Card>
              );
            })}
          </div>
        </Card.Body>
      </Card>
    );
  };

  const AnalysisView = () => {
    if (!chunkingAnalysis) return null;

    return (
      <Card>
        <Card.Header>
          <h6 className="mb-0">Chunking Analysis</h6>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="text-muted">Token Distribution</h6>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between mb-1">
                      <small>Min Tokens</small>
                      <small>{chunkingAnalysis.min_tokens}</small>
                    </div>
                    <ProgressBar>
                      <ProgressBar 
                        now={chunkingAnalysis.min_tokens / chunkingAnalysis.max_tokens * 100} 
                        variant="danger"
                      />
                    </ProgressBar>
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between mb-1">
                      <small>Average Tokens</small>
                      <small>{chunkingAnalysis.avg_tokens?.toFixed(1)}</small>
                    </div>
                    <ProgressBar>
                      <ProgressBar 
                        now={chunkingAnalysis.avg_tokens / chunkingAnalysis.max_tokens * 100} 
                        variant="info"
                      />
                    </ProgressBar>
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between mb-1">
                      <small>Max Tokens</small>
                      <small>{chunkingAnalysis.max_tokens}</small>
                    </div>
                    <ProgressBar>
                      <ProgressBar now={100} variant="success" />
                    </ProgressBar>
                  </div>
                </Card.Body>
              </Card>
            </Col>

            <Col md={6}>
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="text-muted">Quality Metrics</h6>
                  <Table responsive size="sm">
                    <tbody>
                      <tr>
                        <td>Coherence Score</td>
                        <td className="text-end">
                          <Badge bg={chunkingAnalysis.coherence_score > 0.7 ? 'success' : 'warning'}>
                            {(chunkingAnalysis.coherence_score * 100).toFixed(1)}%
                          </Badge>
                        </td>
                      </tr>
                      <tr>
                        <td>Information Density</td>
                        <td className="text-end">
                          <Badge bg={chunkingAnalysis.information_density > 0.6 ? 'success' : 'warning'}>
                            {(chunkingAnalysis.information_density * 100).toFixed(1)}%
                          </Badge>
                        </td>
                      </tr>
                      <tr>
                        <td>Context Preservation</td>
                        <td className="text-end">
                          <Badge bg={chunkingAnalysis.context_preservation > 0.8 ? 'success' : 'warning'}>
                            {(chunkingAnalysis.context_preservation * 100).toFixed(1)}%
                          </Badge>
                        </td>
                      </tr>
                      <tr>
                        <td>Overlap Efficiency</td>
                        <td className="text-end">
                          <Badge bg={chunkingAnalysis.overlap_efficiency > 0.5 ? 'success' : 'warning'}>
                            {(chunkingAnalysis.overlap_efficiency * 100).toFixed(1)}%
                          </Badge>
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {chunkingAnalysis.recommendations && (
            <Alert variant="info">
              <h6>Recommendations</h6>
              <ul className="mb-0">
                {chunkingAnalysis.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </Alert>
          )}
        </Card.Body>
      </Card>
    );
  };

  const TokenDecodingView = () => {
    const [inputText, setInputText] = useState('');
    const [decodedTokens, setDecodedTokens] = useState(null);
    const [encoding, setEncoding] = useState('xlm-roberta');

    const decodeTokens = () => {
      // Simulate token decoding
      const tokens = inputText.split(/\s+/).map((word, idx) => ({
        token: word,
        id: idx + 1000,
        type: word.startsWith('@') ? 'mention' : word.startsWith('#') ? 'hashtag' : 'word'
      }));
      setDecodedTokens(tokens);
    };

    return (
      <Card>
        <Card.Header>
          <h6 className="mb-0">Token Decoder</h6>
        </Card.Header>
        <Card.Body>
          <Form.Group className="mb-3">
            <Form.Label>Input Text</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Enter text to tokenize..."
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Encoding Model</Form.Label>
            <Form.Select
              value={encoding}
              onChange={(e) => setEncoding(e.target.value)}
            >
              <option value="xlm-roberta">XLM-RoBERTa</option>
              <option value="bert-multilingual">BERT Multilingual</option>
              <option value="gpt2">GPT-2</option>
            </Form.Select>
          </Form.Group>

          <Button 
            variant="primary" 
            onClick={decodeTokens}
            disabled={!inputText}
            className="mb-3"
          >
            <i className="bi bi-code me-2"></i>
            Decode Tokens
          </Button>

          {decodedTokens && (
            <div>
              <h6 className="text-muted mb-2">Decoded Tokens ({decodedTokens.length})</h6>
              <div className="d-flex flex-wrap gap-2">
                {decodedTokens.map((token, idx) => (
                  <Badge 
                    key={idx}
                    bg={token.type === 'mention' ? 'info' : token.type === 'hashtag' ? 'success' : 'secondary'}
                    className="p-2"
                  >
                    <div>{token.token}</div>
                    <small className="d-block mt-1">ID: {token.id}</small>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </Card.Body>
      </Card>
    );
  };

  return (
    <div>
      <Nav variant="pills" className="mb-3">
        <Nav.Item>
          <Nav.Link 
            active={activeView === 'configuration'}
            onClick={() => setActiveView('configuration')}
          >
            <i className="bi bi-gear me-2"></i>Configuration
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            active={activeView === 'visualization'}
            onClick={() => setActiveView('visualization')}
            disabled={!chunks}
          >
            <i className="bi bi-diagram-3 me-2"></i>Visualization
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            active={activeView === 'analysis'}
            onClick={() => setActiveView('analysis')}
            disabled={!chunkingAnalysis}
          >
            <i className="bi bi-graph-up me-2"></i>Analysis
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link 
            active={activeView === 'decoder'}
            onClick={() => setActiveView('decoder')}
          >
            <i className="bi bi-code-slash me-2"></i>Token Decoder
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError(null)}>
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      )}

      {activeView === 'configuration' && <ConfigurationView />}
      {activeView === 'visualization' && <VisualizationView />}
      {activeView === 'analysis' && <AnalysisView />}
      {activeView === 'decoder' && <TokenDecodingView />}
    </div>
  );
};

export default ChunkingAnalysisTab;