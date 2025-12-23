import React, { useState, useEffect } from 'react';
import { Container, Alert, Spinner, Tabs, Tab } from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { datasetAPI } from '../services/api';

// Import tab components
import DatasetDetailsTab from '../components/ManageDataset/tabs/DatasetDetailsTab';
import MetadataTab from '../components/ManageDataset/tabs/MetadataTab';
import UsersTab from '../components/ManageDataset/tabs/UsersTab';
import BatchesTab from '../components/ManageDataset/tabs/BatchesTab';
import LabelMappingsTab from '../components/ManageDataset/tabs/LabelMappingsTab';
import ExtendDatasetTab from '../components/ManageDataset/tabs/ExtendDatasetTab';
import DownloadTab from '../components/ManageDataset/tabs/DownloadTab';
import ChunkedTokensTab from '../components/ManageDataset/tabs/ChunkedTokensTab';
import JSONLTransformTab from '../components/ManageDataset/tabs/JSONLTransformTab';
import CombinedAnalysisTab from '../components/ManageDataset/tabs/CombinedAnalysisTab';
import DatasetIntegrityTab from '../components/ManageDataset/tabs/DatasetIntegrityTab';

const ManageDataset = () => {
  // Core state
  const [activeTab, setActiveTab] = useState('details');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Shared data state
  const [categoryStats, setCategoryStats] = useState(null);
  const [labelMappings, setLabelMappings] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [metadataDetails, setMetadataDetails] = useState(null);
  const [metadataFetched, setMetadataFetched] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch categories
      const categoriesResponse = await datasetAPI.getCategories();
      setCategoryStats(categoriesResponse);
      
      // Fetch metadata details
      const metadataDetailsResponse = await datasetAPI.getMetadataDetails();
      setMetadataDetails(metadataDetailsResponse);
      
      // Try to fetch existing label mappings
      try {
        const labelResponse = await datasetAPI.getLabelMappings();
        setLabelMappings(labelResponse.labels);
      } catch (err) {
        console.log("No existing label mappings found, will generate new ones", err);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load dataset information');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    if (metadataFetched) return;
    
    try {
      const metadataResponse = await datasetAPI.getMetadata();
      setMetadata(metadataResponse);
      setMetadataFetched(true);
    } catch (err) {
      console.error('Error fetching metadata:', err);
      setError('Failed to load metadata');
    }
  };

  const handleTabSelect = (key) => {
    setActiveTab(key);
    if ((key === 'metadata' || key === 'download') && !metadataFetched) {
      fetchMetadata();
    }
  };

  const handleCategoryUpdate = async (result) => {
    // Show success message
    setMessage({ 
      type: 'success', 
      text: `Category updated successfully! ${result.users_updated} users were updated.` 
    });
    
    // Refresh all data including metadata details
    await fetchInitialData();
    
    // If metadata was already fetched, refresh it too
    if (metadataFetched) {
      setMetadataFetched(false);
      await fetchMetadata();
    }
  };

  const handleDatasetExtended = async () => {
    // Refresh all data after dataset extension
    await fetchInitialData();
    
    // If metadata was already fetched, refresh it too
    if (metadataFetched) {
      setMetadataFetched(false);
      await fetchMetadata();
    }
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="loading-container">
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container>
        <h1 className="mb-4">Manage Dataset</h1>

        {error && <Alert variant="danger">{error}</Alert>}
        {message.text && (
          <Alert 
            variant={message.type} 
            dismissible 
            onClose={() => setMessage({ type: '', text: '' })}
          >
            {message.text}
          </Alert>
        )}

        <Tabs
          activeKey={activeTab}
          onSelect={handleTabSelect}
          className="mb-3"
        >
          <Tab eventKey="details" title="Dataset Details">
            <DatasetDetailsTab 
              categoryStats={categoryStats} 
              metadataDetails={metadataDetails}
              onCategoryUpdate={handleCategoryUpdate}
            />
          </Tab>

          <Tab eventKey="metadata" title="Metadata">
            <MetadataTab 
              metadata={metadata}
              metadataFetched={metadataFetched}
              fetchMetadata={fetchMetadata}
            />
          </Tab>

          <Tab eventKey="users" title="Users">
            <UsersTab 
              setMessage={setMessage}
            />
          </Tab>

          <Tab eventKey="batches" title="Batches">
            <BatchesTab />
          </Tab>

          <Tab eventKey="integrity" title="Dataset Integrity">
            <DatasetIntegrityTab />
          </Tab>

          <Tab eventKey="labels" title="Label Mappings">
            <LabelMappingsTab 
              categoryStats={categoryStats}
              labelMappings={labelMappings}
              setLabelMappings={setLabelMappings}
              setMessage={setMessage}
            />
          </Tab>
          <Tab eventKey="extend" title="Extend Dataset">
            <ExtendDatasetTab 
              setMessage={setMessage}
              onDatasetExtended={handleDatasetExtended}
            />
          </Tab>

          <Tab eventKey="chunked-tokens" title="Chunked Tokens">
            <ChunkedTokensTab 
              metadataDetails={metadataDetails}
            />
          </Tab>

          <Tab eventKey="jsonl-transform" title="JSONL Transform">
            <JSONLTransformTab 
              metadataDetails={metadataDetails}
            />
          </Tab>

          <Tab eventKey="combined-analysis" title="Combined Analysis">
            <CombinedAnalysisTab 
              categoryStats={categoryStats}
              metadataDetails={metadataDetails}
            />
          </Tab>

          <Tab eventKey="download" title="Download">
            <DownloadTab 
              metadata={metadata}
              metadataFetched={metadataFetched}
              fetchMetadata={fetchMetadata}
              isActive={activeTab === 'download'}
            />
          </Tab>
        </Tabs>
      </Container>
    </>
  );
};

export default ManageDataset;