
import { useState } from "react";

function unfoldICS(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");
}

function getValue(lines, key) {
  const line = lines.find((item) =>
    item.startsWith(key + ":") || item.startsWith(key + ";")
  );

  if (!line) return "";

  return line.substring(line.indexOf(":") + 1)
    .replace(/\\n/g, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function parseDate(value) {
  if (!value) return "";

  const date = value.substring(0, 8);

  if (!/^\d{8}$/.test(date)) return "";

  return `${date.substring(0, 4)}-${date.substring(4, 6)}-${date.substring(6, 8)}`;
}

function parseICS(text) {
  const lines = unfoldICS(text);
  const events = [];
  let current = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = [];
    } else if (line === "END:VEVENT" && current) {
      const summary = getValue(current, "SUMMARY");
      const startLine = current.find((item) =>
        item.startsWith("DTSTART:")
        || item.startsWith("DTSTART;")
      );

      const startValue = startLine
        ? startLine.substring(startLine.indexOf(":") + 1)
        : "";

      const date = parseDate(startValue);

      if (summary && date) {
        const isTest = /\b(test|exam|quiz)\b/i.test(summary);

        events.push({
          id: `${Date.now()}-${events.length}`,
          externalId: getValue(current, "UID"),
          title: summary,
          type: isTest ? "Test" : "Assignment",
          date,
          description: getValue(current, "DESCRIPTION"),
          location: getValue(current, "LOCATION"),
          completed: false,
          selected: true,
        });
      }

      current = null;
    } else if (current) {
      current.push(line);
    }
  }

  return events;
}

export default function CalendarImport({ events, setEvents }) {
  const [preview, setPreview] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function handleFile(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setMessage("");
    setPreview([]);

    if (!file.name.toLowerCase().endsWith(".ics")) {
      setError("Please select an .ics calendar file.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const parsed = parseICS(reader.result);

        if (parsed.length === 0) {
          setError("No usable calendar events were found in this file.");
          return;
        }

        setPreview(parsed);
      } catch {
        setError("Something went wrong reading this calendar file.");
      }
    };

    reader.onerror = () => {
      setError("The calendar file could not be read.");
    };

    reader.readAsText(file);
  }

  function toggleEvent(id) {
    setPreview((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, selected: !item.selected }
          : item
      )
    );
  }

  function changeType(id, type) {
    setPreview((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, type } : item
      )
    );
  }

  function importEvents() {
    const selected = preview.filter((item) => item.selected);

    const existingIds = new Set(
      events.map((item) => item.externalId).filter(Boolean)
    );

    const newEvents = selected
      .filter((item) => !item.externalId || !existingIds.has(item.externalId))
      .map(({ selected: ignored, ...item }) => item);

    if (newEvents.length === 0) {
      setMessage("All selected events have already been imported.");
      return;
    }

    setEvents((previous) => [...previous, ...newEvents]);
    setMessage(`Successfully imported ${newEvents.length} events!`);
    setPreview([]);
  }

  const selectedCount = preview.filter((item) => item.selected).length;

  return (
    <div style={{ maxWidth: 850, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 25, marginBottom: 8 }}>
          Import School Calendar
        </h2>
        <p style={{ color: "#777", fontSize: 14 }}>
          Import assignments, tests, and other events from your school's
          calendar.
        </p>
      </div>

      <div style={{
        background: "white",
        border: "1px solid #e8e8ed",
        borderRadius: 14,
        padding: 24,
        marginBottom: 20
      }}>
        <h3 style={{ marginTop: 0 }}>Upload calendar file</h3>

        <p style={{ color: "#777", fontSize: 13 }}>
          Choose the .ics file you downloaded from your school calendar.
          Your file is read directly in your browser.
        </p>

        <input
          type="file"
          accept=".ics,text/calendar"
          onChange={handleFile}
        />

        {error && (
          <p style={{ color: "#dc4545", marginBottom: 0 }}>{error}</p>
        )}

        {message && (
          <p style={{ color: "#238653", marginBottom: 0 }}>{message}</p>
        )}
      </div>

      {preview.length > 0 && (
        <div style={{
          background: "white",
          border: "1px solid #e8e8ed",
          borderRadius: 14,
          padding: 24
        }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12
          }}>
            <div>
              <h3 style={{ margin: 0 }}>Preview events</h3>
              <p style={{ color: "#777", fontSize: 13 }}>
                Select the events you want to add.
              </p>
            </div>

            <span style={{ color: "#777", fontSize: 13 }}>
              {selectedCount} selected
            </span>
          </div>

          {preview.map((item) => {
            const duplicate = item.externalId &&
              events.some((event) => event.externalId === item.externalId);

            return (
              <div
                key={item.id}
                style={{
                  borderTop: "1px solid #eee",
                  padding: "16px 0",
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start"
                }}
              >
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={() => toggleEvent(item.id)}
                  style={{ marginTop: 5 }}
                />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{item.title}</strong>

                  <p style={{
                    color: "#777",
                    fontSize: 13,
                    margin: "5px 0 10px"
                  }}>
                    {item.date}
                    {item.location ? ` · ${item.location}` : ""}
                  </p>

                  <select
                    value={item.type}
                    onChange={(event) =>
                      changeType(item.id, event.target.value)
                    }
                    style={{
                      padding: "7px 10px",
                      border: "1px solid #ddd",
                      borderRadius: 7
                    }}
                  >
                    <option value="Assignment">Assignment</option>
                    <option value="Test">Test</option>
                  </select>

                  {duplicate && (
                    <p style={{ color: "#c17b25", fontSize: 12 }}>
                      This event appears to have already been imported.
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          <button
            onClick={importEvents}
            disabled={selectedCount === 0}
            style={{
              background: "#3569e8",
              color: "white",
              border: "none",
              borderRadius: 9,
              padding: "12px 20px",
              fontWeight: 600,
              cursor: "pointer",
              opacity: selectedCount === 0 ? 0.5 : 1
            }}
          >
            Import {selectedCount} events
          </button>
        </div>
      )}
    </div>
  );
}
