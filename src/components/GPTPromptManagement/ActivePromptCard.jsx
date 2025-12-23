import React, { useState } from 'react';
import { Card, Badge, Button, Collapse } from 'react-bootstrap';

const ActivePromptCard = ({ prompt, onViewDetails, onTest }) => {
  const [expanded, setExpanded] = useState(false);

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

  const getPreviewText = (text, maxLength = 200) => {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  return (
    <Card className="mb-4 border-success">
      <Card.Header className="bg-success text-white d-flex justify-content-between align-items-center">
        <div>
          <i className="bi bi-check-circle-fill me-2"></i>
          <strong>Active Prompt</strong>
          <Badge bg="light" text="dark" className="ms-2">
            Version {prompt.version_number}
          </Badge>
        </div>
        <div>
          <Button
            variant="light"
            size="sm"
            className="me-2"
            onClick={onTest}
          >
            <i className="bi bi-flask me-1"></i>
            Test
          </Button>
          <Button
            variant="outline-light"
            size="sm"
            onClick={onViewDetails}
          >
            <i className="bi bi-eye me-1"></i>
            View Full
          </Button>
        </div>
      </Card.Header>
      <Card.Body>
        <div className="mb-3">
          <small className="text-muted">
            <i className="bi bi-person me-1"></i>
            Created by: {prompt.created_by} |
            <i className="bi bi-calendar ms-2 me-1"></i>
            {formatDate(prompt.created_at)} |
            <i className="bi bi-cpu ms-2 me-1"></i>
            {prompt.model_target}
          </small>
        </div>

        {prompt.description && (
          <div className="mb-3">
            <strong>Description:</strong>
            <p className="mb-0 mt-1">{prompt.description}</p>
          </div>
        )}

        <div>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong>Prompt Text:</strong>
            <Button
              variant="link"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
            >
              {expanded ? (
                <>
                  <i className="bi bi-chevron-up me-1"></i>
                  Collapse
                </>
              ) : (
                <>
                  <i className="bi bi-chevron-down me-1"></i>
                  Expand
                </>
              )}
            </Button>
          </div>

          <Collapse in={expanded}>
            <div>
              <pre className="bg-light p-3 rounded" style={{
                maxHeight: '400px',
                overflow: 'auto',
                fontSize: '0.85rem',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}>
                {prompt.prompt_text}
              </pre>
            </div>
          </Collapse>

          {!expanded && (
            <div className="bg-light p-3 rounded">
              <small className="text-muted font-monospace">
                {getPreviewText(prompt.prompt_text)}
              </small>
            </div>
          )}
        </div>

        <div className="mt-3">
          <small className="text-muted">
            <i className="bi bi-info-circle me-1"></i>
            This prompt is currently being used for all insight generation requests.
          </small>
        </div>
      </Card.Body>
    </Card>
  );
};

export default ActivePromptCard;
