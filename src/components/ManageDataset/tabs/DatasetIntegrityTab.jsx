import React, { useState } from 'react';
import {
  Card,
  Table,
  Badge,
  Button,
  Alert,
  Spinner,
  Accordion,
  Row,
  Col,
  Form,
  Modal,
  ListGroup
} from 'react-bootstrap';
import { datasetAPI } from '../../../services/api';
import { formatDateTime } from '../../../utils/dateFormatUtils';

const DatasetIntegrityTab = () => {
  const [loading, setLoading] = useState(false);
  const [integrityData, setIntegrityData] = useState(null);
  const [error, setError] = useState('');
  const [lastChecked, setLastChecked] = useState(null);
  const [selectedForDeletion, setSelectedForDeletion] = useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingUrls, setDeletingUrls] = useState([]);
  const [deleteProgress, setDeleteProgress] = useState({ current: 0, total: 0 });
  const [deleteResults, setDeleteResults] = useState({ success: [], failed: [] });
  const [successMessage, setSuccessMessage] = useState('');

  const checkIntegrity = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccessMessage('');

      const response = await datasetAPI.checkIntegrity();

      // Debug logging
      console.log('Integrity Check Response:', response);
      console.log('Response Data:', response.data);

      // Always set integrity data if we have data in response
      if (response.data) {
        console.log('Setting integrity data:', response.data);
        console.log('Has duplicates?', response.data?.has_duplicates);
        console.log('Duplicates array:', response.data?.duplicates);

        setIntegrityData(response.data);
        setLastChecked(new Date());
        setSelectedForDeletion({});

        // Set appropriate message
        if (response.data.has_duplicates) {
          setSuccessMessage(response.message || `Found ${response.data.duplicate_count} duplicate URL groups`);
        }
      } else if (!response.success) {
        setError(response.message || 'Failed to check dataset integrity');
      }
    } catch (err) {
      console.error('Error checking integrity:', err);
      setError(err.response?.data?.message || 'Failed to check dataset integrity. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getBadgeVariant = (downloaded) => {
    return downloaded ? 'success' : 'warning';
  };

  const getStatusColor = (hasDuplicates) => {
    return hasDuplicates ? 'danger' : 'success';
  };

  const toggleSelection = (normalizedUrl, rawUrl) => {
    setSelectedForDeletion(prev => {
      const groupSelections = prev[normalizedUrl] || [];
      const isSelected = groupSelections.includes(rawUrl);

      if (isSelected) {
        const updated = groupSelections.filter(url => url !== rawUrl);
        if (updated.length === 0) {
          const { [normalizedUrl]: removed, ...rest } = prev;
          return rest;
        }
        return { ...prev, [normalizedUrl]: updated };
      } else {
        return { ...prev, [normalizedUrl]: [...groupSelections, rawUrl] };
      }
    });
  };

  const selectAllInGroup = (normalizedUrl, entries) => {
    setSelectedForDeletion(prev => ({
      ...prev,
      [normalizedUrl]: entries.map(entry => entry.raw_url)
    }));
  };

  const deselectAllInGroup = (normalizedUrl) => {
    setSelectedForDeletion(prev => {
      const { [normalizedUrl]: removed, ...rest } = prev;
      return rest;
    });
  };

  const autoSelectDuplicates = () => {
    if (!integrityData || !integrityData.duplicates) return;

    const selections = {};

    integrityData.duplicates.forEach(duplicate => {
      // Sort entries: downloaded first, then by download date (newest first)
      const sortedEntries = [...duplicate.entries].sort((a, b) => {
        if (a.downloaded !== b.downloaded) {
          return b.downloaded ? 1 : -1;
        }
        if (a.downloaded && b.downloaded) {
          return new Date(b.downloaded_at) - new Date(a.downloaded_at);
        }
        return 0;
      });

      // Keep the first one (best candidate), mark rest for deletion
      const toDelete = sortedEntries.slice(1).map(entry => entry.raw_url);
      if (toDelete.length > 0) {
        selections[duplicate.normalized_url] = toDelete;
      }
    });

    setSelectedForDeletion(selections);
  };

  const getSelectedCount = () => {
    return Object.values(selectedForDeletion).reduce((sum, urls) => sum + urls.length, 0);
  };

  const handleDeleteSelected = () => {
    const urls = Object.values(selectedForDeletion).flat();
    if (urls.length === 0) {
      setError('No entries selected for deletion');
      return;
    }
    setDeletingUrls(urls);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (deletingUrls.length === 0) return;

    try {
      setDeleteProgress({ current: 0, total: deletingUrls.length });
      setDeleteResults({ success: [], failed: [] });

      const results = { success: [], failed: [] };

      for (let i = 0; i < deletingUrls.length; i++) {
        const url = deletingUrls[i];
        setDeleteProgress({ current: i + 1, total: deletingUrls.length });

        try {
          await datasetAPI.deleteUser(url);
          results.success.push(url);
        } catch (err) {
          console.error(`Failed to delete ${url}:`, err);
          results.failed.push({ url, error: err.response?.data?.message || 'Unknown error' });
        }
      }

      setDeleteResults(results);

      // If all successful, refresh integrity check
      if (results.failed.length === 0) {
        setTimeout(() => {
          setShowDeleteModal(false);
          setSuccessMessage(`Successfully removed ${results.success.length} duplicate ${results.success.length === 1 ? 'entry' : 'entries'}`);
          checkIntegrity();
        }, 2000);
      }
    } catch (err) {
      console.error('Error during deletion:', err);
      setError('An unexpected error occurred during deletion');
    }
  };

  const isSelected = (normalizedUrl, rawUrl) => {
    return selectedForDeletion[normalizedUrl]?.includes(rawUrl) || false;
  };

  const getRecommendedEntry = (entries) => {
    // Find the best entry to keep (downloaded, most recent)
    const sorted = [...entries].sort((a, b) => {
      if (a.downloaded !== b.downloaded) {
        return b.downloaded ? 1 : -1;
      }
      if (a.downloaded && b.downloaded) {
        return new Date(b.downloaded_at) - new Date(a.downloaded_at);
      }
      return 0;
    });
    return sorted[0]?.raw_url;
  };

  return (
    <div>
      <Card className="mb-4">
        <Card.Header>
          <h5 className="mb-0">
            <i className="bi bi-shield-check me-2"></i>
            Dataset Integrity Check
          </h5>
        </Card.Header>
        <Card.Body>
          <p className="text-muted">
            Check the dataset for integrity issues, specifically duplicate Instagram URLs with
            different formats (e.g., with/without trailing slashes, http vs https, www variations).
          </p>

          <div className="d-flex justify-content-between align-items-center">
            <div>
              {lastChecked && (
                <small className="text-muted">
                  Last checked: {formatDateTime(lastChecked.toISOString())}
                </small>
              )}
            </div>
            <Button
              variant="primary"
              onClick={checkIntegrity}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner
                    as="span"
                    animation="border"
                    size="sm"
                    role="status"
                    aria-hidden="true"
                    className="me-2"
                  />
                  Checking...
                </>
              ) : (
                <>
                  <i className="bi bi-search me-2"></i>
                  Check Integrity
                </>
              )}
            </Button>
          </div>
        </Card.Body>
      </Card>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      )}

      {successMessage && (
        <Alert variant="success" dismissible onClose={() => setSuccessMessage('')}>
          <i className="bi bi-check-circle me-2"></i>
          {successMessage}
        </Alert>
      )}

      {/* Debug: Show raw data */}
      {integrityData && (
        <Alert variant="info" className="mb-3">
          <strong>Debug Info:</strong>
          <pre className="mb-0 mt-2" style={{ fontSize: '0.75rem', maxHeight: '200px', overflow: 'auto' }}>
            {JSON.stringify(integrityData, null, 2)}
          </pre>
        </Alert>
      )}

      {integrityData && (
        <>
          {/* Summary Card */}
          <Card className="mb-4">
            <Card.Header className={`bg-${getStatusColor(integrityData.has_duplicates)}`}>
              <h5 className="mb-0 text-white">
                <i className={`bi bi-${integrityData.has_duplicates ? 'exclamation-triangle' : 'check-circle'} me-2`}></i>
                Integrity Status: {integrityData.has_duplicates ? 'Issues Found' : 'Clean'}
              </h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={4}>
                  <div className="text-center">
                    <h3 className={`text-${getStatusColor(integrityData.has_duplicates)}`}>
                      {integrityData.duplicate_count}
                    </h3>
                    <small className="text-muted">Duplicate URL Groups</small>
                  </div>
                </Col>
                <Col md={4}>
                  <div className="text-center">
                    <h3 className="text-warning">
                      {integrityData.total_affected_users}
                    </h3>
                    <small className="text-muted">Total Affected Entries</small>
                  </div>
                </Col>
                <Col md={4}>
                  <div className="text-center">
                    <h3 className={`text-${integrityData.has_duplicates ? 'danger' : 'success'}`}>
                      {integrityData.has_duplicates ? 'Action Required' : 'No Action Needed'}
                    </h3>
                    <small className="text-muted">Status</small>
                  </div>
                </Col>
              </Row>

              {!integrityData.has_duplicates && (
                <Alert variant="success" className="mt-3 mb-0">
                  <i className="bi bi-check-circle me-2"></i>
                  All Instagram URLs are unique. No integrity issues found.
                </Alert>
              )}
            </Card.Body>
          </Card>

          {/* Debug: Condition check */}
          <Alert variant="warning" className="mb-3">
            <strong>Condition Debug:</strong>
            <ul className="mb-0 mt-2" style={{ fontSize: '0.85rem' }}>
              <li>has_duplicates: {String(integrityData.has_duplicates)}</li>
              <li>duplicates exists: {String(!!integrityData.duplicates)}</li>
              <li>duplicates length: {integrityData.duplicates?.length || 0}</li>
              <li>Should show section: {String(integrityData.has_duplicates || (integrityData.duplicates && integrityData.duplicates.length > 0))}</li>
            </ul>
          </Alert>

          {/* Duplicate Details */}
          {(integrityData.has_duplicates || (integrityData.duplicates && integrityData.duplicates.length > 0)) && (
            <Card>
              <Card.Header>
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="bi bi-list-ul me-2"></i>
                    Duplicate Details & Resolution
                  </h5>
                  <div>
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={autoSelectDuplicates}
                      className="me-2"
                    >
                      <i className="bi bi-magic me-1"></i>
                      Auto-Select Duplicates
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={handleDeleteSelected}
                      disabled={getSelectedCount() === 0}
                    >
                      <i className="bi bi-trash me-1"></i>
                      Remove Selected ({getSelectedCount()})
                    </Button>
                  </div>
                </div>
              </Card.Header>
              <Card.Body>
                <Alert variant="info">
                  <strong>How to resolve duplicates:</strong>
                  <ul className="mb-0 mt-2">
                    <li>Use <strong>"Auto-Select Duplicates"</strong> to automatically select duplicates for removal (keeps the most recent downloaded entry)</li>
                    <li>Or manually check the boxes next to entries you want to remove</li>
                    <li><Badge bg="success">Recommended</Badge> entries are suggested to keep based on download status and date</li>
                  </ul>
                </Alert>

                <Accordion>
                  {integrityData.duplicates.map((duplicate, index) => {
                    const recommendedUrl = getRecommendedEntry(duplicate.entries);
                    const selectedInGroup = selectedForDeletion[duplicate.normalized_url] || [];

                    return (
                      <Accordion.Item eventKey={index.toString()} key={index}>
                        <Accordion.Header>
                          <div className="w-100 d-flex justify-content-between align-items-center pe-3">
                            <span>
                              <Badge bg="danger" className="me-2">{duplicate.count}</Badge>
                              <strong>{duplicate.normalized_url}</strong>
                            </span>
                            <small className="text-muted">
                              {selectedInGroup.length > 0 && (
                                <Badge bg="warning" className="me-2">
                                  {selectedInGroup.length} selected
                                </Badge>
                              )}
                              {duplicate.count} duplicate {duplicate.count === 1 ? 'entry' : 'entries'}
                            </small>
                          </div>
                        </Accordion.Header>
                        <Accordion.Body>
                          <div className="mb-3 d-flex gap-2">
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              onClick={() => selectAllInGroup(duplicate.normalized_url, duplicate.entries)}
                            >
                              Select All
                            </Button>
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              onClick={() => deselectAllInGroup(duplicate.normalized_url)}
                            >
                              Deselect All
                            </Button>
                          </div>

                          <Table responsive bordered hover size="sm">
                            <thead>
                              <tr>
                                <th style={{ width: '40px' }}>
                                  <Form.Check
                                    type="checkbox"
                                    checked={selectedInGroup.length === duplicate.entries.length}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        selectAllInGroup(duplicate.normalized_url, duplicate.entries);
                                      } else {
                                        deselectAllInGroup(duplicate.normalized_url);
                                      }
                                    }}
                                  />
                                </th>
                                <th>#</th>
                                <th>Original URL</th>
                                <th>Category</th>
                                <th>Subcategory</th>
                                <th>Downloaded</th>
                                <th>Batch ID</th>
                                <th>Downloaded At</th>
                              </tr>
                            </thead>
                            <tbody>
                              {duplicate.entries.map((entry, entryIndex) => {
                                const isRecommended = entry.raw_url === recommendedUrl;
                                const isChecked = isSelected(duplicate.normalized_url, entry.raw_url);

                                return (
                                  <tr
                                    key={entryIndex}
                                    className={isRecommended ? 'table-success' : ''}
                                  >
                                    <td>
                                      <Form.Check
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleSelection(duplicate.normalized_url, entry.raw_url)}
                                      />
                                    </td>
                                    <td>{entryIndex + 1}</td>
                                    <td>
                                      <div className="d-flex align-items-center gap-2">
                                        <code className="small">{entry.raw_url}</code>
                                        {isRecommended && (
                                          <Badge bg="success" className="small">
                                            <i className="bi bi-star-fill"></i> Recommended
                                          </Badge>
                                        )}
                                      </div>
                                    </td>
                                    <td>
                                      <Badge bg="primary">{entry.category}</Badge>
                                    </td>
                                    <td>
                                      <Badge bg="info">{entry.subcategory}</Badge>
                                    </td>
                                    <td>
                                      <Badge bg={getBadgeVariant(entry.downloaded)}>
                                        {entry.downloaded ? 'Yes' : 'No'}
                                      </Badge>
                                    </td>
                                    <td>
                                      <small className="text-muted">
                                        {entry.downloaded_batch_id || '-'}
                                      </small>
                                    </td>
                                    <td>
                                      <small className="text-muted">
                                        {entry.downloaded_at ? formatDateTime(entry.downloaded_at) : '-'}
                                      </small>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </Table>

                          <Alert variant="info" className="mb-0 mt-2">
                            <small>
                              <i className="bi bi-info-circle me-1"></i>
                              The <Badge bg="success" className="small">Recommended</Badge> entry is suggested to keep.
                              Select the checkboxes for entries you want to <strong>remove</strong>.
                            </small>
                          </Alert>
                        </Accordion.Body>
                      </Accordion.Item>
                    );
                  })}
                </Accordion>
              </Card.Body>
            </Card>
          )}
        </>
      )}

      {!integrityData && !loading && (
        <Alert variant="info">
          <i className="bi bi-info-circle me-2"></i>
          Click "Check Integrity" to scan the dataset for duplicate URLs and other integrity issues.
        </Alert>
      )}

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="bi bi-exclamation-triangle text-warning me-2"></i>
            Confirm Deletion
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {deleteProgress.total === 0 ? (
            <>
              <Alert variant="warning">
                <strong>Warning:</strong> You are about to permanently delete {deletingUrls.length}
                {deletingUrls.length === 1 ? ' entry' : ' entries'} from the dataset. This action cannot be undone.
              </Alert>

              <h6>Entries to be deleted:</h6>
              <ListGroup className="mb-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {deletingUrls.map((url, index) => (
                  <ListGroup.Item key={index}>
                    <code className="small">{url}</code>
                  </ListGroup.Item>
                ))}
              </ListGroup>

              <p className="mb-0">
                Are you sure you want to proceed with this deletion?
              </p>
            </>
          ) : (
            <>
              <h6>Deletion Progress</h6>
              <div className="mb-3">
                <div className="d-flex justify-content-between mb-2">
                  <span>Deleting entries...</span>
                  <span>{deleteProgress.current} / {deleteProgress.total}</span>
                </div>
                <div className="progress">
                  <div
                    className="progress-bar progress-bar-striped progress-bar-animated"
                    role="progressbar"
                    style={{ width: `${(deleteProgress.current / deleteProgress.total) * 100}%` }}
                  ></div>
                </div>
              </div>

              {deleteResults.success.length > 0 && (
                <Alert variant="success">
                  <strong>Successfully deleted:</strong> {deleteResults.success.length}
                  {deleteResults.success.length === 1 ? ' entry' : ' entries'}
                </Alert>
              )}

              {deleteResults.failed.length > 0 && (
                <Alert variant="danger">
                  <strong>Failed to delete:</strong>
                  <ListGroup className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                    {deleteResults.failed.map((item, index) => (
                      <ListGroup.Item key={index} variant="danger">
                        <div className="d-flex justify-content-between align-items-start">
                          <code className="small">{item.url}</code>
                          <small className="text-muted">{item.error}</small>
                        </div>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                </Alert>
              )}

              {deleteProgress.current === deleteProgress.total && deleteResults.failed.length === 0 && (
                <Alert variant="success">
                  <i className="bi bi-check-circle me-2"></i>
                  All entries have been successfully deleted. Refreshing integrity check...
                </Alert>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          {deleteProgress.total === 0 ? (
            <>
              <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={confirmDelete}>
                <i className="bi bi-trash me-1"></i>
                Yes, Delete {deletingUrls.length} {deletingUrls.length === 1 ? 'Entry' : 'Entries'}
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              onClick={() => setShowDeleteModal(false)}
              disabled={deleteProgress.current < deleteProgress.total}
            >
              {deleteProgress.current === deleteProgress.total ? 'Close' : 'Please wait...'}
            </Button>
          )}
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default DatasetIntegrityTab;
