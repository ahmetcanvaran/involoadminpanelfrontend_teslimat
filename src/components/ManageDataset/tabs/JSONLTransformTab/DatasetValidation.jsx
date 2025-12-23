import React from 'react';
import { Card, Row, Col, Badge, Alert, Table, ProgressBar } from 'react-bootstrap';
import { FaCheckCircle, FaExclamationTriangle, FaTimesCircle, FaInfoCircle } from 'react-icons/fa';

const DatasetValidation = ({ validationResult, selectedDataset }) => {
  if (!validationResult) {
    return (
      <Alert variant="info">
        <FaInfoCircle /> No validation results available. Select a dataset to validate.
      </Alert>
    );
  }

  const { valid, validation_results, errors, warnings, files_checked, dataset_dir, timestamp } = validationResult;

  const getSplitPercentage = (split) => {
    if (!validation_results || !validation_results[split]) return 0;
    const total = Object.values(validation_results).reduce((sum, s) => sum + (s.num_chunks || 0), 0);
    return total > 0 ? Math.round((validation_results[split].num_chunks / total) * 100) : 0;
  };

  const renderSplitCard = (splitName, splitData) => {
    if (!splitData) return null;

    const percentage = getSplitPercentage(splitName);
    const variantMap = {
      train: 'primary',
      val: 'warning',
      test: 'success'
    };

    return (
      <Col md={4} key={splitName}>
        <Card className="mb-3">
          <Card.Header className={`bg-${variantMap[splitName]} text-white`}>
            <h6 className="mb-0">{splitName.toUpperCase()} Split</h6>
          </Card.Header>
          <Card.Body>
            <div className="mb-3">
              <div className="d-flex justify-content-between mb-1">
                <span>Chunks</span>
                <strong>{splitData.num_chunks || 0}</strong>
              </div>
              <ProgressBar 
                now={percentage} 
                variant={variantMap[splitName]}
                label={`${percentage}%`}
              />
            </div>
            
            <div className="mb-2">
              <small className="text-muted">Users:</small>
              <Badge bg="secondary" className="ms-2">{splitData.num_users || 0}</Badge>
            </div>

            {splitData.categories && splitData.categories.length > 0 && (
              <div>
                <small className="text-muted">Categories:</small>
                <div className="mt-1">
                  {splitData.categories.map(cat => (
                    <Badge key={cat} bg="info" className="me-1 mb-1">{cat}</Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3">
              {splitData.valid ? (
                <Badge bg="success">
                  <FaCheckCircle /> Valid
                </Badge>
              ) : (
                <Badge bg="danger">
                  <FaTimesCircle /> Invalid
                </Badge>
              )}
            </div>
          </Card.Body>
        </Card>
      </Col>
    );
  };

  const getTotalStats = () => {
    if (!validation_results) return { chunks: 0, users: 0, categories: new Set() };
    
    let totalChunks = 0;
    let totalUsers = 0;
    const allCategories = new Set();

    Object.values(validation_results).forEach(split => {
      totalChunks += split.num_chunks || 0;
      totalUsers += split.num_users || 0;
      if (split.categories) {
        split.categories.forEach(cat => allCategories.add(cat));
      }
    });

    return {
      chunks: totalChunks,
      users: totalUsers,
      categories: Array.from(allCategories)
    };
  };

  const totalStats = getTotalStats();

  return (
    <div>
      {/* Header */}
      <Row className="mb-4">
        <Col>
          <h4>Dataset Validation Results</h4>
          {selectedDataset && (
            <p className="text-muted">
              Dataset: <strong>{selectedDataset.timestamp || timestamp}</strong>
            </p>
          )}
        </Col>
        <Col xs="auto">
          {valid ? (
            <Badge bg="success" className="p-2">
              <FaCheckCircle /> Dataset Valid
            </Badge>
          ) : (
            <Badge bg="danger" className="p-2">
              <FaTimesCircle /> Dataset Invalid
            </Badge>
          )}
        </Col>
      </Row>

      {/* Overall Statistics */}
      <Card className="mb-4">
        <Card.Header>
          <h5>Overall Statistics</h5>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={3}>
              <div className="text-center">
                <h3>{totalStats.chunks}</h3>
                <p className="text-muted">Total Chunks</p>
              </div>
            </Col>
            <Col md={3}>
              <div className="text-center">
                <h3>{totalStats.users}</h3>
                <p className="text-muted">Total Users</p>
              </div>
            </Col>
            <Col md={3}>
              <div className="text-center">
                <h3>{totalStats.categories.length}</h3>
                <p className="text-muted">Categories</p>
              </div>
            </Col>
            <Col md={3}>
              <div className="text-center">
                <h3>{files_checked?.length || 0}</h3>
                <p className="text-muted">Files Validated</p>
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Split Details */}
      <h5 className="mb-3">Data Split Distribution</h5>
      <Row>
        {validation_results?.train && renderSplitCard('train', validation_results.train)}
        {validation_results?.val && renderSplitCard('val', validation_results.val)}
        {validation_results?.test && renderSplitCard('test', validation_results.test)}
      </Row>

      {/* Errors and Warnings */}
      {(errors?.length > 0 || warnings?.length > 0) && (
        <Row className="mt-4">
          {errors?.length > 0 && (
            <Col md={6}>
              <Card border="danger">
                <Card.Header className="bg-danger text-white">
                  <FaTimesCircle /> Errors ({errors.length})
                </Card.Header>
                <Card.Body>
                  <ul className="mb-0">
                    {errors.map((error, idx) => (
                      <li key={idx} className="text-danger">{error}</li>
                    ))}
                  </ul>
                </Card.Body>
              </Card>
            </Col>
          )}
          
          {warnings?.length > 0 && (
            <Col md={6}>
              <Card border="warning">
                <Card.Header className="bg-warning">
                  <FaExclamationTriangle /> Warnings ({warnings.length})
                </Card.Header>
                <Card.Body>
                  <ul className="mb-0">
                    {warnings.map((warning, idx) => (
                      <li key={idx} className="text-warning">{warning}</li>
                    ))}
                  </ul>
                </Card.Body>
              </Card>
            </Col>
          )}
        </Row>
      )}

      {/* Files Checked */}
      {files_checked?.length > 0 && (
        <Card className="mt-4">
          <Card.Header>
            <h6>Files Validated</h6>
          </Card.Header>
          <Card.Body>
            <Table responsive striped bordered hover size="sm">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Split</th>
                </tr>
              </thead>
              <tbody>
                {files_checked.map((file, idx) => {
                  const split = file.includes('train') ? 'train' : 
                               file.includes('val') ? 'val' : 
                               file.includes('test') ? 'test' : 'unknown';
                  return (
                    <tr key={idx}>
                      <td><code>{file}</code></td>
                      <td>
                        <Badge bg={split === 'train' ? 'primary' : split === 'val' ? 'warning' : 'success'}>
                          {split}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      )}

      {/* Dataset Path */}
      {dataset_dir && (
        <Alert variant="info" className="mt-4">
          <FaInfoCircle /> Dataset Directory: <code>{dataset_dir}</code>
        </Alert>
      )}
    </div>
  );
};

export default DatasetValidation;