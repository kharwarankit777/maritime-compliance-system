import React, { useState, useRef, useEffect } from 'react';
import './MaritimeDateTimePicker.css';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const WATCH_PRESETS = [
  { label: '08:00 AM', sub: 'Morning Watch', hour: 8, minute: '00', period: 'AM' },
  { label: '11:00 AM', sub: 'Deck Drill', hour: 11, minute: '00', period: 'AM' },
  { label: '03:00 PM', sub: 'Afternoon Watch', hour: 3, minute: '00', period: 'PM' },
  { label: '06:00 PM', sub: 'Evening Muster', hour: 6, minute: '00', period: 'PM' }
];

const MaritimeDateTimePicker = ({ value, onChange, required }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const parseInitialDate = () => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) return d;
    }
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    return tomorrow;
  };

  const initial = parseInitialDate();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const [selectedDay, setSelectedDay] = useState(initial.getDate());
  const [hour, setHour] = useState(() => {
    const h = initial.getHours() % 12;
    return h === 0 ? 12 : h;
  });
  const [minute, setMinute] = useState(() =>
    String(initial.getMinutes()).padStart(2, '0')
  );
  const [period, setPeriod] = useState(() =>
    initial.getHours() >= 12 ? 'PM' : 'AM'
  );

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOffset = new Date(viewYear, viewMonth, 1).getDay();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const applyPreset = (preset) => {
    setHour(preset.hour);
    setMinute(preset.minute);
    setPeriod(preset.period);
  };

  const handleConfirm = () => {
    let hour24 = Number(hour) % 12;
    if (period === 'PM') hour24 += 12;

    const yyyy = viewYear;
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(selectedDay).padStart(2, '0');
    const hh = String(hour24).padStart(2, '0');
    const min = String(minute).padStart(2, '0');

    const isoLocalString = `${yyyy}-${mm}-${dd}T${hh}:${min}`;
    onChange(isoLocalString);
    setIsOpen(false);
  };

  const formatDisplayValue = () => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return value;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="maritime-dtp" ref={containerRef}>
      <div
        className={`dtp-input-box ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <input
          type="text"
          readOnly
          required={required}
          value={formatDisplayValue()}
          placeholder="Select Vessel Drill Date & Watch Time"
        />
        <span className="dtp-icon">⚓</span>
      </div>

      {isOpen && (
        <div className="dtp-popover">
          <div className="dtp-header">
            <button type="button" onClick={handlePrevMonth} className="dtp-nav-btn">
              ‹
            </button>
            <div className="dtp-month-title">
              <span>{MONTHS[viewMonth]} {viewYear}</span>
              <small>UTC / Vessel Local Schedule</small>
            </div>
            <button type="button" onClick={handleNextMonth} className="dtp-nav-btn">
              ›
            </button>
          </div>

          <div className="dtp-body">
            {/* Left: Calendar Grid */}
            <div className="dtp-calendar-section">
              <div className="dtp-weekdays">
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="dtp-days-grid">
                {Array.from({ length: firstDayOffset }).map((_, i) => (
                  <span key={`empty-${i}`} className="dtp-day-empty" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const cellDate = new Date(viewYear, viewMonth, dayNum);
                  const isPast = cellDate < today;
                  const isSelected = dayNum === selectedDay;

                  return (
                    <button
                      type="button"
                      key={dayNum}
                      disabled={isPast}
                      onClick={() => setSelectedDay(dayNum)}
                      className={`dtp-day-btn ${isSelected ? 'selected' : ''} ${isPast ? 'disabled' : ''}`}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Marine Watch Presets & Time Selector */}
            <div className="dtp-time-section">
              <div className="dtp-section-label">Quick Watch Shifts</div>
              <div className="dtp-presets">
                {WATCH_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.label}
                    className={`dtp-preset-btn ${
                      hour === preset.hour && minute === preset.minute && period === preset.period
                        ? 'active'
                        : ''
                    }`}
                    onClick={() => applyPreset(preset)}
                  >
                    <strong>{preset.label}</strong>
                    <span>{preset.sub}</span>
                  </button>
                ))}
              </div>

              <div className="dtp-section-label" style={{ marginTop: '10px' }}>
                Custom Time
              </div>
              <div className="dtp-time-controls">
                <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}
                    </option>
                  ))}
                </select>
                <span>:</span>
                <select value={minute} onChange={(e) => setMinute(e.target.value)}>
                  {['00', '15', '30', '45'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <div className="dtp-period-toggle">
                  <button
                    type="button"
                    className={period === 'AM' ? 'active' : ''}
                    onClick={() => setPeriod('AM')}
                  >
                    AM
                  </button>
                  <button
                    type="button"
                    className={period === 'PM' ? 'active' : ''}
                    onClick={() => setPeriod('PM')}
                  >
                    PM
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer with Preview & Confirm Button */}
          <div className="dtp-footer">
            <div className="dtp-preview">
              Selected:{' '}
              <strong>
                {String(selectedDay).padStart(2, '0')} {MONTHS[viewMonth].slice(0, 3)} {viewYear},{' '}
                {String(hour).padStart(2, '0')}:{minute} {period}
              </strong>
            </div>
            <div className="dtp-actions">
              <button
                type="button"
                className="dtp-cancel-btn"
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dtp-confirm-btn"
                onClick={handleConfirm}
              >
                ✓ Confirm Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaritimeDateTimePicker;