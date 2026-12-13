
import { useEffect, useRef, useState } from "react";

function estimateMinutes(task) {
  const text = `${task.title} ${task.description || ""}`.toLowerCase();

  if (text.includes("essay") || text.includes("project")) return 60;
  if (text.includes("test") || text.includes("exam") || text.includes("study")) return 45;
  if (text.includes("reading") || text.includes("chapter")) return 30;
  if (text.includes("worksheet") || text.includes("homework")) return 25;

  return 30;
}

function getClockTime(start, offsetMinutes) {
  const [hours, minutes] = start.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes + offsetMinutes, 0, 0);

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatTimer(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function StudyPlanner({ events, setEvents, plan, setPlan }) {
  const today = getToday();

  const tasks = events.filter((event) => {
    const type = String(event.type).toLowerCase();

    return (
      !event.completed &&
      event.date >= today &&
      ["assignment", "test"].includes(type)
    );
  });

  const [availableMinutes, setAvailableMinutes] = useState(60);
  const [startTime, setStartTime] = useState("16:00");
  const [activeTask, setActiveTask] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  const [selectedTaskIds, setSelectedTaskIds] = useState(() =>
    tasks.map((task) => task.id)
  );

  const knownTaskIds = useRef(new Set(tasks.map((task) => task.id)));

  // Automatically select newly added tasks and remove unavailable ones.
  useEffect(() => {
    const currentIds = new Set(tasks.map((task) => task.id));

    setSelectedTaskIds((current) => {
      const next = current.filter((id) => currentIds.has(id));

      tasks.forEach((task) => {
        if (!knownTaskIds.current.has(task.id)) {
          next.push(task.id);
        }
      });

      const uniqueNext = [...new Set(next)];

      if (
        uniqueNext.length === current.length &&
        uniqueNext.every((id, index) => id === current[index])
      ) {
        return current;
      }

      return uniqueNext;
    });

    knownTaskIds.current = currentIds;
  }, [events]);

  // Add estimated times and priorities to new assignments.
  useEffect(() => {
    setEvents((currentEvents) =>
      currentEvents.map((event) => {
        if (
          ["assignment", "test"].includes(String(event.type).toLowerCase()) &&
          !event.estimatedMinutes
        ) {
          return {
            ...event,
            estimatedMinutes: estimateMinutes(event),
            priority: event.priority || "Medium",
          };
        }

        return event;
      })
    );
  }, [events.length, setEvents]);

  // Countdown timer.
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          setTimerFinished(true);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  function updateTask(id, changes) {
    setEvents((currentEvents) =>
      currentEvents.map((event) =>
        event.id === id ? { ...event, ...changes } : event
      )
    );
  }

  function toggleTask(id) {
    setSelectedTaskIds((current) =>
      current.includes(id)
        ? current.filter((taskId) => taskId !== id)
        : [...current, id]
    );
  }

  function selectAll() {
    setSelectedTaskIds(tasks.map((task) => task.id));
  }

  function deselectAll() {
    setSelectedTaskIds([]);
  }

  function createPlan() {
    let remaining = Math.max(0, Number(availableMinutes) || 0);

    const selectedTasks = tasks
      .filter((task) => selectedTaskIds.includes(task.id));

    const sortedTasks = [...selectedTasks].sort((a, b) => {
      const dateA = a.date || "9999-12-31";
      const dateB = b.date || "9999-12-31";

      if (dateA !== dateB) {
        return dateA.localeCompare(dateB);
      }

      const priorityOrder = { High: 0, Medium: 1, Low: 2 };

      return (
        (priorityOrder[a.priority] ?? 1) -
        (priorityOrder[b.priority] ?? 1)
      );
    });

    const newPlan = [];

    sortedTasks.forEach((task) => {
      if (remaining <= 0) return;

      const duration = Math.max(
        5,
        Number(task.estimatedMinutes) || 30
      );

      const allocated = Math.min(duration, remaining);

      newPlan.push({
        ...task,
        allocatedMinutes: allocated,
        isPartial: allocated < duration,
      });

      remaining -= allocated;
    });

    setPlan(newPlan);
  }

  function startTimer(task) {
    setActiveTask(task);
    setSecondsLeft(task.allocatedMinutes * 60);
    setTimerFinished(false);
    setIsRunning(true);
  }

  function completeTask(id) {
    updateTask(id, { completed: true });
    setPlan((current) => current.filter((task) => task.id !== id));

    if (activeTask?.id === id) {
      setActiveTask(null);
      setIsRunning(false);
      setSecondsLeft(0);
      setTimerFinished(false);
    }
  }

  const totalPlanned = plan.reduce(
    (total, task) => total + task.allocatedMinutes,
    0
  );

  const selectedCount = tasks.filter((task) =>
    selectedTaskIds.includes(task.id)
  ).length;

  const styles = {
    card: {
      background: "#fff",
      border: "1px solid #e8ebf0",
      borderRadius: "16px",
      padding: "22px",
      marginBottom: "18px",
    },
    input: {
      padding: "11px 12px",
      border: "1px solid #e1e5eb",
      borderRadius: "9px",
      fontSize: "14px",
      background: "#fff",
      color: "#202938",
    },
    button: {
      background: "#3267e9",
      color: "#fff",
      border: "none",
      borderRadius: "9px",
      padding: "11px 17px",
      fontWeight: 600,
      cursor: "pointer",
    },
    secondaryButton: {
      background: "#edf2ff",
      color: "#3267e9",
      border: "none",
      borderRadius: "9px",
      padding: "10px 14px",
      fontWeight: 600,
      cursor: "pointer",
    },
    muted: {
      color: "#7a8493",
      fontSize: "13px",
    },
  };

  return (
    <div style={{ maxWidth: "900px" }}>
      {/* HEADER */}
      <div style={{ marginBottom: "26px" }}>
        <p style={{
          color: "#3267e9",
          fontSize: "11px",
          fontWeight: 700,
          letterSpacing: "1.5px",
          marginBottom: "7px"
        }}>
          STUDY SMARTER
        </p>

        <h1 style={{
          fontSize: "28px",
          color: "#202938",
          margin: "0 0 7px"
        }}>
          Smart Study Planner
        </h1>

        <p style={{ color: "#7a8493", fontSize: "14px" }}>
          Choose what you want to work on and build your own study session.
        </p>
      </div>

      {/* STUDY TIME SETTINGS */}
      <div style={styles.card}>
        <h3 style={{ marginTop: 0, color: "#202938" }}>
          Plan your study session
        </h3>

        <p style={styles.muted}>
          How much time do you have available?
        </p>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "14px",
          flexWrap: "wrap"
        }}>
          <div>
            <label style={styles.muted}>Available minutes</label>
            <input
              type="number"
              min="5"
              max="600"
              value={availableMinutes}
              onChange={(e) => setAvailableMinutes(e.target.value)}
              style={{ ...styles.input, width: "110px", display: "block", marginTop: "6px" }}
            />
          </div>

          <div>
            <label style={styles.muted}>Start time</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              style={{ ...styles.input, display: "block", marginTop: "6px" }}
            />
          </div>

          <button
            onClick={createPlan}
            disabled={selectedCount === 0}
            style={{
              ...styles.button,
              alignSelf: "end",
              opacity: selectedCount === 0 ? 0.5 : 1,
              cursor: selectedCount === 0 ? "not-allowed" : "pointer"
            }}
          >
            Generate study session →
          </button>
        </div>
      </div>

      {/* TASK SELECTION */}
      <div style={styles.card}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          flexWrap: "wrap"
        }}>
          <div>
            <h3 style={{ margin: "0 0 5px", color: "#202938" }}>
              Choose what to work on
            </h3>

            <p style={styles.muted}>
              {selectedCount} of {tasks.length} tasks selected
            </p>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={selectAll} style={styles.secondaryButton}>
              Select all
            </button>

            <button onClick={deselectAll} style={styles.secondaryButton}>
              Deselect all
            </button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <p style={styles.muted}>
            No upcoming assignments or tests. Add some to your calendar to see them here.
          </p>
        ) : (
          tasks.map((task) => {
            const isSelected = selectedTaskIds.includes(task.id);

            return (
              <div
                key={task.id}
                style={{
                  padding: "16px 0",
                  borderBottom: "1px solid #edf0f4",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "14px",
                  flexWrap: "wrap",
                  opacity: isSelected ? 1 : 0.55
                }}
              >
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  flex: 1,
                  minWidth: "180px"
                }}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleTask(task.id)}
                    aria-label={`Select ${task.title}`}
                    style={{
                      width: "18px",
                      height: "18px",
                      cursor: "pointer",
                      accentColor: "#3267e9"
                    }}
                  />

                  <div>
                    <strong style={{ color: "#202938" }}>
                      {task.title}
                    </strong>

                    <div style={styles.muted}>
                      {task.type} · Due {task.date || "No date"}
                    </div>
                  </div>
                </div>

                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap"
                }}>
                  <input
                    aria-label={`Estimated minutes for ${task.title}`}
                    type="number"
                    min="5"
                    max="600"
                    value={task.estimatedMinutes || 30}
                    onChange={(e) =>
                      updateTask(task.id, {
                        estimatedMinutes: Math.max(
                          5,
                          Number(e.target.value) || 5
                        )
                      })
                    }
                    style={{ ...styles.input, width: "75px" }}
                  />

                  <select
                    aria-label={`Priority for ${task.title}`}
                    value={task.priority || "Medium"}
                    onChange={(e) =>
                      updateTask(task.id, { priority: e.target.value })
                    }
                    style={styles.input}
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>
              </div>
            );
          })
        )}

        <p style={{ ...styles.muted, marginBottom: 0, marginTop: 14 }}>
          Only checked tasks will be included in your generated study session.
          You can edit their estimated times and priorities.
        </p>
      </div>

      {/* VISUAL TIMELINE */}
      <div style={styles.card}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap"
        }}>
          <div>
            <h3 style={{ margin: "0 0 5px", color: "#202938" }}>
              Your study timeline
            </h3>

            <p style={styles.muted}>
              {plan.length
                ? `${totalPlanned} minutes scheduled`
                : "Your personalized study session will appear here."}
            </p>
          </div>

          {plan.length > 0 && (
            <span style={{
              background: "#eaf1ff",
              color: "#3267e9",
              borderRadius: "20px",
              padding: "7px 12px",
              fontSize: "12px",
              fontWeight: 700
            }}>
              {plan.length} tasks
            </span>
          )}
        </div>

        {plan.length === 0 ? (
          <div style={{
            background: "#f7f8fa",
            borderRadius: "12px",
            padding: "28px 18px",
            textAlign: "center",
            marginTop: "15px"
          }}>
            <div style={{ fontSize: "30px", marginBottom: "10px" }}>
              📅
            </div>

            <strong style={{ color: "#202938" }}>
              Ready when you are
            </strong>

            <p style={styles.muted}>
              Select your tasks, set your available time, and generate your session.
            </p>
          </div>
        ) : (
          <div style={{ marginTop: "20px" }}>
            {plan.map((task, index) => {
              const offset = plan
                .slice(0, index)
                .reduce((total, item) => total + item.allocatedMinutes, 0);

              const start = getClockTime(startTime, offset);
              const end = getClockTime(
                startTime,
                offset + task.allocatedMinutes
              );

              return (
                <div
                  key={task.id}
                  style={{
                    display: "flex",
                    gap: "15px",
                    marginBottom: "13px",
                    alignItems: "stretch"
                  }}
                >
                  <div style={{
                    width: "85px",
                    flexShrink: 0,
                    paddingTop: "14px"
                  }}>
                    <strong style={{ fontSize: "12px", color: "#3267e9" }}>
                      {start}
                    </strong>

                    <p style={{ ...styles.muted, marginTop: "4px" }}>
                      {end}
                    </p>
                  </div>

                  <div style={{
                    flex: 1,
                    minWidth: 0,
                    background: index % 3 === 0
                      ? "#edf3ff"
                      : index % 3 === 1
                        ? "#eaf7f0"
                        : "#f3efff",
                    borderRadius: "12px",
                    padding: "15px",
                    borderLeft: `4px solid ${
                      index % 3 === 0
                        ? "#3267e9"
                        : index % 3 === 1
                          ? "#35a36b"
                          : "#9270db"
                    }`
                  }}>
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "10px",
                      flexWrap: "wrap"
                    }}>
                      <strong style={{ color: "#202938" }}>
                        {task.title}
                      </strong>

                      <span style={{ ...styles.muted, color: "#485568" }}>
                        {task.allocatedMinutes} min
                      </span>
                    </div>

                    {task.isPartial && (
                      <p style={{ ...styles.muted, margin: "6px 0 0" }}>
                        Partial session — you may need more time later.
                      </p>
                    )}

                    <button
                      onClick={() => startTimer(task)}
                      style={{
                        ...styles.secondaryButton,
                        marginTop: "12px"
                      }}
                    >
                      Start this task
                    </button>
                  </div>
                </div>
              );
            })}

            {totalPlanned < Number(availableMinutes) && (
              <p style={styles.muted}>
                You have {Number(availableMinutes) - totalPlanned} minutes left over.
              </p>
            )}
          </div>
        )}
      </div>

      {/* COUNTDOWN TIMER */}
      {activeTask && (
        <div style={{
          ...styles.card,
          textAlign: "center",
          border: "1px solid #dce6ff"
        }}>
          <p style={{
            color: "#3267e9",
            fontSize: "11px",
            letterSpacing: "1.5px",
            fontWeight: 700
          }}>
            FOCUS SESSION
          </p>

          <h3 style={{ color: "#202938" }}>
            {activeTask.title}
          </h3>

          <div style={{
            fontSize: "58px",
            fontWeight: 700,
            color: "#3267e9",
            margin: "15px 0"
          }}>
            {formatTimer(secondsLeft)}
          </div>

          {timerFinished && (
            <p style={{ color: "#16834a", fontWeight: 600 }}>
              Session complete! Great work.
            </p>
          )}

          <div style={{
            display: "flex",
            justifyContent: "center",
            gap: "10px",
            flexWrap: "wrap"
          }}>
            <button
              onClick={() => setIsRunning((running) => !running)}
              disabled={secondsLeft === 0}
              style={styles.button}
            >
              {isRunning ? "Pause" : "Resume"}
            </button>

            <button
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(activeTask.allocatedMinutes * 60);
                setTimerFinished(false);
              }}
              style={styles.secondaryButton}
            >
              Reset
            </button>

            <button
              onClick={() => completeTask(activeTask.id)}
              style={{
                ...styles.secondaryButton,
                background: "#e8f7ef",
                color: "#16834a"
              }}
            >
              Mark complete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
