import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import './CrewDashboard.css';

const CrewDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [upcomingDrills, setUpcomingDrills] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completingTaskId, setCompletingTaskId] = useState(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [taskFilter, setTaskFilter] = useState('ALL');
  const [drillFilter, setDrillFilter] = useState('ALL');
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [showAllDrills, setShowAllDrills] = useState(false);

  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchCrewData();
  }, []);

  const fetchCrewData = async () => {
    try {
      const [tasksResponse, drillsResponse, profileResponse] = await Promise.all([
        api.get('/api/maintenance/tasks/my'),
        api.get('/api/drills/upcoming'),
        api.get('/api/users/me')
      ]);

      setTasks(tasksResponse.data);
      setUpcomingDrills(drillsResponse.data);
      setProfile(profileResponse.data);
    } catch (error) {
      console.error('Error fetching crew data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTask = async (taskId) => {
    try {
      await api.put(`/api/maintenance/tasks/${taskId}`, {
        status: 'IN_PROGRESS',
        notes: 'Inspection started by crew'
      });

      setTasks(tasks.map(task =>
        task.id === taskId
          ? { ...task, status: 'IN_PROGRESS', notes: 'Inspection started by crew' }
          : task
      ));
    } catch (error) {
      console.error('Error starting task:', error);
      alert(error.response?.data?.message || 'Unable to start this task.');
    }
  };

  const handleConfirmComplete = async (taskId) => {
    try {
      const finalNotes = completionNotes.trim() || 'Completed as per SOLAS checklist';
      await api.put(`/api/maintenance/tasks/${taskId}`, {
        status: 'COMPLETED',
        notes: finalNotes
      });

      setTasks(tasks.map(task =>
        task.id === taskId
          ? { ...task, status: 'COMPLETED', notes: finalNotes }
          : task
      ));
      setCompletingTaskId(null);
      setCompletionNotes('');
    } catch (error) {
      console.error('Error marking task complete:', error);
      alert(error.response?.data?.message || 'Unable to complete this task.');
    }
  };

  const markDrillAttendance = async (drillId) => {
    try {
      await api.post(`/api/drills/${drillId}/attend`);

      setUpcomingDrills(upcomingDrills.map(drill =>
        drill.id === drillId
          ? { ...drill, attended: true }
          : drill
      ));
    } catch (error) {
      console.error('Error marking drill attendance:', error);
      alert(error.response?.data?.message || 'Unable to log attendance for this drill.');
    }
  };

  const getStatusBadge = (status) => {
    const statusClass = status === 'COMPLETED' ? 'status-completed' :
      status === 'IN_PROGRESS' ? 'status-in-progress' :
        'status-pending';
    return <span className={`status-badge ${statusClass}`}>{status.replace('_', ' ')}</span>;
  };

  const getDrillCategoryLabel = (type) => {
    const labels = {
      FIRE_SAFETY: 'Fire Safety',
      MAN_OVERBOARD: 'Man Overboard',
      ABANDON_SHIP: 'Abandon Ship',
      MEDICAL_EMERGENCY: 'Medical Emergency'
    };
    return labels[type] || type || 'SOLAS Drill';
  };

  const isOverdue = (task) => {
    return task.status !== 'COMPLETED' && new Date(task.dueDate) < new Date();
  };

  const isDueWithin48Hours = (scheduledDate) => {
    const diffMs = new Date(scheduledDate) - new Date();
    return diffMs >= 0 && diffMs <= 48 * 60 * 60 * 1000;
  };

  // Derived Crew Stats & Vessel Name (backed by /api/users/me)
  const assignedVesselName =
    profile?.shipName ||
    upcomingDrills[0]?.shipName ||
    tasks[0]?.ship?.name ||
    'Assigned Fleet Vessel';

  const officerName = profile?.name || storedUser.name || 'Crew Officer';
  const activeTasksCount = tasks.filter(t => t.status !== 'COMPLETED').length;
  const completedTasksCount = tasks.filter(t => t.status === 'COMPLETED').length;
  const attendedDrillsCount = upcomingDrills.filter(d => d.attended).length;

  const filteredTasks = taskFilter === 'ALL'
    ? tasks
    : tasks.filter(t => t.status === taskFilter);
  const visibleTasks = showAllTasks ? filteredTasks : filteredTasks.slice(0, 3);

  const filteredDrills = upcomingDrills.filter(drill => {
    if (drillFilter === 'ATTENDED') return drill.attended;
    if (drillFilter === 'PENDING') return !drill.attended;
    return true;
  });
  const visibleDrills = showAllDrills ? filteredDrills : filteredDrills.slice(0, 3);

  const dropdownStyle = {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    fontSize: '0.84rem',
    fontWeight: 600,
    cursor: 'pointer',
    outline: 'none'
  };

  const showMoreBtnStyle = {
    width: '100%',
    marginTop: '12px',
    padding: '8px',
    background: '#f1f5f9',
    color: '#0369a1',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    fontWeight: 600,
    fontSize: '0.84rem',
    cursor: 'pointer'
  };

  if (loading) {
    return <div className="loading">Loading crew dashboard...</div>;
  }

  return (
    <div className="crew-dashboard">
      {/* Upgraded Hero Banner with Vessel & Officer Context */}
      <div style={{
        padding: '26px 32px',
        marginBottom: '24px',
        borderRadius: '16px',
        background: 'linear-gradient(135deg, rgba(3, 37, 65, 0.94) 0%, rgba(12, 74, 110, 0.90) 65%, rgba(13, 148, 136, 0.86) 100%)',
        color: '#ffffff',
        boxShadow: '0 12px 28px rgba(3, 37, 65, 0.18)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <span style={{
              background: 'rgba(56, 189, 248, 0.2)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              color: '#7dd3fc',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase'
            }}>
              Vessel: {assignedVesselName}
            </span>
            <span style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              Officer: <strong>{officerName}</strong>
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 800, color: '#ffffff' }}>
            Crew Operations Workspace
          </h1>
        </div>

        {/* Mini Live Readiness Counters */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(8px)', padding: '10px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.18)', textAlign: 'center', minWidth: '95px' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#fde68a' }}>{activeTasksCount}</div>
            <div style={{ fontSize: '0.72rem', color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active Tasks</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(8px)', padding: '10px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.18)', textAlign: 'center', minWidth: '95px' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#6ee7b7' }}>{completedTasksCount}</div>
            <div style={{ fontSize: '0.72rem', color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Completed</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(8px)', padding: '10px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.18)', textAlign: 'center', minWidth: '95px' }}>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#7dd3fc' }}>
              {attendedDrillsCount}/{upcomingDrills.length}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Drills Logged</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Left Column: Assigned Maintenance Tasks with Filter Dropdown */}
        <div id="my-tasks" className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '2px solid #0284c7' }}>
            <h2 style={{ margin: 0, border: 'none', padding: 0 }}>My Maintenance Tasks</h2>
            <select
              value={taskFilter}
              onChange={(e) => {
                setTaskFilter(e.target.value);
                setShowAllTasks(false);
              }}
              style={dropdownStyle}
            >
              <option value="ALL">All Tasks ({tasks.length})</option>
              <option value="PENDING">Pending ({tasks.filter(t => t.status === 'PENDING').length})</option>
              <option value="IN_PROGRESS">In Progress ({tasks.filter(t => t.status === 'IN_PROGRESS').length})</option>
              <option value="COMPLETED">Completed ({tasks.filter(t => t.status === 'COMPLETED').length})</option>
            </select>
          </div>

          <div className="tasks-list" style={{ maxHeight: '460px', overflowY: 'auto', paddingRight: '4px' }}>
            {visibleTasks.length > 0 ? (
              visibleTasks.map(task => (
                <div key={task.id} className={`task-item ${isOverdue(task) ? 'overdue' : ''}`}>
                  <div className="task-header">
                    <h3>{task.title}</h3>
                    {getStatusBadge(task.status)}
                  </div>
                  <p className="task-description">{task.description}</p>
                  {task.notes && (
                    <p style={{ fontSize: '0.82rem', color: '#0369a1', margin: '4px 0 8px' }}>
                      <strong>Crew Note:</strong> {task.notes}
                    </p>
                  )}
                  <div className="task-meta">
                    <span className="due-date">
                      Due: {new Date(task.dueDate).toLocaleDateString()}
                      {isOverdue(task) && (
                        <strong style={{ color: '#dc2626', marginLeft: '6px' }}>(OVERDUE)</strong>
                      )}
                    </span>
                    {task.status !== 'COMPLETED' && completingTaskId !== task.id && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {task.status === 'PENDING' && (
                          <button
                            onClick={() => handleStartTask(task.id)}
                            className="btn btn-primary btn-sm"
                          >
                            Start Task
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setCompletingTaskId(task.id);
                            setCompletionNotes(task.notes || '');
                          }}
                          className="btn btn-success btn-sm"
                        >
                          Mark Complete
                        </button>
                      </div>
                    )}
                  </div>

                  {completingTaskId === task.id && (
                    <div style={{ marginTop: '10px', padding: '10px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                      <input
                        type="text"
                        placeholder="Enter inspection remarks (e.g., Pressure & oil normal)"
                        value={completionNotes}
                        onChange={(e) => setCompletionNotes(e.target.value)}
                        style={{ width: '100%', padding: '7px 10px', marginBottom: '8px', borderRadius: '4px', border: '1px solid #94a3b8', boxSizing: 'border-box' }}
                      />
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => setCompletingTaskId(null)}
                          className="btn btn-sm"
                          style={{ background: '#e2e8f0', color: '#334155' }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleConfirmComplete(task.id)}
                          className="btn btn-success btn-sm"
                        >
                          ✓ Confirm &amp; Submit
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '16px 0' }}>
                No maintenance tasks match the selected filter.
              </p>
            )}
          </div>

          {filteredTasks.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllTasks(!showAllTasks)}
              style={showMoreBtnStyle}
            >
              {showAllTasks ? 'Show Less ▲' : `Show All (${filteredTasks.length - 3} more) ▼`}
            </button>
          )}
        </div>

        {/* Right Column: Vessel SOLAS Safety Drills with Filter Dropdown */}
        <div id="upcoming-drills" className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '2px solid #0284c7' }}>
            <h2 style={{ margin: 0, border: 'none', padding: 0 }}>Vessel SOLAS Safety Drills</h2>
            <select
              value={drillFilter}
              onChange={(e) => {
                setDrillFilter(e.target.value);
                setShowAllDrills(false);
              }}
              style={dropdownStyle}
            >
              <option value="ALL">All Drills ({upcomingDrills.length})</option>
              <option value="PENDING">Pending ({upcomingDrills.filter(d => !d.attended).length})</option>
              <option value="ATTENDED">Attended ({upcomingDrills.filter(d => d.attended).length})</option>
            </select>
          </div>

          <div className="drills-list" style={{ maxHeight: '460px', overflowY: 'auto', paddingRight: '4px' }}>
            {visibleDrills.length > 0 ? (
              visibleDrills.map(drill => (
                <div key={drill.id} className="drill-item">
                  <div className="drill-header">
                    <div>
                      <span style={{
                        display: 'inline-block',
                        background: '#e0f2fe',
                        color: '#0369a1',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        marginBottom: '5px',
                        textTransform: 'uppercase'
                      }}>
                        {getDrillCategoryLabel(drill.drillType)}
                      </span>
                      <h3>{drill.title}</h3>
                    </div>

                    {drill.attended ? (
                      <span className="attended-badge">Attended</span>
                    ) : isDueWithin48Hours(drill.scheduledDate) ? (
                      <span style={{
                        background: '#fef3c7',
                        color: '#b45309',
                        border: '1px solid #fde68a',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 800
                      }}>
                        DUE SOON
                      </span>
                    ) : null}
                  </div>

                  <div className="drill-meta">
                    <span className="drill-date">
                      {new Date(drill.scheduledDate).toLocaleString()}
                    </span>
                    {!drill.attended && (
                      <button
                        onClick={() => markDrillAttendance(drill.id)}
                        className="btn btn-primary btn-sm"
                      >
                        Mark Attendance
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '16px 0' }}>
                No safety drills match the selected filter for {assignedVesselName}.
              </p>
            )}
          </div>

          {filteredDrills.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllDrills(!showAllDrills)}
              style={showMoreBtnStyle}
            >
              {showAllDrills ? 'Show Less ▲' : `Show All (${filteredDrills.length - 3} more) ▼`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CrewDashboard;