// This file contains tests for the task state machine, including the new 'on-hold' functionality.
import { updateTaskState } from './taskStateMachine';

describe('Task State Machine', () => {
    test('should transition to on-hold from any state except terminated', () => {
        expect(updateTaskState('In Progress', 'on-hold')).toBe('on-hold');
        expect(updateTaskState('Completed', 'on-hold')).toBe('on-hold');
    });

    test('should not allow transition from terminated to on-hold', () => {
        expect(updateTaskState('Terminated', 'on-hold')).toBe('Terminated');
    });

    test('should transition from on-hold to In Progress', () => {
        expect(updateTaskState('on-hold', 'In Progress')).toBe('In Progress');
    });
});
