import React, { useState, useRef, useEffect } from 'react';
import { 
  Card, 
  Alert, 
  Button, 
  Spinner, 
  Row, 
  Col, 
  ListGroup, 
  Badge,
  Form,
  ProgressBar,
  Table,
  Accordion,
  InputGroup
} from 'react-bootstrap';
import { analysisAPI, datasetAPI, temporaryUrlsAPI } from '../../../services/api';

const ExtendDatasetTab = ({ setMessage, onDatasetExtended }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [extending, setExtending] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [extensionResult, setExtensionResult] = useState(null);
  const [fullExtensionResponse, setFullExtensionResponse] = useState(null);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // Add Single User state
  const [singleUserForm, setSingleUserForm] = useState({
    ig_url: '',
    category: '',
    subcategory: ''
  });
  const [addingUser, setAddingUser] = useState(false);
  const [categories, setCategories] = useState({});
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const response = await temporaryUrlsAPI.getCategories();
      
      if (response.status === 'success') {
        setCategories(response.data.categories || {});
      } else {
        console.error('Failed to fetch categories:', response.message);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Handle drag events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Handle drop event
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  // Handle file input change
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelection(e.target.files[0]);
    }
  };

  // Validate and set file
  const handleFileSelection = (selectedFile) => {
    setError('');
    
    // Validate file type
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    const fileExtension = selectedFile.name.split('.').pop().toLowerCase();
    
    if (!validTypes.includes(selectedFile.type) && !['xls', 'xlsx'].includes(fileExtension)) {
      setError('Please upload a valid Excel file (.xlsx or .xls)');
      return;
    }
    
    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (selectedFile.size > maxSize) {
      setError('File size must be less than 50MB');
      return;
    }
    
    setFile(selectedFile);
    setAnalysisResult(null);
    setExtensionResult(null);
    setFullExtensionResponse(null);
  };

  // Handle file upload and analysis
  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }
    
    setUploading(true);
    setError('');
    setUploadProgress(0);
    
    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);
      
      const result = await analysisAPI.analyzeCleanData(file);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      setAnalysisResult(result);
      
      if (result.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: 'Excel file analyzed successfully!' 
        });
      } else {
        setError(result.message || 'Analysis failed');
      }
    } catch (err) {
      console.error('Error analyzing file:', err);
      const errorMessage = err.response?.data?.message || 'Failed to analyze Excel file';
      setError(errorMessage);
      setMessage({ 
        type: 'danger', 
        text: errorMessage 
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // Handle dataset extension
  const handleExtendDataset = async () => {
    if (!file) {
      setError('No file selected for extension');
      return;
    }

    setExtending(true);
    setError('');

    try {
      const result = await datasetAPI.extendWithExcel(file);
      
      if (result.status === 'success') {
        setExtensionResult(result.data);
        setFullExtensionResponse(result); // Store complete response
        
        // Show appropriate message based on whether there were errors
        if (result.data.statistics.total_errors === 0) {
          setMessage({ 
            type: 'success', 
            text: 'Dataset extended successfully with no errors!' 
          });
        } else {
          setMessage({ 
            type: 'warning', 
            text: `Dataset extended with ${result.data.statistics.total_errors} errors. Check the results for details.` 
          });
        }
        
        // Notify parent component to refresh data
        if (onDatasetExtended) {
          onDatasetExtended();
        }
      } else {
        setError(result.message || 'Failed to extend dataset');
      }
    } catch (err) {
      console.error('Error extending dataset:', err);
      const errorMessage = err.response?.data?.message || 'Failed to extend dataset';
      setError(errorMessage);
      setMessage({ 
        type: 'danger', 
        text: errorMessage 
      });
    } finally {
      setExtending(false);
    }
  };

  // Handle single user form change
  const handleSingleUserFormChange = (field, value) => {
    setSingleUserForm(prev => ({
      ...prev,
      [field]: value,
      // Reset subcategory when category changes
      ...(field === 'category' ? { subcategory: '' } : {})
    }));
  };

  // Validate Instagram URL format
  const validateInstagramUrl = (url) => {
    const patterns = [
      /^https?:\/\/(www\.)?instagram\.com\/[a-zA-Z0-9._]+\/?$/,
      /^https?:\/\/(www\.)?instagram\.com\/p\/[a-zA-Z0-9_-]+\/?$/,
      /^https?:\/\/(www\.)?instagram\.com\/reel\/[a-zA-Z0-9_-]+\/?$/
    ];
    return patterns.some(pattern => pattern.test(url));
  };

  // Handle add single user
  const handleAddSingleUser = async () => {
    const { ig_url, category, subcategory } = singleUserForm;
    
    // Validation
    if (!ig_url.trim()) {
      setMessage({ type: 'danger', text: 'Please enter an Instagram URL' });
      return;
    }
    
    if (!validateInstagramUrl(ig_url)) {
      setMessage({ type: 'danger', text: 'Please enter a valid Instagram URL' });
      return;
    }
    
    if (!category) {
      setMessage({ type: 'danger', text: 'Please select a category' });
      return;
    }
    
    if (!subcategory) {
      setMessage({ type: 'danger', text: 'Please select a subcategory' });
      return;
    }
    
    setAddingUser(true);
    
    try {
      await datasetAPI.addUser({
        ig_url: ig_url.trim(),
        category,
        subcategory
      });
      
      setMessage({ 
        type: 'success', 
        text: `User ${ig_url} added successfully to ${category}/${subcategory}!` 
      });
      
      // Reset form
      setSingleUserForm({
        ig_url: '',
        category: '',
        subcategory: ''
      });
      
      // Notify parent component to refresh data
      if (onDatasetExtended) {
        onDatasetExtended();
      }
    } catch (err) {
      console.error('Error adding user:', err);
      const errorMessage = err.response?.data?.message || 'Failed to add user';
      setMessage({ 
        type: 'danger', 
        text: errorMessage 
      });
    } finally {
      setAddingUser(false);
    }
  };

  // Reset form
  const handleReset = () => {
    setFile(null);
    setAnalysisResult(null);
    setExtensionResult(null);
    setFullExtensionResponse(null);
    setError('');
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Render extension results
  const renderExtensionResults = () => {
    if (!extensionResult) return null;

    const { statistics, not_added_users = [] } = extensionResult;
    const hasErrors = statistics.total_errors > 0;

    return (
      <Card className="extension-results-card mt-4" style={{ animation: 'slideInUp 0.5s ease-out' }}>
        <Card.Header className={`bg-${hasErrors ? 'warning' : 'success'} text-${hasErrors ? 'dark' : 'white'}`}>
          <h5 className="mb-0">
            <i className={`bi bi-${hasErrors ? 'exclamation-triangle' : 'check-circle'} me-2`}></i>
            Extension Results
          </h5>
        </Card.Header>
        <Card.Body>
          {/* Summary Cards */}
          <Row className="mb-4">
            <Col md={4}>
              <Card className="text-center border-0 bg-light">
                <Card.Body>
                  <h3 className="text-success">{statistics.sheets_processed?.length || 0}</h3>
                  <p className="mb-0">Sheets Processed</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="text-center border-0 bg-light">
                <Card.Body>
                  <h3 className="text-info">
                    {(statistics.sheets_processed?.reduce((acc, sheet) => {
                      // This is an approximation - actual user count would come from backend
                      return acc + 100; // Placeholder
                    }, 0) - statistics.total_errors) || 0}
                  </h3>
                  <p className="mb-0">Users Added</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="text-center border-0 bg-light">
                <Card.Body>
                  <h3 className={statistics.total_errors > 0 ? 'text-warning' : 'text-muted'}>
                    {statistics.total_errors}
                  </h3>
                  <p className="mb-0">Errors</p>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Success Message */}
          <Alert variant={hasErrors ? 'warning' : 'success'}>
            <i className="bi bi-info-circle me-2"></i>
            {extensionResult.message}
          </Alert>

          {/* Processed Sheets */}
          {statistics.sheets_processed && statistics.sheets_processed.length > 0 && (
            <div className="mb-4">
              <h6 className="mb-3">
                <i className="bi bi-file-earmark-check me-2"></i>
                Successfully Processed Sheets:
              </h6>
              <div className="d-flex flex-wrap gap-2">
                {statistics.sheets_processed.map((sheet, idx) => (
                  <Badge key={idx} bg="success" className="py-2 px-3">
                    <i className="bi bi-check me-1"></i>
                    {sheet}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Error Summary */}
          {hasErrors && statistics.error_summary && (
            <div className="mb-4">
              <h6 className="mb-3">
                <i className="bi bi-exclamation-triangle me-2 text-warning"></i>
                Error Summary:
              </h6>
              <ListGroup>
                {Object.entries(statistics.error_summary).map(([error, count], idx) => (
                  <ListGroup.Item key={idx} className="d-flex justify-content-between align-items-center">
                    <span className="text-danger">{error}</span>
                    <Badge bg="warning" text="dark" pill>{count}</Badge>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </div>
          )}

          {/* Detailed Error List */}
          {not_added_users.length > 0 && (
            <Accordion className="mt-4">
              <Accordion.Item eventKey="0">
                <Accordion.Header>
                  <i className="bi bi-list-ul me-2"></i>
                  View Detailed Error List ({not_added_users.length} users)
                </Accordion.Header>
                <Accordion.Body>
                  <div className="table-responsive">
                    <Table responsive striped hover size="sm">
                      <thead>
                        <tr>
                          <th>Sheet</th>
                          <th>Row</th>
                          <th>URL</th>
                          <th>Error</th>
                        </tr>
                      </thead>
                      <tbody>
                        {not_added_users.slice(0, 100).map((user, idx) => (
                          <tr key={idx}>
                            <td>
                              <Badge bg="secondary">{user.sheet}</Badge>
                            </td>
                            <td>{user.row_index}</td>
                            <td>
                              <small className="text-truncate" style={{ maxWidth: '200px', display: 'block' }}>
                                {user.url}
                              </small>
                            </td>
                            <td>
                              <small className="text-danger">{user.error}</small>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                    {not_added_users.length > 100 && (
                      <Alert variant="info" className="mt-2">
                        Showing first 100 errors. Total errors: {not_added_users.length}
                      </Alert>
                    )}
                  </div>
                </Accordion.Body>
              </Accordion.Item>
            </Accordion>
          )}

          {/* Action Buttons */}
          <div className="mt-4 d-flex gap-2 flex-wrap">
            <Button variant="primary" onClick={handleReset}>
              <i className="bi bi-plus-circle me-2"></i>
              Extend More Data
            </Button>
            <Button 
              variant="outline-secondary" 
              onClick={() => {
                // Download complete response as JSON
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
                const filename = `dataset_extension_results_${timestamp}.json`;
                
                // Use full response if available, otherwise use the result data
                const dataToDownload = fullExtensionResponse || { 
                  success: true, 
                  message: extensionResult.message,
                  data: extensionResult 
                };
                
                // Add metadata to the download
                const downloadData = {
                  ...dataToDownload,
                  metadata: {
                    download_timestamp: new Date().toISOString(),
                    original_filename: file?.name || 'unknown',
                    file_size: file?.size || 0,
                    extension_timestamp: new Date().toISOString()
                  }
                };
                
                const jsonData = JSON.stringify(downloadData, null, 2);
                const blob = new Blob([jsonData], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                
                const link = document.createElement("a");
                link.setAttribute("href", url);
                link.setAttribute("download", filename);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
                
                // Show success message
                setMessage({
                  type: 'info',
                  text: `JSON report downloaded successfully as ${filename}`
                });
              }}
              title="Download complete API response as JSON file"
            >
              <i className="bi bi-filetype-json me-2"></i>
              Download Full Report (JSON)
            </Button>
            {hasErrors && (
              <Button 
                variant="outline-warning" 
                onClick={() => {
                  // Create a CSV of errors for download
                  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
                  const filename = `dataset_extension_errors_${timestamp}.csv`;
                  
                  const csvContent = "data:text/csv;charset=utf-8," 
                    + "Sheet,Row,URL,Error\n"
                    + not_added_users.map(u => 
                        `"${u.sheet}",${u.row_index},"${u.url}","${u.error}"`
                      ).join("\n");
                  
                  const encodedUri = encodeURI(csvContent);
                  const link = document.createElement("a");
                  link.setAttribute("href", encodedUri);
                  link.setAttribute("download", filename);
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  
                  // Show success message
                  setMessage({
                    type: 'info',
                    text: `Error report downloaded successfully as ${filename}`
                  });
                }}
                title="Download error details as CSV file"
              >
                <i className="bi bi-file-earmark-csv me-2"></i>
                Download Error Report (CSV)
              </Button>
            )}
          </div>

          {/* Download Options Info */}
          <div className="mt-3">
            <small className="text-muted d-block">
              <i className="bi bi-info-circle me-1"></i>
              <strong>Download Options:</strong> 
              {' '}JSON report contains the complete API response including all metadata.
              {hasErrors && ' CSV report contains only the error details for easy review in Excel.'}
            </small>
          </div>
        </Card.Body>
      </Card>
    );
  };

  // Get subcategories for selected category
  const subcategories = singleUserForm.category ? categories[singleUserForm.category] || [] : [];

  return (
    <>
      {/* Add Single User Section */}
      <Card className="mb-4">
        <Card.Header>
          <h5 className="mb-0">
            <i className="bi bi-person-plus me-2"></i>
            Add Single User
          </h5>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={12} className="mb-3">
              <Form.Group>
                <Form.Label>Instagram URL <span className="text-danger">*</span></Form.Label>
                <InputGroup>
                  <InputGroup.Text>
                    <i className="bi bi-instagram"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="https://www.instagram.com/username"
                    value={singleUserForm.ig_url}
                    onChange={(e) => handleSingleUserFormChange('ig_url', e.target.value)}
                    disabled={addingUser}
                  />
                </InputGroup>
                <Form.Text className="text-muted">
                  Enter a valid Instagram profile, post, or reel URL
                </Form.Text>
              </Form.Group>
            </Col>
            
            <Col md={6} className="mb-3">
              <Form.Group>
                <Form.Label>Category <span className="text-danger">*</span></Form.Label>
                <Form.Select
                  value={singleUserForm.category}
                  onChange={(e) => handleSingleUserFormChange('category', e.target.value)}
                  disabled={addingUser || categoriesLoading}
                >
                  <option value="">Select a category</option>
                  {!categoriesLoading && Object.keys(categories).map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            
            <Col md={6} className="mb-3">
              <Form.Group>
                <Form.Label>Subcategory <span className="text-danger">*</span></Form.Label>
                <Form.Select
                  value={singleUserForm.subcategory}
                  onChange={(e) => handleSingleUserFormChange('subcategory', e.target.value)}
                  disabled={addingUser || !singleUserForm.category || categoriesLoading}
                >
                  <option value="">Select a subcategory</option>
                  {subcategories.map(subcategory => (
                    <option key={subcategory} value={subcategory}>
                      {subcategory}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
          
          <div className="d-flex gap-2">
            <Button 
              variant="primary" 
              onClick={handleAddSingleUser}
              disabled={addingUser || !singleUserForm.ig_url || !singleUserForm.category || !singleUserForm.subcategory}
            >
              {addingUser ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Adding User...
                </>
              ) : (
                <>
                  <i className="bi bi-plus-circle me-2"></i>
                  Add User
                </>
              )}
            </Button>
            
            <Button 
              variant="outline-secondary" 
              onClick={() => setSingleUserForm({ ig_url: '', category: '', subcategory: '' })}
              disabled={addingUser}
            >
              <i className="bi bi-x-circle me-2"></i>
              Clear
            </Button>
          </div>
        </Card.Body>
      </Card>

      {/* Divider */}
      <hr className="my-4" />

      {/* Upload Section */}
      {!extensionResult && (
        <Card className="mb-4">
          <Card.Header>
            <h5 className="mb-0">
              <i className="bi bi-upload me-2"></i>
              Upload Dataset Extension File
            </h5>
          </Card.Header>
          <Card.Body>
            <div 
              className={`upload-dropzone ${dragActive ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed #dee2e6',
                borderRadius: '0.5rem',
                padding: '3rem',
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: dragActive ? '#e9ecef' : (file ? '#f8f9fa' : 'transparent'),
                transition: 'all 0.3s ease'
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              
              <div>
                <i className="bi bi-file-earmark-excel" style={{ fontSize: '3rem', color: '#198754' }}></i>
                <h5 className="mt-3">
                  {file ? file.name : 'Drop Excel file here or click to browse'}
                </h5>
                {file ? (
                  <p className="text-muted mb-0">
                    Size: {formatFileSize(file.size)} | Type: {file.name.split('.').pop().toUpperCase()}
                  </p>
                ) : (
                  <p className="text-muted mb-0">
                    Supports .xlsx and .xls files (max 50MB)
                  </p>
                )}
              </div>
            </div>

            {error && (
              <Alert variant="danger" className="mt-3" dismissible onClose={() => setError('')}>
                <i className="bi bi-exclamation-triangle me-2"></i>
                {error}
              </Alert>
            )}

            {file && !analysisResult && (
              <div className="mt-3">
                {uploading && (
                  <ProgressBar 
                    now={uploadProgress} 
                    label={`${uploadProgress}%`}
                    animated
                    striped
                    className="mb-3"
                  />
                )}
                
                <div className="d-flex gap-2">
                  <Button 
                    variant="primary" 
                    onClick={handleUpload}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <>
                        <Spinner size="sm" className="me-2" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-search me-2"></i>
                        Analyze File
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline-secondary" 
                    onClick={handleReset}
                    disabled={uploading}
                  >
                    <i className="bi bi-x-circle me-2"></i>
                    Clear
                  </Button>
                </div>
              </div>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Analysis Results */}
      {analysisResult && !extensionResult && (
        <Card className="analysis-results-card">
          <Card.Header className={`bg-${analysisResult.status === 'success' ? 'success' : 'danger'} text-white`}>
            <h5 className="mb-0">
              <i className={`bi bi-${analysisResult.status === 'success' ? 'check-circle' : 'x-circle'} me-2`}></i>
              Analysis Results
            </h5>
          </Card.Header>
          <Card.Body>
            {analysisResult.status === 'success' ? (
              <>
                <Row className="mb-4">
                  <Col md={6}>
                    <Card className="border-0 bg-light">
                      <Card.Body>
                        <h6 className="text-muted mb-1">Filename</h6>
                        <p className="mb-0 fw-bold">{analysisResult.data?.filename}</p>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={6}>
                    <Card className="border-0 bg-light">
                      <Card.Body>
                        <h6 className="text-muted mb-1">Total Sheets</h6>
                        <p className="mb-0 fw-bold">{analysisResult.data?.sheet_count}</p>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>

                <h6 className="mb-3">Sheet Names Found:</h6>
                <ListGroup className="mb-4">
                  {analysisResult.data?.sheet_names?.map((sheetName, index) => (
                    <ListGroup.Item key={index} className="d-flex justify-content-between align-items-center">
                      <span>
                        <i className="bi bi-file-earmark-spreadsheet me-2 text-success"></i>
                        {sheetName}
                      </span>
                      <Badge bg="success">
                        <i className="bi bi-check me-1"></i>
                        Valid Category
                      </Badge>
                    </ListGroup.Item>
                  ))}
                </ListGroup>

                <Alert variant="success">
                  <i className="bi bi-check-circle me-2"></i>
                  <strong>Success!</strong> {analysisResult.data?.analysis_message}
                </Alert>

                <div className="d-flex justify-content-between align-items-center">
                  <Button variant="outline-primary" onClick={handleReset}>
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Analyze Another File
                  </Button>
                  <Button 
                    variant="success" 
                    size="lg"
                    onClick={handleExtendDataset}
                    disabled={extending}
                  >
                    {extending ? (
                      <>
                        <Spinner size="sm" className="me-2" />
                        Extending Dataset...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-cloud-upload me-2"></i>
                        Proceed with Extension
                      </>
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Alert variant="danger">
                  <i className="bi bi-exclamation-triangle me-2"></i>
                  <strong>Analysis Failed:</strong> {analysisResult.message}
                </Alert>
                
                {analysisResult.message?.includes('Invalid sheet name') && (
                  <Card className="border-warning">
                    <Card.Body>
                      <h6 className="text-warning">
                        <i className="bi bi-info-circle me-2"></i>
                        Sheet Name Requirements
                      </h6>
                      <p className="mb-0 text-muted">
                        Sheet names must match existing dataset categories. 
                        Please ensure your Excel file contains sheets with valid category names.
                      </p>
                    </Card.Body>
                  </Card>
                )}
                
                <Button variant="primary" onClick={handleReset} className="mt-3">
                  <i className="bi bi-arrow-left me-2"></i>
                  Try Again
                </Button>
              </>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Extension Results */}
      {extensionResult && renderExtensionResults()}

      {/* Loading overlay for extension process */}
      {extending && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
        >
          <Card style={{ minWidth: '300px' }}>
            <Card.Body className="text-center py-5">
              <Spinner animation="border" variant="primary" size="lg" className="mb-3" />
              <h5>Extending Dataset...</h5>
              <p className="text-muted mb-0">This may take a few moments</p>
              <p className="text-muted">Please do not close this window</p>
            </Card.Body>
          </Card>
        </div>
      )}

      {/* Instructions Card - Only show when no results */}
      {!extensionResult && (
        <Card className="mt-4">
          <Card.Header>
            <h6 className="mb-0">
              <i className="bi bi-info-circle me-2"></i>
              Instructions
            </h6>
          </Card.Header>
          <Card.Body>
            <h6 className="mb-3">Add Single User:</h6>
            <ol className="mb-4">
              <li>Enter a valid Instagram profile, post, or reel URL</li>
              <li>Select the appropriate category and subcategory</li>
              <li>Click "Add User" to add the user to the dataset</li>
            </ol>
            
            <h6 className="mb-3">Bulk Extension via Excel:</h6>
            <ol className="mb-0">
              <li>Prepare your Excel file with sheets named after valid dataset categories</li>
              <li>Each sheet should contain user data for that specific category</li>
              <li>Upload the file using the dropzone above</li>
              <li>The system will validate sheet names against existing categories</li>
              <li>If validation passes, you can proceed with the dataset extension</li>
            </ol>
          </Card.Body>
        </Card>
      )}
    </>
  );
};

export default ExtendDatasetTab;