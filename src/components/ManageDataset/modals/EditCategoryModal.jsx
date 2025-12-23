import React, { useState, useEffect } from 'react';
import { Modal, Form, Button, Alert, Spinner, ListGroup, Badge } from 'react-bootstrap';
import { datasetAPI } from '../../../services/api';

const EditCategoryModal = ({ 
  show, 
  onHide, 
  category,
  onSuccess
}) => {
  const [step, setStep] = useState('edit'); // 'edit' or 'validate'
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validation, setValidation] = useState(null);

  useEffect(() => {
    if (show) {
      // Reset state when modal opens
      setStep('edit');
      setNewCategoryName('');
      setError('');
      setValidation(null);
    }
  }, [show]);

  const handleValidate = async () => {
    if (!newCategoryName.trim()) {
      setError('Please enter a new category name');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const validationResult = await datasetAPI.validateCategoryChange(
        category,
        newCategoryName.trim()
      );
      
      setValidation(validationResult);
      
      if (validationResult.valid) {
        setStep('validate');
      } else {
        setError(validationResult.errors.join(', '));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to validate category change');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyChange = async () => {
    try {
      setLoading(true);
      setError('');
      
      const result = await datasetAPI.applyCategoryChange(
        category,
        newCategoryName.trim()
      );
      
      if (result.success) {
        onSuccess(result);
        onHide();
      } else {
        setError(result.errors?.join(', ') || 'Failed to apply changes');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to apply category change');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep('edit');
    setValidation(null);
  };

  return (
    <Modal show={show} onHide={onHide} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>
          {step === 'edit' ? 'Edit Category Name' : 'Confirm Category Change'}
        </Modal.Title>
      </Modal.Header>
      
      <Modal.Body>
        {error && <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>}

        {step === 'edit' ? (
          <>
            <Form>
              <Form.Group className="mb-3">
                <Form.Label>Current Category Name</Form.Label>
                <Form.Control
                  type="text"
                  value={category}
                  disabled
                  className="bg-light"
                />
              </Form.Group>
              
              <Form.Group className="mb-3">
                <Form.Label>New Category Name</Form.Label>
                <Form.Control
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Enter new category name"
                  disabled={loading}
                />
                <Form.Text className="text-muted">
                  This will update the category name everywhere in the dataset
                </Form.Text>
              </Form.Group>
            </Form>
          </>
        ) : (
          <>
            <Alert variant="info">
              <i className="bi bi-info-circle me-2"></i>
              Review the changes that will be applied:
            </Alert>

            <ListGroup className="mb-3">
              <ListGroup.Item>
                <div className="d-flex justify-content-between">
                  <strong>Category Name Change:</strong>
                  <span>
                    <Badge bg="secondary">{category}</Badge>
                    {' → '}
                    <Badge bg="primary">{newCategoryName}</Badge>
                  </span>
                </div>
              </ListGroup.Item>
              
              {validation && (
                <>
                  <ListGroup.Item>
                    <div className="d-flex justify-content-between">
                      <strong>Affected Users:</strong>
                      <Badge bg="warning" text="dark">
                        {validation.affected_users_count}
                      </Badge>
                    </div>
                  </ListGroup.Item>
                  
                  <ListGroup.Item>
                    <div className="d-flex justify-content-between">
                      <strong>Subcategories:</strong>
                      <span>{validation.subcategories?.length || 0}</span>
                    </div>
                  </ListGroup.Item>
                  
                  {validation.downloaded_users_count !== undefined && (
                    <ListGroup.Item>
                      <div className="d-flex justify-content-between">
                        <strong>Downloaded Users:</strong>
                        <Badge bg="success">
                          {validation.downloaded_users_count}
                        </Badge>
                      </div>
                    </ListGroup.Item>
                  )}
                </>
              )}
            </ListGroup>

            {validation?.warnings && validation.warnings.length > 0 && (
              <Alert variant="warning">
                <strong>Warnings:</strong>
                <ul className="mb-0 mt-2">
                  {validation.warnings.map((warning, idx) => (
                    <li key={idx}>{warning}</li>
                  ))}
                </ul>
              </Alert>
            )}

            <Alert variant="warning">
              <i className="bi bi-exclamation-triangle me-2"></i>
              <strong>Important:</strong> This action will:
              <ul className="mb-0 mt-2">
                <li>Update the category name in all user metadata</li>
                <li>Regenerate label mappings if they exist</li>
                <li>Update all affected batch files</li>
              </ul>
            </Alert>
          </>
        )}
      </Modal.Body>
      
      <Modal.Footer>
        {step === 'edit' ? (
          <>
            <Button variant="secondary" onClick={onHide} disabled={loading}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              onClick={handleValidate}
              disabled={loading || !newCategoryName.trim()}
            >
              {loading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Validating...
                </>
              ) : (
                'Validate Change'
              )}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={handleBack} disabled={loading}>
              Back
            </Button>
            <Button 
              variant="danger" 
              onClick={handleApplyChange}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Applying Changes...
                </>
              ) : (
                'Apply Changes'
              )}
            </Button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
};

export default EditCategoryModal;