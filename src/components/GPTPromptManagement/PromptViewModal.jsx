import React from 'react';
import { Modal, Button, Badge, Alert } from 'react-bootstrap';

const PromptViewModal = ({ show, onHide, prompt, onActivate }) => {
  if (!prompt) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isActive = prompt.is_active === 1;

  return (
    <Modal show={show} onHide={onHide} size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          Prompt Version {prompt.version_number}
          {isActive && (
            <Badge bg="success" className="ms-2">
              <i className="bi bi-check-circle-fill me-1"></i>
              Active
            </Badge>
          )}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="mb-3">
          <h6>Details</h6>
          <table className="table table-sm">
            <tbody>
              <tr>
                <td style={{ width: '150px' }}><strong>Version Number:</strong></td>
                <td>{prompt.version_number}</td>
              </tr>
              <tr>
                <td><strong>Status:</strong></td>
                <td>
                  {isActive ? (
                    <Badge bg="success">Active</Badge>
                  ) : (
                    <Badge bg="secondary">Inactive</Badge>
                  )}
                </td>
              </tr>
              <tr>
                <td><strong>Model Target:</strong></td>
                <td><code>{prompt.model_target}</code></td>
              </tr>
              <tr>
                <td><strong>Created By:</strong></td>
                <td>{prompt.created_by}</td>
              </tr>
              <tr>
                <td><strong>Created At:</strong></td>
                <td>{formatDate(prompt.created_at)}</td>
              </tr>
              <tr>
                <td><strong>Prompt ID:</strong></td>
                <td><small className="font-monospace text-muted">{prompt.prompt_id}</small></td>
              </tr>
            </tbody>
          </table>
        </div>

        {prompt.description && (
          <div className="mb-3">
            <h6>Description</h6>
            <p className="bg-light p-3 rounded">{prompt.description}</p>
          </div>
        )}

        <div className="mb-3">
          <h6>Prompt Text</h6>
          <pre className="bg-dark text-light p-3 rounded" style={{
            maxHeight: '400px',
            overflow: 'auto',
            fontSize: '0.85rem',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word'
          }}>
            {prompt.prompt_text}
          </pre>
          <small className="text-muted">
            Length: {prompt.prompt_text ? prompt.prompt_text.length : 0} characters
          </small>
        </div>

        {!isActive && (
          <Alert variant="info">
            <i className="bi bi-info-circle me-2"></i>
            This version is not currently active. Click "Activate" to make it the live prompt.
          </Alert>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
        {!isActive && (
          <Button variant="success" onClick={onActivate}>
            <i className="bi bi-power me-2"></i>
            Activate This Version
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
};

export default PromptViewModal;
