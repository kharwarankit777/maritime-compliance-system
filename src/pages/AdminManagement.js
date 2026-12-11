import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import './AdminManagement.css';

const AdminManagement = () => {
  const [ships, setShips] = useState([]);
  const [crewMembers, setCrewMembers] = useState([]);
  const [selectedCrewShipFilter, setSelectedCrewShipFilter] = useState('ALL');
  const [showAllShips, setShowAllShips] = useState(false);
  const [showAllCrew, setShowAllCrew] = useState(false);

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
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [shipsRes, crewRes] = await Promise.all([
        api.get('/api/ships'),
        api.get('/api/users/crew')
      ]);
      setShips(shipsRes.data);
      setCrewMembers(crewRes.data);
      if (shipsRes.data.length > 0 && !userForm.shipId) {
        setUserForm(prev => ({ ...prev, shipId: shipsRes.data[0].id }));
      }
    } catch (error) {
      console.error('Error fetching ships/crew:', error);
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
      fetchData();
    } catch (error) {
      setUserMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to create user. Email may already exist.'
      });
    }
  };

  const visibleShips = showAllShips ? ships : ships.slice(0, 4);

  const filteredCrew = selectedCrewShipFilter === 'ALL'
    ? crewMembers
    : crewMembers.filter(c => String(c.shipId) === String(selectedCrewShipFilter));
  const visibleCrew = showAllCrew ? filteredCrew : filteredCrew.slice(0, 4);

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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ margin: 0 }}>Registered Ships ({ships.length})</h3>
              {ships.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllShips(!showAllShips)}
                  style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '4px 10px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', color: '#0369a1' }}
                >
                  {showAllShips ? 'Show Less ▲' : `Show All (${ships.length}) ▼`}
                </button>
              )}
            </div>

            {loadingShips ? (
              <p>Loading ships...</p>
            ) : visibleShips.length > 0 ? (
              <ul className="ship-list">
                {visibleShips.map((ship) => (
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

        {/* Card 2: Create New User & Crew Roster */}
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

          {/* Compact Crew Roster with Vessel Dropdown */}
          <div className="ships-list-section" style={{ marginTop: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>Crew Roster ({filteredCrew.length})</h3>
              <select
                value={selectedCrewShipFilter}
                onChange={(e) => {
                  setSelectedCrewShipFilter(e.target.value);
                  setShowAllCrew(false);
                }}
                style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.82rem', fontWeight: 600 }}
              >
                <option value="ALL">All Vessels ({crewMembers.length})</option>
                {ships.map(ship => (
                  <option key={ship.id} value={ship.id}>{ship.name}</option>
                ))}
              </select>
            </div>

            {visibleCrew.length > 0 ? (
              <ul className="ship-list">
                {visibleCrew.map((crew) => (
                  <li key={crew.id} className="ship-item">
                    <div>
                      <strong>{crew.name}</strong>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{crew.email}</div>
                    </div>
                    <span>{crew.shipName || 'Unassigned'}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: '0.88rem', color: '#64748b' }}>No crew officers assigned for this selection.</p>
            )}

            {filteredCrew.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllCrew(!showAllCrew)}
                style={{ width: '100%', marginTop: '8px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', color: '#0369a1' }}
              >
                {showAllCrew ? 'Show Less ▲' : `Show All (${filteredCrew.length - 4} more) ▼`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminManagement;