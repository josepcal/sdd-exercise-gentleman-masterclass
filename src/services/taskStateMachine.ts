// src/services/taskStateMachine.ts

// Define possible states
const states = {
    PENDING: 'pending',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
    TERMINATED: 'terminated',
    ON_HOLD: 'on_hold'
};

// Initialize current state
let currentState = states.PENDING;

/**
 * Transitions to 'on-hold' from any state except 'terminated'.
 */
function transitionToOnHold() {
    if (currentState === states.TERMINATED) {
        throw new Error('Cannot transition from TERMINATED to ON_HOLD.');
    }
    currentState = states.ON_HOLD;
}

/**
 * Transitions out of 'on-hold' to a valid state.
 * Valid transitions from ON_HOLD are back to IN_PROGRESS or COMPLETED.
 */
function transitionFromOnHold(newState) {
    if (newState !== states.IN_PROGRESS && newState !== states.COMPLETED) {
        throw new Error('Invalid transition from ON_HOLD.');
    }
    currentState = newState;
}

/**
 * Getter for the current state.
 */
function getCurrentState() {
    return currentState;
}

export {
    states,
    transitionToOnHold,
    transitionFromOnHold,
    getCurrentState
};
