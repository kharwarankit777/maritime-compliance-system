import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../api/axios';
import './Dashboard.css';

const Dashboard = () => {
  const [complianceData, setComplianceData] = useState(null);
  const [ships, setShips] = useState([]);
  const [selectedShip, setSelectedShip] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchShips();
    fetchComplianceData('ALL');
  }, []);

  const fetchShips = async () => {
    try {
      const res = await api.get('/api/ships');
      setShips(res.data);
    } catch (error) {
      console.error('Error fetching ships:', error);
    }
  };

  const fetchComplianceData = async (shipId) => {
    try {
      const endpoint = shipId === 'ALL'
        ? '/api/compliance/dashboard'
        : `/api/compliance/ship/${shipId}`;
      const response = await api.get(endpoint);
      setComplianceData(response.data);
    } catch (error) {
      console.error('Error fetching compliance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShipFilterChange = (e) => {
    const val = e.target.value;
    setSelectedShip(val);
    fetchComplianceData(val);
  };

  const handleExportReport = async () => {
    setExporting(true);
    try {
      const response = await api.get('/api/compliance/report/export', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Maritime_Compliance_Audit_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting audit report:', error);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading compliance dashboard...</div>;
  }

  if (!complianceData) {
    return <div className="error">Unable to load compliance data.</div>;
  }

  const pendingTasks = Math.max(0, complianceData.totalTasks - complianceData.completedTasks);
  const taskChartData = [
    { name: 'Completed', value: complianceData.completedTasks },
    { name: 'Pending / Open', value: pendingTasks }
  ];

  const COLORS = ['#0d9488', '#f59e0b'];

  const getScoreColor = (score) => {
    if (score >= 80) return '#059669';
    if (score >= 50) return '#d97706';
    return '#dc2626';
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1>Fleet Compliance Overview</h1>
          <p className="dashboard-subtitle">Real-time regulatory readiness across vessel maintenance and safety drills</p>
        </div>
        <div className="dashboard-actions" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={selectedShip}
            onChange={handleShipFilterChange}
            style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 600, color: '#001f3f' }}
          >
            <option value="ALL">All Fleet Vessels</option>
            {ships.map(ship => (
              <option key={ship.id} value={ship.id}>
                {ship.name} ({ship.registrationNumber})
              </option>
            ))}
          </select>

          <button
            onClick={handleExportReport}
            disabled={exporting}
            className="btn btn-primary"
          >
            {exporting ? 'Exporting...' : '⬇ Export Audit CSV'}
          </button>

          <Link to="/manage" className="btn btn-secondary">Manage Fleet &amp; Crew</Link>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Maintenance Compliance</div>
          <div
            className="kpi-value"
            style={{ color: getScoreColor(complianceData.maintenanceCompliancePercent) }}
          >
            {complianceData.maintenanceCompliancePercent.toFixed(1)}%
          </div>
          <div className="kpi-sub">
            {complianceData.completedTasks} of {complianceData.totalTasks} tasks completed
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Safety Drill Compliance</div>
          <div
            className="kpi-value"
            style={{ color: getScoreColor(complianceData.drillCompliancePercent) }}
          >
            {complianceData.drillCompliancePercent.toFixed(1)}%
          </div>
          <div className="kpi-sub">
            {complianceData.attendedDrills} of {complianceData.totalDrills} drill attendances logged
          </div>
        </div>

        <div className="kpi-card highlight-card">
          <div className="kpi-label">Overall Fleet Readiness</div>
          <div
            className="kpi-value"
            style={{ color: getScoreColor(complianceData.overallCompliancePercent) }}
          >
            {complianceData.overallCompliancePercent.toFixed(1)}%
          </div>
          <div className="kpi-sub">Combined Maintenance &amp; Safety Score</div>
        </div>
      </div>

      <div className="dashboard-content-grid">
        <div className="chart-card">
          <h2>Maintenance Task Distribution</h2>
          {complianceData.totalTasks > 0 ? (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={taskChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {taskChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="empty-state">No maintenance tasks logged yet.</p>
          )}
        </div>

        <div className="alerts-column">
          <div className="alert-card">
            <h2>Action Required: Overdue Tasks</h2>
            <div className="alert-count overdue-count">
              {complianceData.overdueTasks}
            </div>
            <p className="alert-description">
              {complianceData.overdueTasks > 0
                ? `${complianceData.overdueTasks} maintenance task(s) have passed their due date and require immediate resolution.`
                : 'All vessel maintenance tasks are on schedule.'}
            </p>
            <Link to="/maintenance" className="alert-link">View Maintenance Log →</Link>
          </div>

          <div className="alert-card">
            <h2>Action Required: Missed Drills</h2>
            <div className="alert-count missed-count">
              {complianceData.missedDrills}
            </div>
            <p className="alert-description">
              {complianceData.missedDrills > 0
                ? `${complianceData.missedDrills} scheduled safety drill(s) have unverified crew attendance.`
                : 'No missed safety drills across active vessels.'}
            </p>
            <Link to="/drills" className="alert-link">View Safety Drills →</Link>
          </div>

          <div className="summary-card">
            <h2>Audit Summary</h2>
            <div className="summary-stats">
              <div className="stat-item">
                <span>Total Maintenance Tasks</span>
                <strong>{complianceData.totalTasks}</strong>
              </div>
              <div className="stat-item">
                <span>Completed Tasks</span>
                <strong className="text-success">{complianceData.completedTasks}</strong>
              </div>
              <div className="stat-item">
                <span>Total Scheduled Drills</span>
                <strong>{complianceData.totalDrills}</strong>
              </div>
              <div className="stat-item">
                <span>Verified Drill Attendances</span>
                <strong className="text-success">{complianceData.attendedDrills}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;