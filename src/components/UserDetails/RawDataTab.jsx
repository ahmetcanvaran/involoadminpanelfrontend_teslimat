import React, { useState } from 'react';
import { Card, Button, Form, Dropdown, Alert } from 'react-bootstrap';

const RawDataTab = ({ userData }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState(new Set());

  const handleCopyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(userData, null, 2));
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const convertToYAML = (obj, indent = 0) => {
    let yaml = '';
    const indentStr = '  '.repeat(indent);
    
    for (const [key, value] of Object.entries(obj)) {
      if (value === null || value === undefined) {
        yaml += `${indentStr}${key}: null\n`;
      } else if (typeof value === 'object' && !Array.isArray(value)) {
        yaml += `${indentStr}${key}:\n${convertToYAML(value, indent + 1)}`;
      } else if (Array.isArray(value)) {
        yaml += `${indentStr}${key}:\n`;
        value.forEach(item => {
          if (typeof item === 'object') {
            yaml += `${indentStr}- \n${convertToYAML(item, indent + 2)}`;
          } else {
            yaml += `${indentStr}  - ${item}\n`;
          }
        });
      } else {
        yaml += `${indentStr}${key}: ${value}\n`;
      }
    }
    return yaml;
  };

  const convertToXML = (obj, rootName = 'root') => {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<${rootName}>\n`;
    
    const buildXML = (data, indent = 1) => {
      const indentStr = '  '.repeat(indent);
      let result = '';
      
      for (const [key, value] of Object.entries(data)) {
        const sanitizedKey = key.replace(/[^a-zA-Z0-9_]/g, '_');
        
        if (value === null || value === undefined) {
          result += `${indentStr}<${sanitizedKey} />\n`;
        } else if (typeof value === 'object' && !Array.isArray(value)) {
          result += `${indentStr}<${sanitizedKey}>\n${buildXML(value, indent + 1)}${indentStr}</${sanitizedKey}>\n`;
        } else if (Array.isArray(value)) {
          value.forEach(item => {
            if (typeof item === 'object') {
              result += `${indentStr}<${sanitizedKey}>\n${buildXML(item, indent + 1)}${indentStr}</${sanitizedKey}>\n`;
            } else {
              result += `${indentStr}<${sanitizedKey}>${item}</${sanitizedKey}>\n`;
            }
          });
        } else {
          result += `${indentStr}<${sanitizedKey}>${value}</${sanitizedKey}>\n`;
        }
      }
      return result;
    };
    
    xml += buildXML(obj);
    xml += `</${rootName}>`;
    return xml;
  };

  const handleExport = (format) => {
    let data, mimeType;
    
    switch (format) {
      case 'json':
        data = JSON.stringify(userData, null, 2);
        mimeType = 'application/json';
        break;
      case 'yaml':
        data = convertToYAML(userData);
        mimeType = 'application/x-yaml';
        break;
      case 'xml':
        data = convertToXML(userData, 'userData');
        mimeType = 'application/xml';
        break;
      default:
        data = JSON.stringify(userData, null, 2);
        mimeType = 'application/json';
    }
    
    const blob = new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user_data_${userData.ig_url || 'export'}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const highlightSearch = (text) => {
    if (!searchTerm) return text;
    
    const parts = text.toString().split(new RegExp(`(${searchTerm})`, 'gi'));
    return parts.map((part, index) => 
      part.toLowerCase() === searchTerm.toLowerCase() 
        ? <mark key={index} style={{ backgroundColor: 'yellow' }}>{part}</mark>
        : part
    );
  };

  const renderJSON = (data, path = '', indent = 0) => {
    if (data === null || data === undefined) {
      return <span style={{ color: '#999' }}>null</span>;
    }

    if (typeof data !== 'object') {
      const text = JSON.stringify(data);
      return <span style={{ color: typeof data === 'string' ? '#0a0' : '#00a' }}>
        {highlightSearch(text)}
      </span>;
    }

    const isExpanded = expandedPaths.has(path) || indent < 2;
    const indentStyle = { marginLeft: `${indent * 20}px` };

    if (Array.isArray(data)) {
      return (
        <div style={indentStyle}>
          <span 
            onClick={() => toggleExpand(path)}
            style={{ cursor: 'pointer', userSelect: 'none' }}
          >
            {isExpanded ? '▼' : '▶'} [{data.length} items]
          </span>
          {isExpanded && (
            <div>
              {data.map((item, index) => (
                <div key={index}>
                  <span style={{ color: '#999' }}>[{index}]:</span> {renderJSON(item, `${path}[${index}]`, indent + 1)}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    const keys = Object.keys(data);
    return (
      <div style={indentStyle}>
        <span 
          onClick={() => toggleExpand(path)}
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          {isExpanded ? '▼' : '▶'} {`{ ${keys.length} keys }`}
        </span>
        {isExpanded && (
          <div>
            {keys.map(key => {
              const value = data[key];
              const keyPath = path ? `${path}.${key}` : key;
              const keyStr = JSON.stringify(key).slice(1, -1);
              
              return (
                <div key={key} style={{ marginTop: '2px' }}>
                  <span style={{ color: '#a0a' }}>"{highlightSearch(keyStr)}"</span>
                  <span>: </span>
                  {renderJSON(value, keyPath, indent + 1)}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const toggleExpand = (path) => {
    const newExpanded = new Set(expandedPaths);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedPaths(newExpanded);
  };

  const expandAll = () => {
    const allPaths = new Set();
    const traverse = (obj, path = '') => {
      if (obj && typeof obj === 'object') {
        allPaths.add(path);
        if (Array.isArray(obj)) {
          obj.forEach((item, index) => traverse(item, `${path}[${index}]`));
        } else {
          Object.keys(obj).forEach(key => {
            const keyPath = path ? `${path}.${key}` : key;
            traverse(obj[key], keyPath);
          });
        }
      }
    };
    traverse(userData);
    setExpandedPaths(allPaths);
  };

  const collapseAll = () => {
    setExpandedPaths(new Set());
  };

  return (
    <Card>
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Raw Data</h5>
          <div className="d-flex gap-2">
            <Form.Control
              size="sm"
              placeholder="Search in data..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '200px' }}
            />
            <Button size="sm" variant="outline-secondary" onClick={expandAll}>
              Expand All
            </Button>
            <Button size="sm" variant="outline-secondary" onClick={collapseAll}>
              Collapse All
            </Button>
            <Button 
              size="sm" 
              variant={copySuccess ? "success" : "outline-primary"} 
              onClick={handleCopyToClipboard}
            >
              {copySuccess ? '✓ Copied!' : 'Copy'}
            </Button>
            <Dropdown>
              <Dropdown.Toggle size="sm" variant="outline-secondary">
                Export
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={() => handleExport('json')}>
                  <i className="bi bi-file-code me-2"></i>JSON
                </Dropdown.Item>
                <Dropdown.Item onClick={() => handleExport('yaml')}>
                  <i className="bi bi-file-text me-2"></i>YAML
                </Dropdown.Item>
                <Dropdown.Item onClick={() => handleExport('xml')}>
                  <i className="bi bi-file-earmark-code me-2"></i>XML
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </div>
      </Card.Header>
      <Card.Body>
        {userData ? (
          <div style={{ 
            fontFamily: 'Consolas, Monaco, "Courier New", monospace',
            fontSize: '13px',
            lineHeight: '1.5',
            backgroundColor: '#f8f9fa',
            padding: '15px',
            borderRadius: '5px',
            maxHeight: '600px',
            overflowY: 'auto'
          }}>
            {renderJSON(userData)}
          </div>
        ) : (
          <Alert variant="info">
            <i className="bi bi-info-circle me-2"></i>
            No data available to display
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
};

export default RawDataTab;