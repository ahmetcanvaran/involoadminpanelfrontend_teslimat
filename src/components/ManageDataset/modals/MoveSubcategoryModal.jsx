import React, { useState, useEffect } from 'react';
import { Modal, Form, Button, Alert, Spinner, ListGroup, Badge, Row, Col } from 'react-bootstrap';
import { datasetAPI } from '../../../services/api';

const MoveSubcategoryModal = ({ 
  show, 
  onHide, 
  categoryStats,
  onSuccess
}) => {
  const [step, setStep] = useState('select'); // 'select' or 'validate'
  const [oldCategory, setOldCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validation, setValidation] = useState(null);

  // Get available categories from categoryStats
  const categories = categoryStats ? Object.keys(categoryStats.categories) : [];
  
  // Get subcategories for selected old category
  const availableSubcategories = oldCategory && categoryStats 
    ? categoryStats.categories[oldCategory] || []
    : [];

  useEffect(() => {
    if (show) {
      // Reset state when modal opens
      setStep('select');
      setOldCategory('');
      setSubcategory('');
      setNewCategory('');
      setError('');
      setValidation(null);
    }
  }, [show]);

  // Reset subcategory when old category changes
  useEffect(() => {
    setSubcategory('');
  }, [oldCategory]);

  const handleValidate = async () => {
    if (!oldCategory || !subcategory || !newCategory) {
      setError('Please select old category, subcategory, and new category');
      return;
    }

    if (oldCategory === newCategory) {
      setError('Old category and new category cannot be the same');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const validationResult = await datasetAPI.validateSubcategoryMovement(
        oldCategory,
        subcategory,
        newCategory
      );
      
      setValidation(validationResult);
      
      if (validationResult.valid) {
        setStep('validate');
      } else {
        setError(validationResult.errors?.join(', ') || 'Validation failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to validate subcategory movement');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyMovement = async () => {
    try {
      setLoading(true);
      setError('');
      
      const result = await datasetAPI.applySubcategoryMovement(
        oldCategory,
        subcategory,
        newCategory
      );
      
      if (result.success) {
        onSuccess(result);
        onHide();
      } else {
        setError(result.errors?.join(', ') || 'Failed to apply subcategory movement');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to apply subcategory movement');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep('select');
    setValidation(null);
  };

  const canValidate = oldCategory && subcategory && newCategory && oldCategory !== newCategory;

  return (
    <Modal show={show} onHide={onHide} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>
          {step === 'select' ? 'Move Subcategory' : 'Confirm Subcategory Movement'}
        </Modal.Title>
      </Modal.Header>
      
      <Modal.Body>
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {step === 'select' ? (
          <>
            <Alert variant="info">
              <i className="bi bi-info-circle me-2"></i>
              Select a subcategory to move from one category to another. This will update all users in that subcategory.
            </Alert>

            <Form>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>From Category</Form.Label>
                    <Form.Select
                      value={oldCategory}
                      onChange={(e) => setOldCategory(e.target.value)}
                      disabled={loading}
                    >
                      <option value="">Select category...</option>
                      {categories.map(category => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>To Category</Form.Label>
                    <Form.Select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      disabled={loading}
                    >
                      <option value="">Select category...</option>
                      {categories.map(category => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>

              <Form.Group className="mb-3">
                <Form.Label>Subcategory to Move</Form.Label>
                <Form.Select
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  disabled={loading || !oldCategory}
                >
                  <option value="">
                    {!oldCategory ? 'Select a category first...' : 'Select subcategory...'}
                  </option>
                  {availableSubcategories.map(subcat => (
                    <option key={subcat} value={subcat}>
                      {subcat}
                    </option>
                  ))}
                </Form.Select>
                <Form.Text className="text-muted">
                  Available subcategories will appear after selecting "From Category"
                </Form.Text>
              </Form.Group>

              {canValidate && (
                <Alert variant="warning">
                  <strong>Preview:</strong> Moving "{subcategory}" from "{oldCategory}" to "{newCategory}"
                </Alert>
              )}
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
                <div className="d-flex justify-content-between align-items-center">
                  <strong>Subcategory Movement:</strong>
                  <div>
                    <Badge bg="secondary">{oldCategory}</Badge>
                    <i className="bi bi-arrow-right mx-2"></i>
                    <Badge bg="primary">{newCategory}</Badge>
                  </div>
                </div>
                <div className="mt-2">
                  <strong>Subcategory:</strong> <Badge bg="success">{subcategory}</Badge>
                </div>
              </ListGroup.Item>
              
              {validation && (
                <ListGroup.Item>
                  <div className="d-flex justify-content-between">
                    <strong>Affected Users:</strong>
                    <Badge bg="warning" text="dark">
                      {validation.affected_users_count || 0}
                    </Badge>
                  </div>
                </ListGroup.Item>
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
                <li>Move all users from "{oldCategory}/{subcategory}" to "{newCategory}/{subcategory}"</li>
                <li>Update the category structure</li>
                <li>Update all affected metadata</li>
                <li>Regenerate label mappings if they exist</li>
              </ul>
            </Alert>
          </>
        )}
      </Modal.Body>
      
      <Modal.Footer>
        {step === 'select' ? (
          <>
            <Button variant="secondary" onClick={onHide} disabled={loading}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              onClick={handleValidate}
              disabled={loading || !canValidate}
            >
              {loading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Validating...
                </>
              ) : (
                'Validate Movement'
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
              onClick={handleApplyMovement}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Applying Movement...
                </>
              ) : (
                'Apply Movement'
              )}
            </Button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
};

export default MoveSubcategoryModal;