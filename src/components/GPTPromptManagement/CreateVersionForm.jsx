import React, { useState } from 'react';
import { Form, Button, Card, Alert, Spinner } from 'react-bootstrap';
import { gptPromptsAPI } from '../../services/api';

const CreateVersionForm = ({ onSuccess, onError }) => {
  const [formData, setFormData] = useState({
    prompt_text: '',
    description: '',
    model_target: 'gpt-5-mini'
  });
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [showTestBeforeCreate, setShowTestBeforeCreate] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setValidationError('');
  };

  const validateForm = () => {
    if (!formData.prompt_text.trim()) {
      setValidationError('Prompt text is required');
      return false;
    }
    if (formData.prompt_text.trim().length < 50) {
      setValidationError('Prompt text must be at least 50 characters long');
      return false;
    }
    return true;
  };

  const handleTest = async () => {
    if (!validateForm()) return;

    try {
      setTesting(true);
      setTestResult(null);

      // Sample test data
      const sampleData = {
        user_engagement_rate: 3.2,
        competitor_avg_engagement: 4.5,
        creator_goal_recommendations: [
          {
            goal: "BOOST ENGAGEMENT",
            action_type: "Suggest content type",
            focus_point: "Content Type"
          }
        ]
      };

      const response = await gptPromptsAPI.testPrompt({
        prompt_text: formData.prompt_text,
        chat_input: JSON.stringify(sampleData)
      });

      if (response.status === 'success') {
        setTestResult(response);
      }
    } catch (err) {
      onError(err.response?.data?.message || 'Failed to test prompt');
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setLoading(true);
      const response = await gptPromptsAPI.createVersion(formData);

      if (response.status === 'success') {
        onSuccess(response.prompt);
        // Reset form
        setFormData({
          prompt_text: '',
          description: '',
          model_target: 'gpt-5-mini'
        });
        setTestResult(null);
      }
    } catch (err) {
      onError(err.response?.data?.message || 'Failed to create prompt version');
    } finally {
      setLoading(false);
    }
  };

  const characterCount = formData.prompt_text.length;
  const wordCount = formData.prompt_text.trim().split(/\s+/).filter(w => w).length;

  return (
    <Card>
      <Card.Header>
        <i className="bi bi-plus-circle me-2"></i>
        Create New Prompt Version
      </Card.Header>
      <Card.Body>
        {validationError && (
          <Alert variant="danger" dismissible onClose={() => setValidationError('')}>
            {validationError}
          </Alert>
        )}

        {testResult && (
          <Alert variant="info" dismissible onClose={() => setTestResult(null)}>
            <strong>Test Successful!</strong>
            <div className="mt-2">
              <small>
                Prompt Length: {testResult.prompt_length} characters |
                Input Length: {testResult.input_length} characters
              </small>
            </div>
            <pre className="mt-2 mb-0 p-2 bg-white rounded" style={{ fontSize: '0.85rem', maxHeight: '200px', overflow: 'auto' }}>
              {testResult.response}
            </pre>
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>
              Prompt Text <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={15}
              name="prompt_text"
              value={formData.prompt_text}
              onChange={handleChange}
              placeholder="Enter the full GPT prompt text..."
              required
              style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}
            />
            <Form.Text className="text-muted">
              {characterCount} characters | {wordCount} words
              {characterCount < 50 && <span className="text-danger ms-2">(Minimum 50 characters required)</span>}
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Description</Form.Label>
            <Form.Control
              type="text"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="e.g., Improved clarity on engagement metrics"
              maxLength={500}
            />
            <Form.Text className="text-muted">
              Optional: Describe what changed in this version
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-4">
            <Form.Label>Target Model</Form.Label>
            <Form.Select
              name="model_target"
              value={formData.model_target}
              onChange={handleChange}
            >
              <option value="gpt-5-mini">gpt-5-mini</option>
              <option value="gpt-4">gpt-4</option>
              <option value="gpt-4-turbo">gpt-4-turbo</option>
              <option value="gpt-3.5-turbo">gpt-3.5-turbo</option>
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              id="testBeforeCreate"
              label="Test prompt before creating"
              checked={showTestBeforeCreate}
              onChange={(e) => setShowTestBeforeCreate(e.target.checked)}
            />
          </Form.Group>

          <div className="d-flex gap-2">
            {showTestBeforeCreate && (
              <Button
                variant="info"
                onClick={handleTest}
                disabled={testing || loading}
              >
                {testing ? (
                  <>
                    <Spinner size="sm" animation="border" className="me-2" />
                    Testing...
                  </>
                ) : (
                  <>
                    <i className="bi bi-flask me-2"></i>
                    Test Prompt
                  </>
                )}
              </Button>
            )}

            <Button
              variant="primary"
              type="submit"
              disabled={loading || testing}
            >
              {loading ? (
                <>
                  <Spinner size="sm" animation="border" className="me-2" />
                  Creating...
                </>
              ) : (
                <>
                  <i className="bi bi-plus-circle me-2"></i>
                  Create Version
                </>
              )}
            </Button>
          </div>

          <Alert variant="warning" className="mt-3 mb-0">
            <i className="bi bi-exclamation-triangle me-2"></i>
            <strong>Note:</strong> New versions are created as inactive by default.
            You must manually activate them from the Versions tab.
          </Alert>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default CreateVersionForm;
