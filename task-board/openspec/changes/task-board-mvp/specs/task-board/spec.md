# Spec: Task Board MVP

> Behavioral specification for the Task Board Kanban application.
> Stack: Next.js 15, SQLite + Drizzle ORM, Tailwind CSS 4, Kanagawa Blur dark theme.
> RFC 2119 keywords apply: MUST, MUST NOT, SHOULD, MAY.

---

## SC-01: Listar tareas en el board

**Given** the database contains tasks with statuses `todo`, `in_progress`, and `done`
**When** the user loads the board page (`/`)
**Then** the board MUST render three columns: "Todo", "In Progress", and "Done"
**And** each task MUST appear in the column that matches its `status` field
**And** tasks within each column MUST be ordered by `position` ascending (lowest first)
**And** each task card MUST display its `title` and, when present, its `description`

---

## SC-02: Columnas vacías muestran placeholder

**Given** a column has no tasks assigned to it
**When** the user loads the board page
**Then** that column MUST display a placeholder message (e.g., "No hay tareas aquí")
**And** the placeholder MUST NOT be rendered as a task card
**And** the other non-empty columns MUST NOT be affected

---

## SC-03: Crear nueva tarea

**Given** the user is viewing the board
**When** the user opens the "Add task" form in a column and submits a valid title
**Then** a new task MUST be created in the database with the `status` matching that column
**And** the new task MUST appear at the bottom of that column (highest `position` value)
**And** the board MUST reflect the new task without requiring a full page reload
**And** the input field MUST be cleared after successful submission

---

## SC-04: Mover tarea entre columnas

**Given** a task exists in any column
**When** the user drags the task card and drops it into a different column
**Then** the task's `status` MUST be updated in the database to match the destination column
**And** the task MUST be visually removed from the source column immediately
**And** the task MUST appear at the bottom of the destination column (appended after existing tasks)
**And** the move MUST NOT affect the `position` or `status` of other tasks in either column

---

## SC-05: Eliminar tarea

**Given** a task exists on the board
**When** the user clicks the delete action on that task card and confirms the action
**Then** the task MUST be removed from the database
**And** the task card MUST disappear from the board immediately
**And** if the deleted task was the last one in its column, that column MUST show the empty placeholder
**And** no other tasks MUST be deleted as a side effect

---

## SC-06: API — GET /api/tasks

**Given** the database has zero or more tasks
**When** a `GET` request is sent to `/api/tasks`
**Then** the response MUST return HTTP `200`
**And** the response body MUST be a JSON array of task objects
**And** each task object MUST include: `id`, `title`, `description`, `status`, `position`, `createdAt`
**And** the array MUST be ordered by `position` ascending
**And** when the database is empty the response MUST return an empty array `[]`, not an error

---

## SC-07: API — POST /api/tasks

**Given** a valid JSON body with at least a `title` field
**When** a `POST` request is sent to `/api/tasks`
**Then** the server MUST create a new task record in the database
**And** the response MUST return HTTP `201`
**And** the response body MUST contain the full created task object including its generated `id`
**And** `status` MUST default to `"todo"` when not provided in the body
**And** `position` MUST be set to `max(position) + 1` within the target `status` column, defaulting to `0` when the column is empty

---

## SC-08: API — PATCH /api/tasks/[id]

**Given** a task with the given `id` exists in the database
**When** a `PATCH` request is sent to `/api/tasks/[id]` with a partial update body
**Then** the server MUST update only the provided fields (`title`, `description`, `status`, `position`)
**And** the response MUST return HTTP `200` with the full updated task object
**And** fields not included in the request body MUST remain unchanged
**When** no task exists with the given `id`
**Then** the server MUST return HTTP `404` with a JSON error body `{ "error": "Task not found" }`

---

## SC-09: API — DELETE /api/tasks/[id]

**Given** a task with the given `id` exists in the database
**When** a `DELETE` request is sent to `/api/tasks/[id]`
**Then** the server MUST delete that task from the database
**And** the response MUST return HTTP `200` with body `{ "success": true }`
**When** no task exists with the given `id`
**Then** the server MUST return HTTP `404` with a JSON error body `{ "error": "Task not found" }`

---

## SC-10: Validación de entrada en la API

**Given** a `POST /api/tasks` request is received
**When** the request body is missing the `title` field or `title` is an empty string
**Then** the server MUST return HTTP `422` with a JSON error body describing the validation failure
**And** no task record MUST be created in the database

**Given** a `PATCH /api/tasks/[id]` request is received
**When** `status` is provided but its value is not one of `"todo"`, `"in_progress"`, or `"done"`
**Then** the server MUST return HTTP `422` with a JSON error body `{ "error": "Invalid status value" }`
**And** the task record MUST NOT be modified

**Given** a `POST` or `PATCH` request is received
**When** `position` is provided but is not a non-negative integer
**Then** the server MUST return HTTP `422` with a descriptive JSON error body

---

## SC-11: Dark theme y diseño responsive

**Given** any user visiting the application
**When** the board page is rendered
**Then** the page MUST apply the Kanagawa Blur dark color palette (deep blue-grey background, muted accent colors)
**And** all text MUST have sufficient contrast against its background (WCAG AA minimum)
**And** the three-column layout MUST be rendered side-by-side on screens >= 768px wide
**And** on screens < 768px the columns MUST stack vertically, each occupying the full viewport width
**And** task cards MUST display a visible hover state to communicate interactivity
**And** the delete action on a task card MUST NOT be triggered by accidental hover — it MUST require an explicit click
