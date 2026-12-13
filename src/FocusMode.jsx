
import { useEffect, useState } from "react";

function formatTimer(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function FocusMode({ events, setEvents, plan, setPlan }) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const [timerMode, setTimerMode] = useState("focus");
  const [checklist, setChecklist] = useState([]);
  const [newStep, setNewStep] = useState("");

  const currentTask = plan.length > 0 ? plan[0] : null;

  const allocatedMinutes = currentTask?.allocatedMinutes || 25;

  // Reset timer whenever the current assignment changes
  useEffect(() => {
    setIsRunning(false);
    setTimerFinished(false);
    setTimerMode("focus");
    setSecondsLeft(allocatedMinutes * 60);
    setChecklist([]);
    setNewStep("");
  }, [currentTask?.id, currentTask?.allocatedMinutes]);

  // Countdown timer
  useEffect(() => {
    if (!isRunning) return;

    if (secondsLeft <= 0) {
      setIsRunning(false);
      setTimerFinished(true);
      return;
    }

    const interval = setInterval(() => {
      setSecondsLeft((current) => current - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, secondsLeft]);

  function startTimer() {
    if (!currentTask || secondsLeft <= 0) return;

    setTimerFinished(false);
    setIsRunning(true);
  }

  function pauseTimer() {
    setIsRunning(false);
  }

  function resetTimer() {
    setIsRunning(false);
    setTimerFinished(false);

    if (timerMode === "break") {
      setTimerMode("focus");
      setSecondsLeft(allocatedMinutes * 60);
    } else {
      setSecondsLeft(allocatedMinutes * 60);
    }
  }

  function startBreak() {
    setIsRunning(false);
    setTimerMode("break");
    setSecondsLeft(5 * 60);
    setTimerFinished(false);
    setIsRunning(true);
  }

  function endBreak() {
    setIsRunning(false);
    setTimerMode("focus");
    setTimerFinished(false);
    setSecondsLeft(allocatedMinutes * 60);
  }

  function nextTask() {
    setIsRunning(false);
    setPlan((current) => current.slice(1));
  }

  function completeTask() {
    if (!currentTask) return;

    setEvents((current) =>
      current.map((event) =>
        event.id === currentTask.id
          ? { ...event, completed: true }
          : event
      )
    );

    setIsRunning(false);
    setPlan((current) => current.slice(1));
  }

  function addChecklistStep(e) {
    e.preventDefault();

    if (!newStep.trim()) return;

    setChecklist((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        text: newStep.trim(),
        completed: false,
      },
    ]);

    setNewStep("");
  }

  function toggleChecklistStep(id) {
    setChecklist((current) =>
      current.map((step) =>
        step.id === id
          ? { ...step, completed: !step.completed }
          : step
      )
    );
  }

  function deleteChecklistStep(id) {
    setChecklist((current) =>
      current.filter((step) => step.id !== id)
    );
  }

  const completedSteps = checklist.filter(
    (step) => step.completed
  ).length;

  const progress =
    checklist.length > 0
      ? (completedSteps / checklist.length) * 100
      : 0;

  // Empty state
  if (!currentTask) {
    return (
      <div className="tasks-card">
        <div className="empty-state">
          <div className="empty-icon">◎</div>
          <h2>No active study session</h2>
          <p>
            Generate a study session in your Study Planner first.
            Your assignments will automatically appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: "22px" }}>
      {/* HEADER */}
      <section className="tasks-card">
        <div className="tasks-heading">
          <div>
            <p className="eyebrow">STAY PRODUCTIVE</p>
            <h2>Your Focus Session</h2>
          </div>

          <span
            style={{
              background: "#eaf2ff",
              color: "#3267e9",
              padding: "7px 12px",
              borderRadius: "20px",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            {plan.length} remaining
          </span>
        </div>

        <p style={{ color: "#8992a1", marginTop: "8px" }}>
          Follow your generated study schedule one assignment at a time.
        </p>
      </section>

      {/* TIMER */}
      <section
        className="tasks-card"
        style={{
          textAlign: "center",
          padding: "40px 25px",
        }}
      >
        <p className="eyebrow">
          {timerMode === "break" ? "TAKE A BREAK" : "CURRENT TASK"}
        </p>

        <h2
          style={{
            fontSize: "23px",
            color: "#202938",
            margin: "12px 0",
          }}
        >
          {timerMode === "break"
            ? "Recharge your mind"
            : currentTask.title}
        </h2>

        <div
          style={{
            fontSize: "68px",
            fontWeight: 700,
            letterSpacing: "-3px",
            color: timerFinished ? "#16a36a" : "#3267e9",
            margin: "20px 0",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatTimer(secondsLeft)}
        </div>

        <p style={{ color: "#8992a1", fontSize: "13px" }}>
          {timerMode === "break"
            ? "5-minute break"
            : `${allocatedMinutes} minute study session`}
        </p>

        {timerFinished && (
          <div
            style={{
              background: "#eaf8f0",
              color: "#168653",
              padding: "12px",
              borderRadius: "9px",
              margin: "20px auto",
              maxWidth: "350px",
              fontWeight: 600,
            }}
          >
            {timerMode === "break"
              ? "Break finished! Ready to focus again?"
              : "Study session finished! Great work."}
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "10px",
            flexWrap: "wrap",
            marginTop: "25px",
          }}
        >
          {!timerFinished && (
            <>
              {!isRunning ? (
                <button
                  className="add-button"
                  onClick={startTimer}
                  disabled={secondsLeft <= 0}
                >
                  {secondsLeft === allocatedMinutes * 60 &&
                  timerMode === "focus"
                    ? "Start Focus"
                    : "Resume"}
                </button>
              ) : (
                <button
                  className="add-button"
                  onClick={pauseTimer}
                >
                  Pause
                </button>
              )}

              <button
                className="filter-button"
                onClick={resetTimer}
              >
                Reset
              </button>
            </>
          )}

          {timerFinished && timerMode === "focus" && (
            <>
              <button
                className="add-button"
                onClick={nextTask}
              >
                Next assignment →
              </button>

              <button
                className="filter-button"
                onClick={startBreak}
              >
                Take a 5-minute break
              </button>
            </>
          )}

          {timerFinished && timerMode === "break" && (
            <button
              className="add-button"
              onClick={endBreak}
            >
              Back to studying
            </button>
          )}
        </div>
      </section>

      {/* CURRENT TASK CHECKLIST */}
      {timerMode === "focus" && (
        <section className="tasks-card">
          <div className="tasks-heading">
            <div>
              <p className="eyebrow">TASK BREAKDOWN</p>
              <h2>My checklist</h2>
            </div>

            <span style={{ color: "#8992a1", fontSize: "13px" }}>
              {completedSteps}/{checklist.length} completed
            </span>
          </div>

          <div
            style={{
              height: "7px",
              background: "#edf0f4",
              borderRadius: "10px",
              margin: "16px 0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: "100%",
                background: "#3267e9",
                borderRadius: "10px",
                transition: "width 0.2s",
              }}
            />
          </div>

          <form
            onSubmit={addChecklistStep}
            style={{
              display: "flex",
              gap: "10px",
              marginBottom: "18px",
            }}
          >
            <input
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              placeholder="Add a step..."
              style={{
                flex: 1,
                minWidth: 0,
                padding: "12px",
                border: "1px solid #e3e7ed",
                borderRadius: "8px",
              }}
            />

            <button
              type="submit"
              className="add-button"
            >
              Add
            </button>
          </form>

          {checklist.length === 0 ? (
            <p style={{ color: "#8992a1", fontSize: "13px" }}>
              Break this assignment into smaller steps to stay organized.
            </p>
          ) : (
            <div className="event-list">
              {checklist.map((step) => (
                <div
                  key={step.id}
                  className="event-item"
                  style={{ display: "flex", alignItems: "center" }}
                >
                  <input
                    type="checkbox"
                    checked={step.completed}
                    onChange={() => toggleChecklistStep(step.id)}
                    style={{ width: "17px", height: "17px" }}
                  />

                  <span
                    style={{
                      flex: 1,
                      color: "#303b4d",
                      textDecoration: step.completed
                        ? "line-through"
                        : "none",
                      opacity: step.completed ? 0.5 : 1,
                    }}
                  >
                    {step.text}
                  </span>

                  <button
                    className="delete-button"
                    onClick={() => deleteChecklistStep(step.id)}
                    type="button"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* STUDY SESSION QUEUE */}
      <section className="tasks-card">
        <div className="tasks-heading">
          <div>
            <p className="eyebrow">YOUR GENERATED SCHEDULE</p>
            <h2>Remaining assignments</h2>
          </div>
        </div>

        <div className="event-list">
          {plan.map((task, index) => (
            <div
              className="event-item"
              key={task.id}
              style={{
                background: index === 0 ? "#f0f5ff" : "transparent",
                borderRadius: "9px",
                padding: "12px",
              }}
            >
              <div
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "50%",
                  background: index === 0 ? "#3267e9" : "#edf0f4",
                  color: index === 0 ? "#fff" : "#647084",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "12px",
                }}
              >
                {index + 1}
              </div>

              <div className="event-info">
                <strong>{task.title}</strong>
                <span>
                  {task.allocatedMinutes} minutes
                  {task.isPartial ? " · Partial session" : ""}
                </span>
              </div>

              {index === 0 && (
                <span
                  style={{
                    color: "#3267e9",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  CURRENT
                </span>
              )}
            </div>
          ))}
        </div>

        <button
          className="filter-button"
          style={{ marginTop: "18px" }}
          onClick={completeTask}
        >
          ✓ Mark current assignment complete
        </button>
      </section>
    </div>
  );
}
