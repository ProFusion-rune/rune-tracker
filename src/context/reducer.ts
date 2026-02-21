import type { Project, Task, TrackerState, Priority, Status } from '../types';

export type TrackerAction =
    | { type: 'ADD_PROJECT'; payload: { name: string } }
    | { type: 'SET_ACTIVE_PROJECT'; payload: string }
    | { type: 'RENAME_PROJECT'; payload: { id: string; name: string } }
    | { type: 'ADD_TASK'; payload: { title: string; description?: string; priority: Priority; status: Status } }
    | { type: 'UPDATE_TASK'; payload: { id: string; updates: Partial<Task> } }
    | { type: 'DELETE_TASK'; payload: string }
    | { type: 'ARCHIVE_TASK'; payload: string }
    | { type: 'TOGGLE_TIMER'; payload: string }
    | { type: 'RESET_TASK_TIMER'; payload: string }
    | { type: 'ADD_TASK_TIME'; payload: { id: string; timeMs: number } }
    | { type: 'TOGGLE_CALL' }
    | { type: 'PAUSE_ALL_TIMERS' }
    | { type: 'TICK_TIMERS'; payload: number }
    | { type: 'IMPORT_STATE'; payload: TrackerState }
    | { type: 'DELETE_PROJECT'; payload: string };

export const initialState: TrackerState = {
    projects: [],
    tasks: [],
    sessions: [],
    activeProjectId: null,
};

export function trackerReducer(state: TrackerState, action: TrackerAction): TrackerState {
    const nextState = baseReducer(state, action);
    const now = Date.now();

    if (nextState === state) return state;

    // Sync Project Sessions based on tasks that are currently running
    let updatedSessions = [...(nextState.sessions || [])];

    // For each project, check if we need to open or close a session, or add tasks to an open session
    for (const p of nextState.projects) {
        const runningTasks = nextState.tasks.filter(t => t.projectId === p.id && t.timerStartedAt !== null);
        const openSessionIndex = updatedSessions.findIndex(s => s.projectId === p.id && s.endTime === null);

        const runningIds = runningTasks.map(t => t.id);
        if (p.callTimerStartedAt !== null && p.callTimerStartedAt !== undefined) {
            runningIds.push('__call__');
        }

        if (runningIds.length > 0) {
            if (openSessionIndex === -1) {
                // Open a new session
                updatedSessions.push({
                    id: crypto.randomUUID(),
                    projectId: p.id,
                    startTime: now,
                    endTime: null,
                    taskIds: runningIds
                });
            } else {
                // Update existing open session with any new tasks
                const session = updatedSessions[openSessionIndex];
                const newTaskIds = Array.from(new Set([...session.taskIds, ...runningIds]));
                updatedSessions[openSessionIndex] = { ...session, taskIds: newTaskIds };
            }
        } else {
            // No running tasks. If a session is open, close it.
            if (openSessionIndex !== -1) {
                updatedSessions[openSessionIndex] = { ...updatedSessions[openSessionIndex], endTime: now };
            }
        }
    }

    // Restore state projects accumulatedTime property to be purely derived from sessions?
    // Actually, we don't store accumulatedTime on the project anymore. 

    return { ...nextState, sessions: updatedSessions };
}

