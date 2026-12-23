"use client";

import { useState } from "react";
import { firstName, useCrm } from "./crm-context";
import {
  CrmCheckbox,
  CrmEmptyState,
  CrmPersonAvatar,
} from "./crm-primitives";
import styles from "./crm-contacts.module.css";

export function CrmTasksPage() {
  const {
    tasks,
    today,
    selectedContact,
    addTask,
    toggleTask,
    selectContact,
    contactById,
    dueLabel,
  } = useCrm();
  const [draft, setDraft] = useState("");

  const sorted = [...tasks].sort(
    (left, right) =>
      left.due.localeCompare(right.due) || left.title.localeCompare(right.title),
  );
  const groups = [
    {
      id: "overdue",
      label: "Overdue",
      items: sorted.filter((task) => !task.done && task.due < today),
    },
    {
      id: "today",
      label: "Today",
      items: sorted.filter((task) => !task.done && task.due === today),
    },
    {
      id: "upcoming",
      label: "Upcoming",
      items: sorted.filter((task) => !task.done && task.due > today),
    },
    {
      id: "completed",
      label: "Completed",
      items: sorted.filter((task) => task.done),
    },
  ];

  const placeholder = selectedContact
    ? `Add a task for ${firstName(selectedContact.name)}, due today`
    : "Add a task, due today";

  return (
    <div className={styles.tasksScroll}>
      <div className={styles.tasks}>
        <form
          className={styles.taskAdd}
          onSubmit={(event) => {
            event.preventDefault();
            if (!draft.trim()) return;
            addTask(draft);
            setDraft("");
          }}
        >
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="crm-task-input">
              New task
            </label>
            <input
              id="crm-task-input"
              className={styles.input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={placeholder}
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={!draft.trim()}
          >
            Add task
          </button>
        </form>

        {groups.map((group) => (
          <section
            key={group.id}
            className={styles.taskGroup}
            aria-label={group.label}
          >
            <h3>
              {group.label}
              <span className={styles.subtle}>{group.items.length}</span>
            </h3>
            <ul>
              {group.items.map((task) => {
                const contact = contactById(task.contactId);
                return (
                  <li
                    key={task.id}
                    className={styles.task}
                    data-done={task.done ? "true" : undefined}
                  >
                    <div className={styles.taskInner}>
                      <span className={styles.checkWrap}>
                        <CrmCheckbox
                          checked={Boolean(task.done)}
                          label={
                            task.done
                              ? `Reopen ${task.title}`
                              : `Complete ${task.title}`
                          }
                          onChange={(checked) => toggleTask(task.id, checked)}
                        />
                      </span>
                      <span className={styles.taskTitle}>{task.title}</span>
                      {contact ? (
                        <button
                          type="button"
                          className={styles.taskContact}
                          onClick={() => selectContact(contact.id)}
                        >
                          <CrmPersonAvatar
                            name={contact.name}
                            src={contact.avatar}
                            size={18}
                          />
                          {contact.name}
                        </button>
                      ) : null}
                      <span
                        className={styles.taskDue}
                        data-late={
                          !task.done && task.due < today ? "true" : undefined
                        }
                      >
                        {dueLabel(task.due, task.done)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {tasks.length === 0 ? (
          <CrmEmptyState
            title="No tasks yet"
            description="Add a follow-up to keep the next conversation moving."
          />
        ) : null}
      </div>
    </div>
  );
}
