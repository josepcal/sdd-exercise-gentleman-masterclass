# Delta for On-Hold State Implementation

## ADDED Requirements

### Requirement: On-Hold State Implementation

The system **MUST** allow tasks to transition into an 'on-hold' state from any state except 'Terminated'.

#### Scenario: Transition to On-Hold
- **GIVEN** a task in any state (except 'Terminated')
- **WHEN** the user selects the option to put the task on hold
- **THEN** the task state changes to 'on-hold'
- **AND** the task appears visually distinct from other states.

#### Scenario: Invalid Transition Attempt
- **GIVEN** a task in the 'Terminated' state
- **WHEN** the user attempts to select the option to put the task on hold
- **THEN** the system will **NOT** allow the transition 
- **AND** display an error message.

#### Scenario: Attempting to Terminate an On-Hold Task
- **GIVEN** a task in the 'on-hold' state
- **WHEN** the user attempts to terminate the task
- **THEN** the system will **NOT** allow the transition 
- **AND** display an informative message about the restrictions on the on-hold state.

#### Scenario: Valid State Change from On-Hold
- **GIVEN** a task in the 'on-hold' state
- **WHEN** the user selects an option to change its state back to 'In Progress'
- **THEN** the task state changes to 'In Progress'
- **AND** notifications are sent to relevant stakeholders.

### Requirement: Visual Representation of On-Hold State

The system **SHOULD** visually represent the 'on-hold' state with specific UI indications:
- A dimmed color palette to indicate inactivity.
- An icon (e.g., pause icon) beside the task name.
- The label 'On Hold' prominently displayed adjacent to the task in the task board.

#### Scenario: User Interface Expectations
- **GIVEN** a task in the 'on-hold' state
- **THEN** users should see a dimmed background color, a pause icon, and 'On Hold' displayed prominently.

### Requirement: Task Filtering and Notifications

The system **MUST** adjust filtering options to accommodate for the 'on-hold' state:

- The 'on-hold' tasks **SHOULD** be separately filterable within the task board.
- Notifications **MUST** be sent to relevant team members whenever a task is put on hold or resumed from on hold.

#### Scenario: Filtering Tasks
- **GIVEN** the task board in normal view
- **WHEN** the user applies a filter to view 'On-Hold' tasks
- **THEN** only tasks in the 'on-hold' state should be shown.

### Requirement: Impact on System Features

The system **SHOULD** reflect changes to the 'on-hold' state in other integrated features:
- Report generation **MUST** include on-hold tasks as distinct entries.
- Time tracking **SHOULD** account for time spent in the 'on-hold' state separately from active time.

## MODIFIED Requirements

### Requirement: Task State Transition Logic

All task states **MUST** include logic that reflects the correct status transitions.

- (Previously: Registered transitions included only 'In Progress', 'Completed', and 'Terminated')

---

### Risks
- Incorrect implementation of state transitions leading to improper UI updates.
- User confusion regarding the visual differences between 'on-hold' and other states.
- Notifications not functioning correctly could impact workflow clarity.