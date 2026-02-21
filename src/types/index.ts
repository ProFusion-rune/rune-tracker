export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
export type Status = 'Open' | 'In Progress' | 'Closed' | 'Deleted';

export interface Task {
    id: string;
    projectId: string;
    title: string;
    description?: string;
    priority: Priority;
    status: Status;
    createdAt: number;
    completedAt?: number | null;
    accumulatedTime: number; // in milliseconds
    timerStartedAt: number | null;
    wasMasterPaused?: boolean;
}

export interface Project {
    id: string;
    name: string;
    createdAt: number;
    callAccumulatedTime?: number;
    callTimerStartedAt?: number | null;
}

export interface ProjectSession {
    id: string;
    projectId: string;
    startTime: number;
    endTime: number | null;
    taskIds: string[];
}

export interface TrackerState {
    projects: Project[];
    tasks: Task[];
    sessions: ProjectSession[];
    activeProjectId: string | null;
}
