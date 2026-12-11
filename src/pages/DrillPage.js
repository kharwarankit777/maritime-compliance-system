import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import MaritimeDateTimePicker from '../components/MaritimeDateTimePicker';
import './DrillPage.css';

const DrillPage = () => {
  const [drills, setDrills] = useState([]);
  const [ships, setShips] = useState([]);
  const [selectedVesselFilter, setSelectedVesselFilter] = useState('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [rosterModal, setRosterModal] = useState({ open: false, drillTitle: '', records: [] });
  const [formData, setFormData] = useState({
    title: '',
    drillType: 'FIRE_SAFETY',
    shipId: '',
    scheduledDate: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [drillsRes, shipsRes] = await Promise.all([
        api.get('/api/drills'),
        api.get('/api/ships')
      ]);
      setDrills(drillsRes.data);
      setShips(shipsRes.data);
      if (shipsRes.data.length > 0) {
        setFormData(prev => ({ ...prev, shipId: shipsRes.data[0].id }));
      }
    } catch (error) {
      console.error('Error fetching drills data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.scheduledDate) {
      setMessage({ type: 'error', text: 'Please select and confirm a drill date & time.' });
      return;
    }
    setMessage({ type: '', text: '' });
    try {
      const payload = {
        ...formData,
        shipId: Number(formData.shipId)
      };
      await api.post('/api/drills', payload);
      setMessage({ type: 'success', text: 'Safety drill scheduled successfully!' });
      setFormData({
        title: '',
        drillType: 'FIRE_SAFETY',
        shipId: ships.length > 0 ? ships[0].id : '',
        scheduledDate: ''
      });
      setShowForm(false);
      fetchInitialData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to schedule safety drill.'
      });
    }
  };

  const handleViewRoster = async (drill) => {
    try {
      const res = await api.get(`/api/drills/${drill.id}/attendance`);
      setRosterModal({
        open: true,
        drillTitle: drill.title,
        records: res.data
      });
    } catch (error) {
      setMessage({ type: 'error', text: 'Unable to load drill attendance roster.' });
    }
  };

  const handleDeleteDrill = async (drillId) => {
    if (!window.confirm('Delete this safety drill and its attendance logs?')) return;
    try {
      await api.delete(`/api/drills/${drillId}`);
      setDrills(drills.filter(d => d.id !== drillId));
      setMessage({ type: 'success', text: 'Safety drill deleted.' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete drill.' });
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const getDrillTypeLabel = (type) => {
    const types = {
      'FIRE_SAFETY': 'Fire Safety',
      'MAN_OVERBOARD': 'Man Overboard',
      'ABANDON_SHIP': 'Abandon Ship',
      'MEDICAL_EMERGENCY': 'Medical Emergency'
    };
    return types[type] || type;
  };

  const filteredDrills = drills.filter(drill => {
    const isUpcoming = new Date(drill.scheduledDate) >= new Date();
    const matchesVessel =
      selectedVesselFilter === 'ALL' || String(drill.ship?.id) === String(selectedVesselFilter);
    const matchesType =
      selectedTypeFilter === 'ALL' || drill.drillType === selectedTypeFilter;
    const matchesStatus =
      selectedStatusFilter === 'ALL' ||
      (selectedStatusFilter === 'UPCOMING' && isUpcoming) ||
      (selectedStatusFilter === 'COMPLETED' && !isUpcoming);
    return matchesVessel && matchesType && matchesStatus;
  });

  if (loading) {
    return <div className="loading">Loading safety drills...</div>;
  }

  return (
    <div className="drill-page">
      <div className="page-header">
        <div>
          <h1>SOLAS Safety Drills</h1>
          <p className="page-subtitle">Schedule mandatory emergency exercises and track crew readiness</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={selectedVesselFilter}
            onChange={(e) => setSelectedVesselFilter(e.target.value)}
            style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 500 }}
          >
            <option value="ALL">All Vessels ({drills.length})</option>
            {ships.map(ship => (
              <option key={ship.id} value={ship.id}>{ship.name}</option>
            ))}
          </select>

          <select
            value={selectedTypeFilter}
            onChange={(e) => setSelectedTypeFilter(e.target.value)}
            style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 500 }}
          >
            <option value="ALL">All Categories</option>
            <option value="FIRE_SAFETY">Fire Safety</option>
            <option value="MAN_OVERBOARD">Man Overboard</option>
            <option value="ABANDON_SHIP">Abandon Ship</option>
            <option value="MEDICAL_EMERGENCY">Medical Emergency</option>
          </select>

          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 500 }}
          >
            <option value="ALL">All Statuses</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <button
            onClick={() => setShowForm(!showForm)}
            className="btn btn-primary"
          >
            {showForm ? 'Close Form' : '+ Schedule Safety Drill'}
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
          <h3>Schedule New Safety Drill</h3>
          <form onSubmit={handleSubmit} className="drill-form">
            <div className="form-row">
              <div className="form-group">
                <label>Drill Title</label>
                <input
                  type="text"
                  name="title"
                  placeholder="e.g., Engine Room Fire Response Drill"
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
                  onChange={handleChange}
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

            <div className="form-row">
              <div className="form-group">
                <label>Emergency Category</label>
                <select
                  name="drillType"
                  value={formData.drillType}
                  onChange={handleChange}
                  required
                >
                  <option value="FIRE_SAFETY">Fire Safety</option>
                  <option value="MAN_OVERBOARD">Man Overboard</option>
                  <option value="ABANDON_SHIP">Abandon Ship</option>
                  <option value="MEDICAL_EMERGENCY">Medical Emergency</option>
                </select>
              </div>
              <div className="form-group">
                <label>Scheduled Date &amp; Watch Time</label>
                <MaritimeDateTimePicker
                  value={formData.scheduledDate}
                  onChange={(newDate) =>
                    setFormData(prev => ({ ...prev, scheduledDate: newDate }))
                  }
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-success">
              Confirm &amp; Schedule Drill
            </button>
          </form>
        </div>
      )}

      <div className="table-container">
        <table className="drills-table">
          <thead>
            <tr>
              <th>Drill Title</th>
              <th>Category</th>
              <th>Vessel</th>
              <th>Scheduled Date &amp; Time</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDrills.length > 0 ? (
              filteredDrills.map(drill => {
                const isUpcoming = new Date(drill.scheduledDate) >= new Date();
                return (
                  <tr key={drill.id}>
                    <td><strong>{drill.title}</strong></td>
                    <td><span className="type-badge">{getDrillTypeLabel(drill.drillType)}</span></td>
                    <td>{drill.ship?.name || `Ship #${drill.shipId}`}</td>
                    <td>{new Date(drill.scheduledDate).toLocaleString()}</td>
                    <td>
                      <span className={`status-badge ${isUpcoming ? 'status-upcoming' : 'status-past'}`}>
                        {isUpcoming ? 'Upcoming' : 'Completed'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => handleViewRoster(drill)}
                          style={{ background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                        >
                          Roster
                        </button>
                        <button
                          onClick={() => handleDeleteDrill(drill.id)}
                          style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="6" className="empty-row">No safety drills found for the selected filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Attendance Roster Modal */}
      {rosterModal.open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200 }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '24px', width: '500px', maxWidth: '92vw', boxShadow: '0 20px 40px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>
              <h3 style={{ margin: 0, color: '#001f3f' }}>Drill Attendance Roster</h3>
              <button
                onClick={() => setRosterModal({ open: false, drillTitle: '', records: [] })}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '14px' }}>
              <strong>Exercise:</strong> {rosterModal.drillTitle}
            </p>
            {rosterModal.records.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    <th style={{ padding: '8px', borderBottom: '1px solid #e2e8f0' }}>Crew Officer</th>
                    <th style={{ padding: '8px', borderBottom: '1px solid #e2e8f0' }}>Status</th>
                    <th style={{ padding: '8px', borderBottom: '1px solid #e2e8f0' }}>Logged At</th>
                  </tr>
                </thead>
                <tbody>
                  {rosterModal.records.map(rec => (
                    <tr key={rec.id}>
                      <td style={{ padding: '8px', borderBottom: '1px solid #f1f5f9' }}>
                        <strong>{rec.crewName}</strong>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{rec.crewEmail}</div>
                      </td>
                      <td style={{ padding: '8px', borderBottom: '1px solid #f1f5f9' }}>
                        <span style={{ background: rec.attended ? '#dcfce7' : '#fee2e2', color: rec.attended ? '#166534' : '#991b1b', padding: '3px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>
                          {rec.attended ? 'PRESENT' : 'ABSENT'}
                        </span>
                      </td>
                      <td style={{ padding: '8px', borderBottom: '1px solid #f1f5f9', fontSize: '0.8rem' }}>
                        {rec.submittedAt ? new Date(rec.submittedAt).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '16px 0' }}>
                No crew attendance logged for this drill yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DrillPage;