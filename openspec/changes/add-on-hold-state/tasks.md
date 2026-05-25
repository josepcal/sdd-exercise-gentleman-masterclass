# Tasks: Add-On Hold State Implementation

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 250-300 |
| 400-line budget risk | Medium |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 → PR 2 → PR 3 |
| Delivery strategy | ask-on-risk |
| Chain strategy | feature-branch-chain |

Decision needed before apply: Yes  
Chained PRs recommended: Yes  
Chain strategy: feature-branch-chain  
400-line budget risk: Medium  

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Update state machine for on-hold logic | PR 1 | Modify state transition logic in `taskStateMachine.ts` |
| 2 | Add visual indicators for on-hold | PR 2 | Update UI components in `TaskCard.tsx` to reflect the on-hold state |
| 3 | Adjust filters for on-hold tasks | PR 2 | Implement filter logic in `TaskFilter.tsx` |
| 4 | Configure notifications for on-hold | PR 3 | Update notification system to handle on-hold transitions in `notificationService.ts` |
| 5 | Write unit tests for on-hold logic | PR 3 | Create tests in `taskStateMachine.test.ts` |
| 6 | Document changes made | PR 4 | Update documentation in `CHANGELOG.md` and relevant code comments |

## Phase 1: Foundation / Infrastructure

- [ ] 1.1 Update the state machine in `taskStateMachine.ts` to include 'on-hold' state and transition logic.
- [ ] 1.2 Create a dedicated function to manage transitions to and from 'on-hold'.

## Phase 2: Core Implementation

- [ ] 2.1 Modify `TaskCard.tsx` to visually represent the on-hold state with specific colors and icons.
- [ ] 2.2 Implement filtering capabilities in `TaskFilter.tsx` to allow viewing of on-hold tasks.
- [ ] 2.3 Update data models to reflect the on-hold state within the backend if required.

## Phase 3: Testing / Verification

- [ ] 3.1 Write unit tests covering each scenario for transitioning to and from on-hold.
- [ ] 3.2 Create integration tests to ensure the UI correctly reflects the state changes.

## Phase 4: Cleanup / Documentation

- [ ] 4.1 Update `CHANGELOG.md` with details of the new on-hold state implementation.
- [ ] 4.2 Remove any deprecated or redundant code that no longer applies due to the new state implementation.
