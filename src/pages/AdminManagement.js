import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import './AdminManagement.css';

const AdminManagement = () => {
  const [ships, setShips] = useState([]);
  const [shipForm, setShipForm] = useState({ name: '', registrationNumber: '' });
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'CREW',
    shipId: ''
  });

  const [shipMessage, setShipMessage] = useState({ type: '', text: '' });
  const [userMessage, setUserMessage] = useState({ type: '', text: '' });
  const [loadingShips, setLoadingShips] = useState(true);

  useEffect(() => {
    fetchShips();
  }, []);

  const fetchShips = async () => {
    try {
      const response = await api.get('/api/ships');
      setShips(response.data);
      if (response.data.length > 0 && !userForm.shipId) {
        setUserForm(prev => ({ ...prev, shipId: response.data[0].id }));
      }
    } catch (error) {
      console.error('Error fetching ships:', error);
    } finally {
      setLoadingShips(false);
    }
  };

  const handleAddShip = async (e) => {
    e.preventDefault();
    setShipMessage({ type: '', text: '' });
    try {
      const response = await api.post('/api/ships', shipForm);
      setShips([...ships, response.data]);
      setShipForm({ name: '', registrationNumber: '' });
      setShipMessage({ type: 'success', text: `Ship "${response.data.name}" added successfully!` });
      if (!userForm.shipId) {
        setUserForm(prev => ({ ...prev, shipId: response.data.id }));
      }
    } catch (error) {
      setShipMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to add ship. Check registration number.'
      });
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserMessage({ type: '', text: '' });
    try {
      const payload = {
        name: userForm.name,
        email: userForm.email,
        password: userForm.password,
        role: userForm.role,
        shipId: userForm.role === 'CREW' && userForm.shipId ? Number(userForm.shipId) : null
      };

      await api.post('/api/auth/register', payload);
      setUserMessage({
        type: 'success',
        text: `User "${userForm.name}" (${userForm.role}) created successfully!`
      });
      setUserForm({
        name: '',
        email: '',
        password: '',
        role: 'CREW',
        shipId: ships.length > 0 ? ships[0].id : ''
      });
    } catch (error) {
      setUserMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to create user. Email may already exist.'
      });
    }
  };

  return (
    <div className="admin-management">
      <h1>Manage Ships &amp; Users</h1>

      <div className="management-grid">
        {/* Card 1: Add New Ship */}
        <div className="mgmt-card">
          <h2>Add New Ship</h2>
          {shipMessage.text && (
            <div className={`alert ${shipMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
              {shipMessage.text}
            </div>
          )}
          <form onSubmit={handleAddShip}>
            <div className="form-group">
              <label>Ship Name</label>
              <input
                type="text"
                placeholder="e.g., MV Pacific Star"
                value={shipForm.name}
                onChange={(e) => setShipForm({ ...shipForm, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Registration Number</label>
              <input
                type="text"
                placeholder="e.g., IMO-9876543"
                value={shipForm.registrationNumber}
                onChange={(e) => setShipForm({ ...shipForm, registrationNumber: e.target.value })}
                required
              />
            </div>

            <button type="submit" className="btn-primary">Add Ship</button>
          </form>

          <div className="ships-list-section">
            <h3>Registered Ships ({ships.length})</h3>
            {loadingShips ? (
              <p>Loading ships...</p>
            ) : ships.length > 0 ? (
              <ul className="ship-list">
                {ships.map((ship) => (
                  <li key={ship.id} className="ship-item">
                    <strong>{ship.name}</strong>
                    <span>Reg: {ship.registrationNumber} (ID: {ship.id})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No ships registered yet.</p>
            )}
          </div>
        </div>

        {/* Card 2: Create New User */}
        <div className="mgmt-card">
          <h2>Register New User</h2>
          {userMessage.text && (
            <div className={`alert ${userMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
              {userMessage.text}
            </div>
          )}
          <form onSubmit={handleCreateUser}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="e.g., Rahul Sharma"
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="e.g., rahul@maritime.com"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter password"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Role</label>
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
              >
                <option value="CREW">CREW</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>

            {userForm.role === 'CREW' && (
              <div className="form-group">
                <label>Assign Ship</label>
                <select
                  value={userForm.shipId}
                  onChange={(e) => setUserForm({ ...userForm, shipId: e.target.value })}
                  required
                >
                  <option value="">-- Select a Ship --</option>
                  {ships.map((ship) => (
                    <option key={ship.id} value={ship.id}>
                      {ship.name} ({ship.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button type="submit" className="btn-primary">Create User</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminManagement;