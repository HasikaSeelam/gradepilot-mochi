
import { useEffect, useState } from "react";
import "./AssignmentPlanner.css";

const STORAGE_KEY = "gradepilot-mochi-assignments-v1";

const TYPES = ["Assignment", "Quiz", "Exam", "Project", "Other"];

const emptyForm = {
  title: "",
  course: "",
  type: "Assignment",
  dueDate: "",
};

function readTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved)
      ? saved.filter(
          (task) =>
            task &&
            typeof task.id === "string" &&
            typeof task.title === "string" &&
            typeof task.dueDate === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
        ).slice(0, 200)
      : [];
  } catch {
    return [];
  }
}

function getDaysLeft(dateString, now) {
  const [year, month, day] = dateString.split("-").map(Number);

  const due = Date.UTC(year, month - 1, day);
  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return Math.round((due - today) / 86400000);
}

function getCountdown(task, now) {
  if (task.completed) {
    return { label: "Done!", tone: "done" };
  }

  const days = getDaysLeft(task.dueDate, now);

  if (days < 0) {
    return {
      label: `${Math.abs(days)}d overdue`,
      tone: "overdue",
    };
  }

  if (days === 0) {
    return { label: "Today!", tone: "urgent" };
  }

  if (days === 1) {
    return { label: "Tomorrow", tone: "urgent" };
  }

  if (days <= 3) {
    return { label: `${days} days left`, tone: "soon" };
  }

  return { label: `${days} days left`, tone: "normal" };
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric", year: "numeric" }
  );
}

function typeEmoji(type) {
  const icons = {
    Assignment: "📝",
    Quiz: "✏️",
    Exam: "📚",
    Project: "💻",
    Other: "🌷",
  };

  return icons[type] || "🌷";
}

function AssignmentPlanner() {
  const [tasks, setTasks] = useState(readTasks);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("upcoming");
  const [showForm, setShowForm] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Browser storage may be unavailable.
  }
}, [tasks]);


  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  function handleSave(event) {
    event.preventDefault();

    const title = form.title.trim();
    const course = form.course.trim();

    if (!title || !form.dueDate) return;

    if (editingId) {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === editingId
            ? {
                ...task,
                title,
                course,
                type: form.type,
                dueDate: form.dueDate,
              }
            : task
        )
      );
    } else {
      const newTask = {
        id: crypto.randomUUID(),
        title,
        course,
        type: form.type,
        dueDate: form.dueDate,
        completed: false,
      };

      setTasks((previous) => [...previous, newTask]);
    }

    resetForm();
  }

  function handleEdit(task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      course: task.course || "",
      type: task.type,
      dueDate: task.dueDate,
    });
    setShowForm(true);
  }


