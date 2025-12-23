import React from 'react';
import { Modal, Form, Button } from 'react-bootstrap';

const EditUserModal = ({ 
  show, 
  onHide, 
  editingUser, 
  editFormData, 
  setEditFormData, 
  onSubmit, 
  categories 
}) => {
  const subcategories = editFormData.category ? categories[editFormData.category] || [] : [];

  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>Edit User Category</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="mb-3">
          <strong>User:</strong> {editingUser?.ig_url}
        </p>
        <Form>
          <Form.Group className="mb-3">
            <Form.Label>Category</Form.Label>
            <Form.Select
              value={editFormData.category}
              onChange={(e) => setEditFormData({
                ...editFormData,
                category: e.target.value,
                subcategory: ''
              })}
            >
              <option value="">Select a category</option>
              {Object.keys(categories).map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
          <Form.Group>
            <Form.Label>Subcategory</Form.Label>
            <Form.Select
              value={editFormData.subcategory}
              onChange={(e) => setEditFormData({
                ...editFormData,
                subcategory: e.target.value
              })}
              disabled={!editFormData.category}
            >
              <option value="">Select a subcategory</option>
              {subcategories.map(subcategory => (
                <option key={subcategory} value={subcategory}>
                  {subcategory}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Cancel
        </Button>
        <Button variant="primary" onClick={onSubmit}>
          Save Changes
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default EditUserModal;