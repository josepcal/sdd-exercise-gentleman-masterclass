### E2E Tests: Task Board

**Suite ID:** `BOARD-E2E`
**Feature:** Kanban board — crear, mover, eliminar tareas entre columnas

---

## Test Case: `BOARD-E2E-001` - Renderiza el board con tres columnas

**Priority:** `critical`
**Tags:** @critical, @e2e, @board
**Preconditions:** DB vacía (reset via API)

### Flow Steps:
1. Navegar a /
2. Verificar heading "Task Board"
3. Verificar columnas Todo, En Progreso, Terminado visibles

### Expected Result:
- Las tres columnas se renderizan con sus títulos

---

## Test Case: `BOARD-E2E-002` - Columnas vacías muestran placeholder

**Priority:** `critical`
**Tags:** @critical, @e2e, @board
**Preconditions:** DB vacía

### Flow Steps:
1. Navegar a /
2. Verificar placeholder "No hay tareas" en cada columna

### Expected Result:
- Cada columna vacía muestra el mensaje placeholder

---

## Test Case: `BOARD-E2E-003` - Crea tarea con título y descripción

**Priority:** `critical`
**Tags:** @critical, @e2e, @crud
**Preconditions:** DB vacía

### Flow Steps:
1. Llenar título "Tarea E2E"
2. Llenar descripción "Creada por Playwright"
3. Click "+ Agregar"

### Expected Result:
- Tarea aparece en columna Todo con título y descripción

---

## Test Case: `BOARD-E2E-004` - Validación rechaza título vacío

**Priority:** `critical`
**Tags:** @critical, @e2e, @validation
**Preconditions:** Formulario vacío

### Flow Steps:
1. Click "+ Agregar" sin llenar título

### Expected Result:
- Mensaje de error "El título es requerido" visible

---

## Test Case: `BOARD-E2E-005` - Crea tarea solo con título

**Priority:** `high`
**Tags:** @high, @e2e, @crud

### Flow Steps:
1. Llenar solo título
2. Click "+ Agregar"

### Expected Result:
- Tarea aparece en Todo sin descripción

---

## Test Case: `BOARD-E2E-006` - Mueve tarea de Todo a En Progreso

**Priority:** `critical`
**Tags:** @critical, @e2e, @move

### Flow Steps:
1. Crear tarea
2. Hover sobre card
3. Click botón → (Mover a la derecha)

### Expected Result:
- Tarea desaparece de Todo
- Tarea aparece en En Progreso

---

## Test Case: `BOARD-E2E-007` - Mueve tarea Todo → En Progreso → Terminado

**Priority:** `critical`
**Tags:** @critical, @e2e, @move

### Flow Steps:
1. Crear tarea
2. Mover derecha (Todo → En Progreso)
3. Mover derecha (En Progreso → Terminado)

### Expected Result:
- Tarea termina en columna Terminado

---

## Test Case: `BOARD-E2E-008` - Mueve tarea a la izquierda

**Priority:** `high`
**Tags:** @high, @e2e, @move

### Flow Steps:
1. Crear tarea, mover a En Progreso
2. Click botón ← (Mover a la izquierda)

### Expected Result:
- Tarea regresa a Todo

---

## Test Case: `BOARD-E2E-009` - Elimina una tarea

**Priority:** `critical`
**Tags:** @critical, @e2e, @crud

### Flow Steps:
1. Crear tarea
2. Hover sobre card
3. Click botón ✕ (Eliminar tarea)

### Expected Result:
- Tarea desaparece del board

---

## Test Case: `BOARD-E2E-010` - Tareas persisten después de recargar

**Priority:** `critical`
**Tags:** @critical, @e2e, @persistence

### Flow Steps:
1. Crear tarea
2. Recargar página

### Expected Result:
- Tarea sigue visible tras reload

---

## Test Case: `BOARD-E2E-011` - Múltiples tareas mantienen orden

**Priority:** `high`
**Tags:** @high, @e2e, @board

### Flow Steps:
1. Crear "Primera"
2. Crear "Segunda"

### Expected Result:
- Ambas visibles en Todo, count = 2

---

## Test Case: `BOARD-E2E-012` - Formulario se limpia después de crear

**Priority:** `high`
**Tags:** @high, @e2e, @form

### Flow Steps:
1. Crear tarea
2. Verificar input título vacío

### Expected Result:
- Input title tiene value ""