function exportAssignments() {
  if (tasks.length === 0) {
    window.alert("Add an assignment before exporting! 🐥");
    return;
  }

  function csvCell(value) {
    let text = String(value ?? "");

    // Prevent CSV formulas from running in spreadsheet apps.
    if (/^\s*[=+\-@]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  const headers = [
    "Task",
    "Course",
    "Type",
    "Due Date",
    "Status",
  ];

  const rows = tasks.map((task) => [
    task.title,
    task.course || "",
    task.type,
    task.dueDate,
    task.completed ? "Completed" : "To do",
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "gradepilot-assignments.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}


  function handleDelete(id) {
    if (!window.confirm("Delete this task from your planner?")) {
      return;
    }

    setTasks((previous) =>
      previous.filter((task) => task.id !== id)
    );
  }

  function toggleComplete(id) {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  }

  const pending = tasks.filter((task) => !task.completed);
  const completed = tasks.filter((task) => task.completed);

  const upcoming = pending.filter(
    (task) => getDaysLeft(task.dueDate, now) >= 0
  );

  const overdue = pending.filter(
    (task) => getDaysLeft(task.dueDate, now) < 0
  );

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    return a.dueDate.localeCompare(b.dueDate);
  });

  const visibleTasks = sortedTasks.filter((task) => {
    if (filter === "upcoming") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  return (
    <section className="mochi-planner">
      <div className="planner-heading">
        <div>
          <span className="planner-eyebrow">
            ✦ YOUR LITTLE STUDY PLANNER
          </span>
          <h2>Coming up next <span>♡</span></h2>
          <p>Big dreams, little steps. Mochi's here to help!</p>
        </div>

        
<div className="planner-heading-actions">
  <button
    type="button"
    className="planner-export-button"
    onClick={exportAssignments}
    disabled={tasks.length === 0}
  >
    ↓ Export CSV
  </button>

  <button
    type="button"
    className="planner-add-button"
    onClick={() => {
      resetForm();
      setShowForm(true);
    }}
  >
    + Add a task
  </button>
</div>

      </div>

      <div className="planner-stats">
        <div className="planner-stat lavender">
          <span>✦ On your list</span>
          <strong>{pending.length}</strong>
          <small>Still to do</small>
        </div>

        <div className="planner-stat peach">
          <span>⏰ Coming soon</span>
          <strong>
            {
              upcoming.filter(
                (task) => getDaysLeft(task.dueDate, now) <= 3
              ).length
            }
          </strong>
          <small>Within 3 days</small>
        </div>

        <div className="planner-stat mint">
          <span>♡ Finished</span>
          <strong>{completed.length}</strong>
          <small>Little victories</small>
        </div>
      </div>

      {overdue.length > 0 && (
        <p className="planner-overdue-notice">
          🌷 {overdue.length} overdue task
          {overdue.length === 1 ? "" : "s"} need attention.
        </p>
      )}


      {showForm && (
        <form className="planner-form" onSubmit={handleSave}>
          <div className="planner-form-heading">
            <h3>
              {editingId ? "Edit your task ✏️" : "Add a little goal 🌸"}
            </h3>

            <button
              type="button"
              className="planner-close-button"
              onClick={resetForm}
              aria-label="Close form"
            >
              ×
            </button>
          </div>

          <div className="planner-field">
            <label htmlFor="planner-title">Task name</label>
            <input
              id="planner-title"
              value={form.title}
              onChange={(event) =>
                updateForm("title", event.target.value)
              }
              placeholder="e.g. Calculus homework"
              maxLength={100}
              required
            />
          </div>

          <div className="planner-form-grid">
            <div className="planner-field">
              <label htmlFor="planner-course">Course</label>
              <input
                id="planner-course"
                value={form.course}
                onChange={(event) =>
                  updateForm("course", event.target.value)
                }
                placeholder="e.g. MATH 152"
                maxLength={70}
              />
            </div>

            <div className="planner-field">
              <label htmlFor="planner-type">Type</label>
              <select
                id="planner-type"
                value={form.type}
                onChange={(event) =>
                  updateForm("type", event.target.value)
                }
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {typeEmoji(type)} {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="planner-field">
            <label htmlFor="planner-date">Due date</label>
            <input
              id="planner-date"
              type="date"
              value={form.dueDate}
              onChange={(event) =>
                updateForm("dueDate", event.target.value)
              }
              required
            />
          </div>

          <div className="planner-form-actions">
            <button
              type="submit"
              className="planner-add-button"
            >
              {editingId ? "Save changes ♡" : "Save task ✨"}
            </button>

            <button
              type="button"
              className="planner-cancel-button"
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="planner-filters">
        {[
          ["upcoming", "To do"],
          ["all", "All tasks"],
          ["completed", "Completed"],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={filter === value ? "active" : ""}
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
          >
            {label}
          </button>
        ))}
      </div>

      {visibleTasks.length === 0 ? (
        <div className="planner-empty">
          <div className="planner-empty-emoji" aria-hidden="true">
            🐥
          </div>

          <h3>
            {filter === "completed"
              ? "Your victories will appear here!"
              : filter === "all" || tasks.length === 0
                ? "A fresh start, just for you!"
                : "You're all caught up!"}
          </h3>

          <p>
            {tasks.length === 0
              ? "Add your first assignment or exam, and let's make a plan."
              : "Mochi is cheering you on. One step at a time!"}
          </p>

          {tasks.length === 0 && (
            <button
              type="button"
              className="planner-add-button"
              onClick={() => setShowForm(true)}
            >
              Plan my first task ✨
            </button>
          )}
        </div>
      ) : (
        <div className="planner-task-list">
          {visibleTasks.map((task) => {
            const countdown = getCountdown(task, now);

            return (
              <article
                className={`planner-task ${task.completed ? "is-complete" : ""}`}
                key={task.id}
              >
                <button
                  className={`planner-check ${task.completed ? "checked" : ""}`}
                  type="button"
                  onClick={() => toggleComplete(task.id)}
                  aria-label={
                    task.completed
                      ? `Mark ${task.title} incomplete`
                      : `Mark ${task.title} complete`
                  }
                  aria-pressed={task.completed}
                >
                  {task.completed ? "✓" : ""}
                </button>

                <div className="planner-task-content">
                  <span className="planner-task-type">
                    {typeEmoji(task.type)} {task.type}
                    {task.course ? ` · ${task.course}` : ""}
                  </span>

                  <h3>{task.title}</h3>
                  <small>📅 {formatDate(task.dueDate)}</small>
                </div>

                <div className="planner-task-right">
                  <span
                    className={`planner-countdown ${countdown.tone}`}
                  >
                    {countdown.label}
                  </span>

                  <div className="planner-task-actions">
                    <button
                      type="button"
                      onClick={() => handleEdit(task)}
                      aria-label={`Edit ${task.title}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task.id)}
                      aria-label={`Delete ${task.title}`}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="planner-mochi-note">
        <span className="planner-mochi-icon" aria-hidden="true">
          🐥
        </span>
        <p>
          <strong>Mochi says...</strong>
          <span>
            {tasks.length === 0
              ? "Let's make your first little plan! ♡"
              : pending.length === 0
                ? "You did it! I'm so proud of you! ✨"
                : upcoming.length > 0
                  ? "You've got this. One little step at a time! 💜"
                  : "A fresh start is always possible! 🌷"}
          </span>
        </p>
      </div>

      <p className="planner-storage-note">
        Tasks are saved in this browser only. They do not sync
        between devices.
      </p>
    </section>
  );
}

export default AssignmentPlanner;
