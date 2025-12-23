import React, { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { userAPI } from '../../services/api';

const AdjustPerformanceModal = ({ show, onHide, labeler, onSuccess }) => {
  const [formData, setFormData] = useState({
    adjustment_type: 'approved',
    count: 1,
    reason: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await userAPI.adjustLabelerPerformance(labeler.user_id, formData);
      
      // Reset form
      setFormData({
        adjustment_type: 'approved',
        count: 1,
        reason: ''
      });
      
      // Notify parent
      onSuccess(response);
      onHide();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to adjust performance');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'count' ? parseInt(value) || 1 : value
    }));
  };

  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>Adjust Performance for {labeler?.username}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          
          <Form.Group className="mb-3">
            <Form.Label>Adjustment Type</Form.Label>
            <Form.Select
              name="adjustment_type"
              value={formData.adjustment_type}
              onChange={handleChange}
              disabled={submitting}
            >
              <option value="approved">Add Approved Submissions</option>
              <option value="rejected">Add Rejected Submissions</option>
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Number of Submissions</Form.Label>
            <Form.Control
              type="number"
              name="count"
              value={formData.count}
              onChange={handleChange}
              min="1"
              max="100"
              required
              disabled={submitting}
            />
            <Form.Text className="text-muted">
              Add between 1 and 100 submissions
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Reason for Adjustment <span className="text-danger">*</span></Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              placeholder="Explain why this manual adjustment is needed..."
              required
              minLength={5}
              maxLength={200}
              disabled={submitting}
            />
            <Form.Text className="text-muted">
              This reason will be logged for audit purposes
            </Form.Text>
          </Form.Group>

          <Alert variant="warning">
            <i className="bi bi-exclamation-triangle me-2"></i>
            <strong>Note:</strong> This action will permanently modify the labeler's statistics.
            Make sure this adjustment is justified and documented.
          </Alert>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="primary" 
            disabled={submitting || !formData.reason.trim() || formData.reason.length < 5}
          >
            {submitting ? (
              <>
                <Spinner size="sm" className="me-2" />
                Adjusting...
              </>
            ) : (
              'Apply Adjustment'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default AdjustPerformanceModal;