function baseReducer(state: TrackerState, action: TrackerAction): TrackerState {
    switch (action.type) {
        case 'ADD_PROJECT': {
            const newProject: Project = {
                id: crypto.randomUUID(),
                name: action.payload.name,
                createdAt: Date.now(),
            };
            return {
                ...state,
                projects: [...state.projects, newProject],
                activeProjectId: state.activeProjectId || newProject.id,
            };
        }
        case 'SET_ACTIVE_PROJECT':
            return { ...state, activeProjectId: action.payload };

        case 'RENAME_PROJECT':
            return {
                ...state,
                projects: state.projects.map(p =>
                    p.id === action.payload.id ? { ...p, name: action.payload.name } : p
                )
            };

        case 'ADD_TASK': {
            if (!state.activeProjectId) return state;
            const { title, description, priority, status } = action.payload;
            const now = Date.now();

            const newTask: Task = {
                id: crypto.randomUUID(),
                projectId: state.activeProjectId,
                title,
                description,
                priority,
                status,
                createdAt: now,
                accumulatedTime: 0,
                timerStartedAt: status === 'In Progress' ? now : null,
            };

            return { ...state, tasks: [...state.tasks, newTask] };
        }

        case 'UPDATE_TASK':
            return {
                ...state,
                tasks: state.tasks.map(t => {
                    if (t.id === action.payload.id) {
                        const updates = action.payload.updates;
                        const wasMasterPaused = ('status' in updates || 'timerStartedAt' in updates) ? false : t.wasMasterPaused;
                        return { ...t, ...updates, wasMasterPaused };
                    }
                    return t;
                })
            };

        case 'DELETE_TASK': {
            const taskId = action.payload;
            return {
                ...state,
                tasks: state.tasks.map(task => {
                    if (task.id === taskId) {
                        return {
                            ...task,
                            status: 'Deleted',
                            accumulatedTime: 0,
                            timerStartedAt: null,
                            wasMasterPaused: false,
                        };
                    }
                    return task;
                }),
                sessions: (state.sessions || []).map(session => {
                    if (session.taskIds.includes(taskId)) {
                        return {
                            ...session,
                            taskIds: session.taskIds.filter(id => id !== taskId)
                        };
                    }
                    return session;
                }).filter(session => session.taskIds.length > 0)
            };
        }

        case 'TOGGLE_TIMER': {
            const now = Date.now();
            return {
                ...state,
                tasks: state.tasks.map(task => {
                    if (task.id !== action.payload) return task;

                    if (task.timerStartedAt) {
                        // Pause
                        return {
                            ...task,
                            status: 'Open', // Clear In Progress indication
                            accumulatedTime: task.accumulatedTime + (now - task.timerStartedAt),
                            timerStartedAt: null,
                            wasMasterPaused: false
                        };
                    } else {
                        // Resume
                        return { ...task, status: 'In Progress', timerStartedAt: now, wasMasterPaused: false };
                    }
                })
            };
        }

        case 'RESET_TASK_TIMER': {
            const taskId = action.payload;
            // Target the task and reset its local clock back to zero
            return {
                ...state,
                tasks: state.tasks.map(task => {
                    if (task.id === taskId) {
                        return {
                            ...task,
                            status: 'Open',
                            accumulatedTime: 0,
                            timerStartedAt: null,
                            wasMasterPaused: false,
                        };
                    }
                    return task;
                }),
                // Cleanse all sessions that recorded this task
                sessions: (state.sessions || []).map(session => {
                    if (session.taskIds.includes(taskId)) {
                        return {
                            ...session,
                            taskIds: session.taskIds.filter(id => id !== taskId)
                        };
                    }
                    return session;
                }).filter(session => session.taskIds.length > 0) // Remove orphaned sessions entirely
            };
        }

        case 'ADD_TASK_TIME': {
            return {
                ...state,
                tasks: state.tasks.map(task => {
                    if (task.id === action.payload.id) {
                        return {
                            ...task,
                            accumulatedTime: task.accumulatedTime + action.payload.timeMs
                        };
                    }
                    return task;
                })
            };
        }

        case 'TOGGLE_CALL': {
            const now = Date.now();
            const projectId = state.activeProjectId;
            if (!projectId) return state;

            return {
                ...state,
                projects: state.projects.map(p => {
                    if (p.id !== projectId) return p;
                    if (p.callTimerStartedAt) {
                        return {
                            ...p,
                            callAccumulatedTime: (p.callAccumulatedTime || 0) + (now - p.callTimerStartedAt),
                            callTimerStartedAt: null
                        };
                    } else {
                        return { ...p, callTimerStartedAt: now };
                    }
                })
            }
        }

        case 'PAUSE_ALL_TIMERS': {
            const now = Date.now();
            const projectId = state.activeProjectId;
            const projectTasks = state.tasks.filter(t => t.projectId === projectId);
            const hasActive = projectTasks.some(t => t.timerStartedAt !== null);

            return {
                ...state,
                tasks: state.tasks.map(task => {
                    if (task.projectId !== projectId) return task;

                    if (hasActive) {
                        // Pause active
                        if (task.timerStartedAt) {
                            return {
                                ...task,
                                status: 'Open', // Drop In Progress status
                                accumulatedTime: task.accumulatedTime + (now - task.timerStartedAt),
                                timerStartedAt: null,
                                wasMasterPaused: true
                            }
                        }
                    } else {
                        // Resume selectively
                        if (task.wasMasterPaused) {
                            return {
                                ...task,
                                status: 'In Progress',
                                timerStartedAt: now,
                                wasMasterPaused: false
                            }
                        }
                    }
                    return task;
                })
            }
        }

        case 'TICK_TIMERS': {
            const now = Date.now();
            return {
                ...state,
                projects: state.projects.map(p => {
                    if (p.callTimerStartedAt) {
                        return {
                            ...p,
                            callAccumulatedTime: (p.callAccumulatedTime || 0) + (now - p.callTimerStartedAt),
                            callTimerStartedAt: now
                        };
                    }
                    return p;
                }),
                tasks: state.tasks.map(task => {
                    if (task.timerStartedAt) {
                        return {
                            ...task,
                            accumulatedTime: task.accumulatedTime + (now - task.timerStartedAt),
                            timerStartedAt: now
                        }
                    }
                    return task;
                })
            };
        }

        case 'IMPORT_STATE':
            const imported = action.payload;
            // Ensure imported state has sessions array attached so it doesn't crash
            return { ...imported, sessions: imported.sessions || [] };

        case 'DELETE_PROJECT': {
            const remainingProjects = state.projects.filter(p => p.id !== action.payload);
            const remainingTasks = state.tasks.filter(t => t.projectId !== action.payload);
            const remainingSessions = (state.sessions || []).filter(s => s.projectId !== action.payload);
            return {
                ...state,
                projects: remainingProjects,
                tasks: remainingTasks,
                sessions: remainingSessions,
                activeProjectId: state.activeProjectId === action.payload
                    ? (remainingProjects[0]?.id || null)
                    : state.activeProjectId
            };
        }

        default:
            return state;
    }
}
