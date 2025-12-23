import React from 'react';
import { Table, Badge, Button, ButtonGroup } from 'react-bootstrap';

const VersionHistoryTable = ({ versions, total, onViewDetails, onActivate, onTest }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPreviewText = (text, maxLength = 100) => {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  if (!versions || versions.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-inbox" style={{ fontSize: '3rem', color: '#ccc' }}></i>
        <p className="text-muted mt-3">No prompt versions found</p>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0">
          <i className="bi bi-clock-history me-2"></i>
          Version History
        </h5>
        <Badge bg="secondary">{total} version{total !== 1 ? 's' : ''}</Badge>
      </div>

      <div className="table-responsive">
        <Table responsive striped hover>
          <thead>
            <tr>
              <th style={{ width: '80px' }}>Version</th>
              <th style={{ width: '100px' }}>Status</th>
              <th>Description</th>
              <th style={{ width: '120px' }}>Model</th>
              <th style={{ width: '150px' }}>Created</th>
              <th style={{ width: '200px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {versions.map((version) => (
              <tr key={version.prompt_id}>
                <td>
                  <Badge bg="primary" pill>
                    v{version.version_number}
                  </Badge>
                </td>
                <td>
                  {version.is_active === 1 ? (
                    <Badge bg="success">
                      <i className="bi bi-check-circle-fill me-1"></i>
                      Active
                    </Badge>
                  ) : (
                    <Badge bg="secondary">
                      <i className="bi bi-circle me-1"></i>
                      Inactive
                    </Badge>
                  )}
                </td>
                <td>
                  <div>
                    {version.description || <em className="text-muted">No description</em>}
                  </div>
                  {version.prompt_text_preview && (
                    <small className="text-muted font-monospace d-block mt-1">
                      {getPreviewText(version.prompt_text_preview)}
                    </small>
                  )}
                </td>
                <td>
                  <small className="font-monospace">{version.model_target}</small>
                </td>
                <td>
                  <small className="text-muted">
                    {formatDate(version.created_at)}
                  </small>
                </td>
                <td>
                  <ButtonGroup size="sm">
                    <Button
                      variant="outline-primary"
                      onClick={() => onViewDetails(version.prompt_id)}
                      title="View full prompt"
                    >
                      <i className="bi bi-eye"></i>
                    </Button>
                    <Button
                      variant="outline-info"
                      onClick={() => onTest(version)}
                      title="Test prompt"
                    >
                      <i className="bi bi-flask"></i>
                    </Button>
                    {version.is_active !== 1 && (
                      <Button
                        variant="outline-success"
                        onClick={() => onActivate(version)}
                        title="Activate this version"
                      >
                        <i className="bi bi-power"></i>
                      </Button>
                    )}
                  </ButtonGroup>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
};

export default VersionHistoryTable;
