import React, { useState, useEffect } from 'react';
import { Container, Alert, Spinner, Tabs, Tab } from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { gptPromptsAPI } from '../services/api';

// Import components (to be created)
import ActivePromptCard from '../components/GPTPromptManagement/ActivePromptCard';
import VersionHistoryTable from '../components/GPTPromptManagement/VersionHistoryTable';
import CreateVersionForm from '../components/GPTPromptManagement/CreateVersionForm';
import TestPromptInterface from '../components/GPTPromptManagement/TestPromptInterface';
import PromptViewModal from '../components/GPTPromptManagement/PromptViewModal';
import ActivateConfirmationModal from '../components/GPTPromptManagement/ActivateConfirmationModal';

const GPTPromptManagement = () => {
  const [activeTab, setActiveTab] = useState('versions');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Data state
  const [activePrompt, setActivePrompt] = useState(null);
  const [allVersions, setAllVersions] = useState([]);
  const [totalVersions, setTotalVersions] = useState(0);

  // Modal states
  const [viewModalShow, setViewModalShow] = useState(false);
  const [viewModalPrompt, setViewModalPrompt] = useState(null);
  const [activateModalShow, setActivateModalShow] = useState(false);
  const [activateModalPrompt, setActivateModalPrompt] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch both active prompt and all versions in parallel
      const [activeResponse, versionsResponse] = await Promise.all([
        gptPromptsAPI.getActivePrompt().catch(() => null),
        gptPromptsAPI.getAllVersions()
      ]);

      if (activeResponse && activeResponse.status === 'success') {
        setActivePrompt(activeResponse.prompt);
      }

      if (versionsResponse && versionsResponse.status === 'success') {
        setAllVersions(versionsResponse.prompts || []);
        setTotalVersions(versionsResponse.total || 0);
      }
    } catch (err) {
      console.error('Error fetching GPT prompts:', err);
      setError(err.response?.data?.message || 'Failed to load GPT prompt data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewPrompt = async (promptId) => {
    try {
      const response = await gptPromptsAPI.getPromptById(promptId);
      if (response.status === 'success') {
        setViewModalPrompt(response.prompt);
        setViewModalShow(true);
      }
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to load prompt details'
      });
    }
  };

  const handleActivateClick = (prompt) => {
    setActivateModalPrompt(prompt);
    setActivateModalShow(true);
  };

  const handleActivateConfirm = async () => {
    try {
      const response = await gptPromptsAPI.activatePrompt(activateModalPrompt.prompt_id);
      if (response.status === 'success') {
        setMessage({
          type: 'success',
          text: `Version ${response.version_number} activated successfully!`
        });
        setActivateModalShow(false);
        await fetchData(); // Refresh data
      }
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to activate prompt'
      });
      setActivateModalShow(false);
    }
  };

  const handleVersionCreated = async (newVersion) => {
    setMessage({
      type: 'success',
      text: `Version ${newVersion.version_number} created successfully!`
    });
    await fetchData();
    setActiveTab('versions'); // Switch to versions tab to see the new version
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container>
        <h1 className="mb-4">GPTPrompt Yönetimi</h1>

        {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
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
          onSelect={(key) => setActiveTab(key)}
          className="mb-3"
        >
          <Tab eventKey="versions" title="Prompt Versions">
            {activePrompt && (
              <ActivePromptCard
                prompt={activePrompt}
                onViewDetails={() => handleViewPrompt(activePrompt.prompt_id)}
                onTest={() => setActiveTab('test')}
              />
            )}
            <VersionHistoryTable
              versions={allVersions}
              total={totalVersions}
              onViewDetails={handleViewPrompt}
              onActivate={handleActivateClick}
              onTest={(prompt) => {
                setViewModalPrompt(prompt);
                setActiveTab('test');
              }}
            />
          </Tab>

          <Tab eventKey="create" title="Create New Version">
            <CreateVersionForm
              onSuccess={handleVersionCreated}
              onError={(error) => setMessage({ type: 'danger', text: error })}
            />
          </Tab>

          <Tab eventKey="test" title="Test Prompt">
            <TestPromptInterface
              allVersions={allVersions}
              activePrompt={activePrompt}
              preselectedPrompt={viewModalPrompt}
              onActivate={handleActivateClick}
            />
          </Tab>
        </Tabs>

        {/* Modals */}
        <PromptViewModal
          show={viewModalShow}
          onHide={() => setViewModalShow(false)}
          prompt={viewModalPrompt}
          onActivate={() => {
            setViewModalShow(false);
            handleActivateClick(viewModalPrompt);
          }}
        />

        <ActivateConfirmationModal
          show={activateModalShow}
          onHide={() => setActivateModalShow(false)}
          prompt={activateModalPrompt}
          onConfirm={handleActivateConfirm}
        />
      </Container>
    </>
  );
};

export default GPTPromptManagement;
