
import { useState, useEffect } from "react";
import "./App.css";
import StudyPlanner from "./StudyPlanner";
import CalendarImport from "./CalendarImport";
import FocusMode from "./FocusMode";

const STORAGE_KEY = "studenthub-events";

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function shiftDate(dateString, amount) {
  const date = new Date(dateString + "T12:00:00");
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}

function getMonthDays(dateString) {
  const date = new Date(dateString + "T12:00:00");
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(firstDay);
  start.setDate(start.getDate() - start.getDay());

  return Array.from({ length: 42 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    return day;
  });
}

function App() {
  const [selectedTab, setSelectedTab] = useState("Calendar");

  // Shared study plan for Study Planner and Focus Mode
  const [studyPlan, setStudyPlan] = useState([]);

  const [events, setEvents] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [weekStart, setWeekStart] = useState(() =>
    getMonday(new Date())
  );

  const [selectedDate, setSelectedDate] = useState(
    dateKey(new Date())
  );

  const [calendarView, setCalendarView] = useState("Week");
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState("All");

  const [form, setForm] = useState({
    title: "",
    type: "Assignment",
    date: dateKey(new Date()),
    description: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }, [events]);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + i);
    return date;
  });

  const monthDays = getMonthDays(selectedDate);

  const selectedEvents = events
    .filter((event) => event.date === selectedDate)
    .filter((event) => filter === "All" || event.type === filter)
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  const pendingEvents = events.filter((event) => !event.completed);
  const totalEvents = pendingEvents.length;

  const totalTests = pendingEvents.filter(
    (event) => event.type === "Test"
  ).length;

  const completedEvents = events.filter(
    (event) => event.completed
  ).length;

  function changeCalendarDate(amount) {
    if (calendarView === "Week") {
      const next = new Date(weekStart);
      next.setDate(next.getDate() + amount * 7);

      setWeekStart(next);
      setSelectedDate(shiftDate(selectedDate, amount * 7));
    } else if (calendarView === "Month") {
      const current = new Date(selectedDate + "T12:00:00");
      const originalDay = current.getDate();

      current.setDate(1);
      current.setMonth(current.getMonth() + amount);

      const lastDay = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        0
      ).getDate();

      current.setDate(Math.min(originalDay, lastDay));

      const nextDate = dateKey(current);

      setSelectedDate(nextDate);
      setWeekStart(getMonday(current));
    } else {
      const nextDate = shiftDate(selectedDate, amount);

      setSelectedDate(nextDate);
      setWeekStart(getMonday(new Date(nextDate + "T12:00:00")));
    }
  }

  function goToToday() {
    const today = dateKey(new Date());

    setSelectedDate(today);
    setWeekStart(getMonday(new Date()));
  }

  function selectCalendarDate(date) {
    const key = dateKey(date);

    setSelectedDate(key);
    setWeekStart(getMonday(date));
  }

  function openAddModal(date = selectedDate) {
    setForm({
      title: "",
      type: "Assignment",
      date,
      description: "",
    });

    setShowModal(true);
  }

  function addEvent(e) {
    e.preventDefault();

    if (!form.title.trim()) return;

    setEvents((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        ...form,
        title: form.title.trim(),
        completed: false,
      },
    ]);

    setSelectedDate(form.date);
    setWeekStart(
      getMonday(new Date(form.date + "T12:00:00"))
    );

    setShowModal(false);
  }

  function toggleComplete(id) {
    setEvents((current) =>
      current.map((event) =>
        event.id === id
          ? { ...event, completed: !event.completed }
          : event
      )
    );
  }

  function deleteEvent(id) {
    setEvents((current) =>
      current.filter((event) => event.id !== id)
    );

    setStudyPlan((current) =>
      current.filter((task) => task.id !== id)
    );
  }

  const navigation = [
    { name: "Dashboard", icon: "◫" },
    { name: "Calendar", icon: "▦" },
    { name: "Study Planner", icon: "◷" },
    { name: "Focus Mode", icon: "◎" },
    { name: "Import Calendar", icon: "⇧" },
  ];

  const selectedDateObject = new Date(
    selectedDate + "T12:00:00"
  );

  const calendarHeading =
    calendarView === "Week"
      ? weekStart.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })
      : selectedDateObject.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        });

  const dayHeading = selectedDateObject.toLocaleDateString(
    "en-US",
    {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }
  );

  const viewButtonStyle = (view) => ({
    padding: "9px 15px",
    border: "none",
    borderRadius: "8px",
    background:
      calendarView === view ? "#3267e9" : "transparent",
    color: calendarView === view ? "#fff" : "#647084",
    fontWeight: 600,
    fontSize: "13px",
    cursor: "pointer",
    transition: "0.2s",
  });

  return (
    <div className="app">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <span>
            StudentHub<span className="brand-dot">.</span>
          </span>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">WORKSPACE</p>

          {navigation.map((tab) => (
            <button
              key={tab.name}
              className={`nav-button ${
                selectedTab === tab.name ? "active" : ""
              }`}
              onClick={() => setSelectedTab(tab.name)}
            >
              <span className="nav-icon">{tab.icon}</span>
              {tab.name}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-avatar">S</div>
          <div>
            <strong>My Workspace</strong>
            <span>Student account</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">YOUR STUDENT WORKSPACE</p>
            <h1>{selectedTab}</h1>
          </div>

          <div className="topbar-right">
            <div className="today-pill">
              <span className="status-dot" />
              {formatDate(new Date())}
            </div>
            <div className="profile">S</div>
          </div>
        </header>

        {/* DASHBOARD */}
        {selectedTab === "Dashboard" && (
          <>
            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon blue">▤</span>
                <div>
                  <p>Pending tasks</p>
                  <h2>{totalEvents}</h2>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon purple">✎</span>
                <div>
                  <p>Upcoming tests</p>
                  <h2>{totalTests}</h2>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon green">✓</span>
                <div>
                  <p>Completed tasks</p>
                  <h2>{completedEvents}</h2>
                </div>
              </div>
            </section>

            <section className="tasks-card">
              <div className="tasks-heading">
                <div>
                  <p className="eyebrow">YOUR WORKSPACE</p>
                  <h2>Welcome to StudentHub</h2>
                </div>

                <button
                  className="add-button"
                  onClick={() => openAddModal()}
                >
                  + Add event
                </button>
              </div>

              <p style={{ color: "#777", lineHeight: 1.7 }}>
                Stay organized, keep track of assignments, and make time
                for studying. Your calendar and study planner work together
                to help you manage your schoolwork.
              </p>

              <div className="filter-row">
                <button
                  className="filter-button"
                  onClick={() => setSelectedTab("Calendar")}
                >
                  Open Calendar →
                </button>

                <button
                  className="filter-button"
                  onClick={() => setSelectedTab("Study Planner")}
                >
                  Open Study Planner →
                </button>

                <button
                  className="filter-button"
                  onClick={() => setSelectedTab("Import Calendar")}
                >
                  Import School Calendar →
                </button>
              </div>
            </section>

            <section className="tasks-card">
              <div className="tasks-heading">
                <div>
                  <p className="eyebrow">UP NEXT</p>
                  <h2>Upcoming tasks</h2>
                </div>
              </div>

              {pendingEvents.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">▦</div>
                  <h3>You're all caught up!</h3>
                  <p>Your upcoming assignments and tests will appear here.</p>
                </div>
              ) : (
                <div className="event-list">
                  {[...pendingEvents]
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .slice(0, 5)
                    .map((event) => (
                      <div className="event-item" key={event.id}>
                        <div
                          className={`event-type-bar ${event.type.toLowerCase()}`}
                        />
                        <div className="event-info">
                          <strong>{event.title}</strong>
                          <span>
                            {event.type} · {event.date}
                          </span>
                        </div>
                        <button
                          className="complete-check"
                          onClick={() => toggleComplete(event.id)}
                          aria-label="Mark complete"
                        >
                          ✓
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* CALENDAR */}
        {selectedTab === "Calendar" && (
          <>
            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon blue">▤</span>
                <div>
                  <p>Pending tasks</p>
                  <h2>{totalEvents}</h2>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon purple">✎</span>
                <div>
                  <p>Upcoming tests</p>
                  <h2>{totalTests}</h2>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon green">✓</span>
                <div>
                  <p>Completed tasks</p>
                  <h2>{completedEvents}</h2>
                </div>
              </div>
            </section>

            <section className="calendar-card">
              <div className="calendar-heading">
                <div>
                  <p className="eyebrow">YOUR SCHEDULE</p>
                  <h2>{calendarHeading}</h2>
                </div>

                <div className="calendar-actions">
                  <button
                    className="today-button"
                    onClick={goToToday}
                  >
                    Today
                  </button>

                  <button
                    className="arrow-button"
                    onClick={() => changeCalendarDate(-1)}
                    aria-label="Previous"
                  >
                    ‹
                  </button>

                  <button
                    className="arrow-button"
                    onClick={() => changeCalendarDate(1)}
                    aria-label="Next"
                  >
                    ›
                  </button>

                  <button
                    className="add-button"
                    onClick={() => openAddModal()}
                  >
                    + Add event
                  </button>
                </div>
              </div>

              {/* VIEW SELECTOR */}
              <div
                style={{
                  display: "inline-flex",
                  gap: "3px",
                  padding: "4px",
                  background: "#f1f3f7",
                  borderRadius: "10px",
                  marginTop: "12px",
                  marginBottom: "20px",
                }}
              >
                {["Day", "Week", "Month"].map((view) => (
                  <button
                    key={view}
                    onClick={() => setCalendarView(view)}
                    style={viewButtonStyle(view)}
                  >
                    {view}
                  </button>
                ))}
              </div>

              {/* WEEK VIEW */}
              {calendarView === "Week" && (
                <div className="calendar-grid">
                  {weekDays.map((day) => {
                    const key = dateKey(day);
                    const isToday = key === dateKey(new Date());
                    const isSelected = key === selectedDate;

                    const dayEvents = events.filter(
                      (event) => event.date === key
                    );

                    return (
                      <button
                        key={key}
                        className={`day-column ${
                          isSelected ? "selected" : ""
                        }`}
                        onClick={() => selectCalendarDate(day)}
                      >
                        <span className="day-name">
                          {day.toLocaleDateString("en-US", {
                            weekday: "short",
                          })}
                        </span>

                        <span
                          className={`day-number ${
                            isToday ? "today-number" : ""
                          }`}
                        >
                          {day.getDate()}
                        </span>

                        <div className="day-events">
                          {dayEvents.slice(0, 3).map((event) => (
                            <span
                              key={event.id}
                              className={`event-dot ${event.type.toLowerCase()} ${
                                event.completed ? "done" : ""
                              }`}
                              title={event.title}
                            />
                          ))}

                          {dayEvents.length > 3 && (
                            <span className="more-events">
                              +{dayEvents.length - 3}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* MONTH VIEW */}
              {calendarView === "Month" && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                    gap: "5px",
                  }}
                >
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                    (day) => (
                      <div
                        key={day}
                        style={{
                          textAlign: "center",
                          padding: "10px 2px",
                          color: "#8992a1",
                          fontSize: "12px",
                          fontWeight: 600,
                        }}
                      >
                        {day}
                      </div>
                    )
                  )}

                  {monthDays.map((day) => {
                    const key = dateKey(day);
                    const isCurrentMonth =
                      day.getMonth() === selectedDateObject.getMonth();

                    const isToday = key === dateKey(new Date());
                    const isSelected = key === selectedDate;

                    const dayEvents = events.filter(
                      (event) => event.date === key
                    );

                    return (
                      <button
                        key={key}
                        onClick={() => selectCalendarDate(day)}
                        style={{
                          minWidth: 0,
                          minHeight: "92px",
                          padding: "8px 5px",
                          border: isSelected
                            ? "2px solid #3267e9"
                            : "1px solid #edf0f4",
                          borderRadius: "9px",
                          background: isSelected ? "#f0f5ff" : "#fff",
                          cursor: "pointer",
                          textAlign: "left",
                          opacity: isCurrentMonth ? 1 : 0.4,
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "25px",
                            height: "25px",
                            borderRadius: "50%",
                            background: isToday ? "#3267e9" : "transparent",
                            color: isToday ? "#fff" : "#303b4d",
                            fontSize: "12px",
                            fontWeight: isToday || isSelected ? 700 : 500,
                          }}
                        >
                          {day.getDate()}
                        </span>

                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "3px",
                            marginTop: "5px",
                            overflow: "hidden",
                          }}
                        >
                          {dayEvents.slice(0, 2).map((event) => (
                            <span
                              key={event.id}
                              style={{
                                display: "block",
                                padding: "3px 4px",
                                borderRadius: "4px",
                                background:
                                  event.type === "Test"
                                    ? "#f1eaff"
                                    : "#eaf2ff",
                                color:
                                  event.type === "Test"
                                    ? "#8053bd"
                                    : "#3267e9",
                                fontSize: "10px",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                textDecoration: event.completed
                                  ? "line-through"
                                  : "none",
                              }}
                              title={event.title}
                            >
                              {event.title}
                            </span>
                          ))}

                          {dayEvents.length > 2 && (
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#8992a1",
                                paddingLeft: "3px",
                              }}
                            >
                              +{dayEvents.length - 2} more
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* DAY VIEW */}
              {calendarView === "Day" && (
                <div
                  style={{
                    border: "1px solid #e8ebf0",
                    borderRadius: "13px",
                    padding: "28px 20px",
                    background: "#fafbfc",
                    textAlign: "center",
                  }}
                >
                  <p
                    style={{
                      color: "#3267e9",
                      fontWeight: 700,
                      fontSize: "12px",
                      letterSpacing: "1.3px",
                      margin: "0 0 8px",
                    }}
                  >
                    SELECTED DAY
                  </p>

                  <h2
                    style={{
                      color: "#202938",
                      fontSize: "26px",
                      margin: "0 0 8px",
                    }}
                  >
                    {selectedDateObject.getDate()}
                  </h2>

                  <p style={{ color: "#7a8493", margin: 0 }}>
                    {selectedDateObject.toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      gap: "7px",
                      marginTop: "17px",
                      flexWrap: "wrap",
                    }}
                  >
                    {events
                      .filter((event) => event.date === selectedDate)
                      .map((event) => (
                        <span
                          key={event.id}
                          style={{
                            background:
                              event.type === "Test" ? "#f1eaff" : "#eaf2ff",
                            color:
                              event.type === "Test" ? "#8053bd" : "#3267e9",
                            borderRadius: "20px",
                            padding: "6px 11px",
                            fontSize: "12px",
                            fontWeight: 600,
                          }}
                        >
                          {event.type}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {/* LEGEND */}
              <div className="calendar-legend">
                <span>
                  <i className="legend-dot assignment-dot" />
                  Assignment
                </span>
                <span>
                  <i className="legend-dot test-dot" />
                  Test
                </span>
              </div>
            </section>

            {/* SELECTED DAY'S EVENTS */}
            <section className="tasks-card">
              <div className="tasks-heading">
                <div>
                  <p className="eyebrow">YOUR SCHEDULE</p>
                  <h2>
                    {calendarView === "Day"
                      ? dayHeading
                      : formatDate(selectedDateObject)}
                  </h2>
                </div>

                <button
                  className="add-button"
                  onClick={() => openAddModal()}
                >
                  + Add event
                </button>
              </div>

              <div className="filter-row">
                {["All", "Assignment", "Test"].map((item) => (
                  <button
                    key={item}
                    className={`filter-button ${
                      filter === item ? "filter-active" : ""
                    }`}
                    onClick={() => setFilter(item)}
                  >
                    {item === "Assignment"
                      ? "Assignments"
                      : item === "Test"
                      ? "Tests"
                      : item}
                  </button>
                ))}
              </div>

              <div className="event-list">
                {selectedEvents.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">▦</div>
                    <h3>Nothing scheduled</h3>
                    <p>
                      Enjoy the free time or add something to your schedule.
                    </p>

                    <button
                      className="add-button"
                      onClick={() => openAddModal()}
                    >
                      + Add your first event
                    </button>
                  </div>
                ) : (
                  selectedEvents.map((event) => (
                    <div
                      className={`event-item ${
                        event.completed ? "completed" : ""
                      }`}
                      key={event.id}
                    >
                      <button
                        className={`complete-check ${
                          event.completed ? "checked" : ""
                        }`}
                        onClick={() => toggleComplete(event.id)}
                        aria-label="Toggle completion"
                      >
                        {event.completed ? "✓" : ""}
                      </button>

                      <div
                        className={`event-type-bar ${event.type.toLowerCase()}`}
                      />

                      <div className="event-info">
                        <strong>{event.title}</strong>
                        <span>{event.type}</span>

                        {event.description && (
                          <p>{event.description}</p>
                        )}
                      </div>

                      <button
                        className="delete-button"
                        onClick={() => deleteEvent(event.id)}
                        aria-label="Delete event"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        {/* SMART STUDY PLANNER */}
        {selectedTab === "Study Planner" && (
          <StudyPlanner
            events={events}
            setEvents={setEvents}
            plan={studyPlan}
            setPlan={setStudyPlan}
          />
        )}

        {/* SCHOOL CALENDAR IMPORT */}
        {selectedTab === "Import Calendar" && (
          <CalendarImport
            events={events}
            setEvents={setEvents}
          />
        )}

        {/* FOCUS MODE */}
       <div style={{ display: selectedTab === "Focus Mode" ? "block" : "none" }}>
  <FocusMode
    events={events}
    setEvents={setEvents}
    plan={studyPlan}
    setPlan={setStudyPlan}
  />
</div>
      </main>

      {/* ADD EVENT MODAL */}
      {showModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowModal(false)}
        >
          <form
            className="event-modal"
            onSubmit={addEvent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <p className="eyebrow">STUDENTHUB CALENDAR</p>
                <h2>Add an event</h2>
              </div>

              <button
                type="button"
                className="close-button"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <label>Event title</label>
            <input
              autoFocus
              required
              placeholder="e.g. Biology worksheet"
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
            />

            <label>Event type</label>
            <div className="type-options">
              {["Assignment", "Test"].map((type) => (
                <button
                  type="button"
                  key={type}
                  className={`type-option ${
                    form.type === type ? "type-selected" : ""
                  } ${type.toLowerCase()}`}
                  onClick={() => setForm({ ...form, type })}
                >
                  <span>{type === "Test" ? "✎" : "▤"}</span>
                  {type}
                </button>
              ))}
            </div>

            <label>Due date</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) =>
                setForm({ ...form, date: e.target.value })
              }
            />

            <label>Description (optional)</label>
            <textarea
              placeholder="Add some details..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />

            <button
              type="submit"
              className="add-button modal-submit"
            >
              Save event
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
