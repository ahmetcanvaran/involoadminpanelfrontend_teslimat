import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Button, Card, Alert, Spinner, Badge } from 'react-bootstrap';
import { gptPromptsAPI } from '../../services/api';

const TestPromptInterface = ({ allVersions, activePrompt, preselectedPrompt, onActivate }) => {
  const [selectedVersion, setSelectedVersion] = useState('active');
  const [customPrompt, setCustomPrompt] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [jsonError, setJsonError] = useState('');

  // Sample data templates
  const sampleTemplates = {
    basic: {
      user_engagement_rate: 3.2,
      competitor_avg_engagement: 4.5,
      creator_goal_recommendations: [
        {
          goal: "BOOST ENGAGEMENT",
          action_type: "Suggest content type",
          focus_point: "Content Type"
        }
      ]
    },
    complex: {
      user_engagement_rate: 2.8,
      competitor_avg_engagement: 5.1,
      follower_count: 15000,
      avg_likes: 420,
      avg_comments: 25,
      creator_goal_recommendations: [
        {
          goal: "BOOST ENGAGEMENT",
          action_type: "Suggest content type",
          focus_point: "Content Type",
          determination_method: "COMPETITOR_COMPARISON"
        },
        {
          goal: "INCREASE REACH",
          action_type: "Suggest posting time",
          focus_point: "Posting Schedule",
          determination_method: "BEST_PRACTICE"
        }
      ]
    }
  };

  useEffect(() => {
    if (preselectedPrompt && preselectedPrompt.prompt_id) {
      setSelectedVersion(preselectedPrompt.prompt_id);
    }
  }, [preselectedPrompt]);

  useEffect(() => {
    // Load basic template on mount
    if (!chatInput) {
      setChatInput(JSON.stringify(sampleTemplates.basic, null, 2));
    }
  }, []);

  const validateJSON = (jsonString) => {
    try {
      JSON.parse(jsonString);
      setJsonError('');
      return true;
    } catch (e) {
      setJsonError(`Invalid JSON: ${e.message}`);
      return false;
    }
  };

  const handleChatInputChange = (value) => {
    setChatInput(value);
    if (value.trim()) {
      validateJSON(value);
    } else {
      setJsonError('');
    }
  };

  const loadTemplate = (templateName) => {
    setChatInput(JSON.stringify(sampleTemplates[templateName], null, 2));
    setJsonError('');
  };

  const handleTest = async () => {
    if (!chatInput.trim()) {
      setError('Chat input is required');
      return;
    }

    if (!validateJSON(chatInput)) {
      return;
    }

    setLoading(true);
    setError('');
    setTestResult(null);

    try {
      let testData = { chat_input: chatInput };

      if (selectedVersion === 'custom') {
        if (!customPrompt.trim()) {
          setError('Custom prompt text is required');
          setLoading(false);
          return;
        }
        testData.prompt_text = customPrompt;
      } else if (selectedVersion !== 'active') {
        // Get the specific version's prompt text
        const version = allVersions.find(v => v.prompt_id === selectedVersion);
        if (version) {
          const response = await gptPromptsAPI.getPromptById(version.prompt_id);
          if (response.status === 'success') {
            testData.prompt_text = response.prompt.prompt_text;
          }
        }
      }
      // If 'active' is selected, no prompt_text needed (API will use active)

      const response = await gptPromptsAPI.testPrompt(testData);

      if (response.status === 'success') {
        setTestResult(response);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to test prompt');
    } finally {
      setLoading(false);
    }
  };

  const formatJSON = () => {
    try {
      const parsed = JSON.parse(chatInput);
      setChatInput(JSON.stringify(parsed, null, 2));
      setJsonError('');
    } catch (e) {
      setJsonError(`Cannot format invalid JSON: ${e.message}`);
    }
  };

  const selectedVersionObj = allVersions.find(v => v.prompt_id === selectedVersion);

  return (
    <Row>
      <Col md={6}>
        <Card className="mb-3">
          <Card.Header>
            <i className="bi bi-gear me-2"></i>
            Test Configuration
          </Card.Header>
          <Card.Body>
            <Form.Group className="mb-3">
              <Form.Label>Select Prompt Version</Form.Label>
              <Form.Select
                value={selectedVersion}
                onChange={(e) => setSelectedVersion(e.target.value)}
              >
                <option value="active">Active Prompt (Current Live)</option>
                <optgroup label="Available Versions">
                  {allVersions.map((version) => (
                    <option key={version.prompt_id} value={version.prompt_id}>
                      Version {version.version_number} - {version.description || 'No description'}
                      {version.is_active === 1 ? ' (Active)' : ''}
                    </option>
                  ))}
                </optgroup>
                <option value="custom">Custom Prompt Text</option>
              </Form.Select>
            </Form.Group>

            {selectedVersion === 'custom' && (
              <Form.Group className="mb-3">
                <Form.Label>Custom Prompt Text</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={8}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Enter custom prompt text to test..."
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                />
              </Form.Group>
            )}

            {selectedVersionObj && (
              <Alert variant="info">
                <small>
                  <strong>Version {selectedVersionObj.version_number}</strong><br />
                  Model: {selectedVersionObj.model_target}<br />
                  {selectedVersionObj.description && `Description: ${selectedVersionObj.description}`}
                </small>
              </Alert>
            )}

            <Form.Group className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <Form.Label className="mb-0">Sample Input Data (JSON)</Form.Label>
                <div>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    className="me-1"
                    onClick={() => loadTemplate('basic')}
                  >
                    Basic
                  </Button>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    className="me-1"
                    onClick={() => loadTemplate('complex')}
                  >
                    Complex
                  </Button>
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={formatJSON}
                  >
                    Format
                  </Button>
                </div>
              </div>
              <Form.Control
                as="textarea"
                rows={12}
                value={chatInput}
                onChange={(e) => handleChatInputChange(e.target.value)}
                isInvalid={!!jsonError}
                style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
              />
              {jsonError && (
                <Form.Control.Feedback type="invalid">
                  {jsonError}
                </Form.Control.Feedback>
              )}
              <Form.Text className="text-muted">
                Enter JSON data that will be sent to the GPT model
              </Form.Text>
            </Form.Group>

            <Button
              variant="primary"
              onClick={handleTest}
              disabled={loading || !!jsonError}
              className="w-100"
            >
              {loading ? (
                <>
                  <Spinner size="sm" animation="border" className="me-2" />
                  Testing...
                </>
              ) : (
                <>
                  <i className="bi bi-flask me-2"></i>
                  Run Test
                </>
              )}
            </Button>

            {error && (
              <Alert variant="danger" className="mt-3 mb-0" dismissible onClose={() => setError('')}>
                {error}
              </Alert>
            )}
          </Card.Body>
        </Card>
      </Col>

      <Col md={6}>
        <Card>
          <Card.Header className="d-flex justify-content-between align-items-center">
            <div>
              <i className="bi bi-file-earmark-text me-2"></i>
              Test Results
            </div>
            {testResult && selectedVersionObj && selectedVersionObj.is_active !== 1 && (
              <Button
                variant="success"
                size="sm"
                onClick={() => onActivate(selectedVersionObj)}
              >
                <i className="bi bi-power me-1"></i>
                Activate This Version
              </Button>
            )}
          </Card.Header>
          <Card.Body>
            {!testResult && (
              <div className="text-center py-5 text-muted">
                <i className="bi bi-arrow-left" style={{ fontSize: '2rem' }}></i>
                <p className="mt-3">Configure and run a test to see results here</p>
              </div>
            )}

            {testResult && (
              <>
                <div className="mb-3">
                  <Badge bg="success" className="me-2">
                    <i className="bi bi-check-circle me-1"></i>
                    Test Successful
                  </Badge>
                  <small className="text-muted">
                    Prompt: {testResult.prompt_length} chars | Input: {testResult.input_length} chars
                  </small>
                </div>

                <div className="mb-3">
                  <strong>GPT Response:</strong>
                  <pre className="mt-2 p-3 bg-light rounded" style={{
                    maxHeight: '500px',
                    overflow: 'auto',
                    fontSize: '0.85rem',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}>
                    {testResult.response}
                  </pre>
                </div>

                <Alert variant="info" className="mb-0">
                  <i className="bi bi-info-circle me-2"></i>
                  Review the response to ensure the prompt is working as expected before activating.
                </Alert>
              </>
            )}
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
};

export default TestPromptInterface;
