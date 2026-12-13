
import { useState } from "react";

function unfoldICS(text) {
  return text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");
}

function decodeText(value = "") {
  return value
    .replace(/\\[nN]/g, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function getProperty(lines, name) {
  const line = lines.find((item) =>
    item.startsWith(name + ":") ||
    item.startsWith(name + ";")
  );

  if (!line) return null;

  const colon = line.indexOf(":");
  if (colon === -1) return null;

  const left = line.substring(0, colon);
  const value = line.substring(colon + 1);

  const params = {};
  left.split(";").slice(1).forEach((part) => {
    const index = part.indexOf("=");
    if (index !== -1) {
      params[part.substring(0, index).toUpperCase()] =
        part.substring(index + 1).replace(/^"|"$/g, "");
    }
  });

  return { value, params };
}

function parseDate(property) {
  if (!property?.value) return "";

  const value = property.value.trim();

  // All-day event: YYYYMMDD
  if (/^\d{8}$/.test(value)) {
    return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
  }

  // Date-time event: YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
  const match = value.match(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/
  );

  if (!match) return "";

  const [, year, month, day, hour, minute, second = "00", utc] = match;

  // UTC timestamps are converted to the student's local date.
  if (utc) {
    const date = new Date(
      Date.UTC(+year, +month - 1, +day, +hour, +minute, +second)
    );

    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
  }

  // Floating local date-times retain their calendar date.
  return `${year}-${month}-${day}`;
}

function parseICS(text) {
  const lines = unfoldICS(text);
  const events = [];
  let current = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = [];
      continue;
    }

    if (line === "END:VEVENT" && current) {
      const summary = decodeText(
        getProperty(current, "SUMMARY")?.value
      );

      const start = getProperty(current, "DTSTART");
      const date = parseDate(start);

      const description = decodeText(
        getProperty(current, "DESCRIPTION")?.value
      );

      const location = decodeText(
        getProperty(current, "LOCATION")?.value
      );

      const uid = getProperty(current, "UID")?.value || "";

      if (summary && date) {
        const isTest = /\b(test|exam|quiz|midterm|final)\b/i.test(summary);

        events.push({
          id: crypto.randomUUID(),
          externalId: uid,
          title: summary,
          type: isTest ? "Test" : "Assignment",
          date,
          description,
          location,
          completed: false,
          selected: true,
        });
      }

      current = null;
      continue;
    }

    if (current) {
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
          setError(
            "No usable events found. Make sure this is a valid calendar export."
          );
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
      .filter(
        (item) =>
          !item.externalId || !existingIds.has(item.externalId)
      )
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
          Import assignments, tests, and events from almost any
          school calendar that supports standard iCalendar exports.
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
          Upload a standard .ics file from Canvas, Google Calendar,
          Outlook, or another school calendar.
          Your file is read directly in your browser.
        </p>

        <input
          type="file"
          accept=".ics,text/calendar"
          onChange={handleFile}
        />

        {error && (
          <p style={{ color: "#dc4545", marginBottom: 0 }}>
            {error}
          </p>
        )}

        {message && (
          <p style={{ color: "#238653", marginBottom: 0 }}>
            {message}
          </p>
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
              events.some(
                (event) => event.externalId === item.externalId
              );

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

                  {item.description && (
                    <p style={{
                      color: "#777",
                      fontSize: 13,
                      whiteSpace: "pre-wrap"
                    }}>
                      {item.description}
                    </p>
                  )}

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
