import React from 'react';
import { Modal, Button, Alert, Badge } from 'react-bootstrap';

const ActivateConfirmationModal = ({ show, onHide, prompt, onConfirm }) => {
  if (!prompt) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <i className="bi bi-exclamation-triangle-fill text-warning me-2"></i>
          Confirm Activation
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Alert variant="warning">
          <i className="bi bi-info-circle me-2"></i>
          <strong>Important:</strong> This action will affect the live system.
          All future insight generation requests will use this prompt version.
        </Alert>

        <div className="mb-3">
          <h6>You are about to activate:</h6>
          <div className="bg-light p-3 rounded">
            <div className="mb-2">
              <strong>Version:</strong>{' '}
              <Badge bg="primary" pill>v{prompt.version_number}</Badge>
            </div>
            <div className="mb-2">
              <strong>Model:</strong> <code>{prompt.model_target}</code>
            </div>
            {prompt.description && (
              <div className="mb-2">
                <strong>Description:</strong> {prompt.description}
              </div>
            )}
            <div className="mb-0">
              <strong>Created:</strong>{' '}
              <small className="text-muted">{formatDate(prompt.created_at)}</small>
            </div>
          </div>
        </div>

        <Alert variant="info" className="mb-0">
          <small>
            <i className="bi bi-lightbulb me-1"></i>
            <strong>Tip:</strong> Make sure you have tested this prompt before activating it.
            You can always rollback by activating a previous version.
          </small>
        </Alert>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Cancel
        </Button>
        <Button variant="success" onClick={onConfirm}>
          <i className="bi bi-power me-2"></i>
          Yes, Activate Version {prompt.version_number}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ActivateConfirmationModal;
