import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import './MaintenancePage.css';

const MaintenancePage = () => {
  const [tasks, setTasks] = useState([]);
  const [ships, setShips] = useState([]);
  const [crewMembers, setCrewMembers] = useState([]);
  const [selectedVesselFilter, setSelectedVesselFilter] = useState('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    shipId: '',
    assignedToUserId: '',
    dueDate: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [tasksRes, shipsRes, crewRes] = await Promise.all([
        api.get('/api/maintenance/tasks'),
        api.get('/api/ships'),
        api.get('/api/users/crew')
      ]);
      setTasks(tasksRes.data);
      setShips(shipsRes.data);
      setCrewMembers(crewRes.data);

      if (shipsRes.data.length > 0) {
        const defaultShipId = shipsRes.data[0].id;
        const matchingCrew = crewRes.data.filter(c => c.shipId === defaultShipId);
        setFormData(prev => ({
          ...prev,
          shipId: defaultShipId,
          assignedToUserId: matchingCrew.length > 0 ? matchingCrew[0].id : ''
        }));
      }
    } catch (error) {
      console.error('Error fetching maintenance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShipSelection = (e) => {
    const newShipId = Number(e.target.value);
    const matchingCrew = crewMembers.filter(c => c.shipId === newShipId);
    setFormData(prev => ({
      ...prev,
      shipId: newShipId,
      assignedToUserId: matchingCrew.length > 0 ? matchingCrew[0].id : ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    try {
      const payload = {
        ...formData,
        shipId: Number(formData.shipId),
        assignedToUserId: formData.assignedToUserId ? Number(formData.assignedToUserId) : null
      };
      await api.post('/api/maintenance/tasks', payload);
      setMessage({ type: 'success', text: 'Maintenance task created and assigned successfully!' });
      setFormData(prev => ({
        ...prev,
        title: '',
        description: '',
        dueDate: ''
      }));
      setShowForm(false);
      fetchInitialData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || error.response?.data || 'Failed to create maintenance task.'
      });
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this maintenance task?')) return;
    try {
      await api.delete(`/api/maintenance/tasks/${taskId}`);
      setTasks(tasks.filter(t => t.id !== taskId));
      setMessage({ type: 'success', text: 'Maintenance task deleted.' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete task.' });
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const getStatusClass = (status) => {
    if (status === 'COMPLETED') return 'badge-completed';
    if (status === 'IN_PROGRESS') return 'badge-progress';
    return 'badge-pending';
  };

  // Filter crew strictly for the currently selected vessel in the form
  const vesselCrewOptions = crewMembers.filter(
    c => String(c.shipId) === String(formData.shipId)
  );

  // Combined vessel + status filter for the task table
  const filteredTasks = tasks.filter(t => {
    const matchesVessel =
      selectedVesselFilter === 'ALL' || String(t.ship?.id) === String(selectedVesselFilter);
    const matchesStatus =
      selectedStatusFilter === 'ALL' || t.status === selectedStatusFilter;
    return matchesVessel && matchesStatus;
  });

  if (loading) {
    return <div className="loading">Loading maintenance logs...</div>;
  }

  return (
    <div className="maintenance-page">
      <div className="page-header">
        <div>
          <h1>Vessel Maintenance Logs</h1>
          <p className="page-subtitle">Assign technical inspections and monitor fleet maintenance schedules</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={selectedVesselFilter}
            onChange={(e) => setSelectedVesselFilter(e.target.value)}
            style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 500 }}
          >
            <option value="ALL">All Vessels ({tasks.length})</option>
            {ships.map(ship => (
              <option key={ship.id} value={ship.id}>{ship.name}</option>
            ))}
          </select>

          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 500 }}
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending ({tasks.filter(t => t.status === 'PENDING').length})</option>
            <option value="IN_PROGRESS">In Progress ({tasks.filter(t => t.status === 'IN_PROGRESS').length})</option>
            <option value="COMPLETED">Completed ({tasks.filter(t => t.status === 'COMPLETED').length})</option>
          </select>

          <button
            onClick={() => setShowForm(!showForm)}
            className="btn btn-primary"
          >
            {showForm ? 'Close Form' : '+ Assign New Task'}
          </button>
        </div>
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {message.text}
        </div>
      )}

      {showForm && (
        <div className="form-card">
          <h3>Create &amp; Assign Maintenance Task</h3>
          <form onSubmit={handleSubmit} className="maintenance-form">
            <div className="form-row">
              <div className="form-group">
                <label>Task Title</label>
                <input
                  type="text"
                  name="title"
                  placeholder="e.g., Main Engine Oil Pressure Check"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label>Target Vessel (Ship)</label>
                <select
                  name="shipId"
                  value={formData.shipId}
                  onChange={handleShipSelection}
                  required
                >
                  <option value="">-- Select Vessel --</option>
                  {ships.map(ship => (
                    <option key={ship.id} value={ship.id}>
                      {ship.name} ({ship.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Inspection Instructions / Description</label>
              <textarea
                name="description"
                rows="3"
                placeholder="Enter detailed maintenance checklist or safety instructions..."
                value={formData.description}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Assign To Crew Member (Vessel Crew)</label>
                <select
                  name="assignedToUserId"
                  value={formData.assignedToUserId}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    {vesselCrewOptions.length > 0
                      ? '-- Select Crew Officer --'
                      : '-- No Crew Assigned to This Vessel --'}
                  </option>
                  {vesselCrewOptions.map(crew => (
                    <option key={crew.id} value={crew.id}>
                      {crew.name} ({crew.shipName}) - {crew.email}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-success">
              Save &amp; Assign Task
            </button>
          </form>
        </div>
      )}

      <div className="table-container">
        <table className="tasks-table">
          <thead>
            <tr>
              <th>Task Title</th>
              <th>Vessel</th>
              <th>Assigned Crew</th>
              <th>Status</th>
              <th>Due Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.length > 0 ? (
              filteredTasks.map(task => (
                <tr key={task.id}>
                  <td>
                    <strong>{task.title}</strong>
                    <div className="text-muted">{task.description}</div>
                    {task.notes && (
                      <div style={{ fontSize: '0.78rem', color: '#0369a1', marginTop: '3px' }}>
                        Note: {task.notes}
                      </div>
                    )}
                  </td>
                  <td>{task.ship?.name || `Ship #${task.shipId}`}</td>
                  <td>{task.assignedTo?.name || 'Unassigned'}</td>
                  <td>
                    <span className={`status-pill ${getStatusClass(task.status)}`}>
                      {task.status}
                    </span>
                  </td>
                  <td>{new Date(task.dueDate).toLocaleDateString()}</td>
                  <td>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="empty-row">No maintenance tasks found for selected filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MaintenancePage;