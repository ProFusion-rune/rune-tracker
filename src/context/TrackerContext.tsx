import React, { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type { TrackerState } from '../types';
import { type TrackerAction, trackerReducer, initialState } from './reducer';

interface TrackerContextType {
    state: TrackerState;
    dispatch: React.Dispatch<TrackerAction>;
}

const TrackerContext = createContext<TrackerContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'rune_tracker_state';

export function TrackerProvider({ children }: { children: ReactNode }) {
    // Load initial state from local storage if available
    const loadInitialState = (): TrackerState => {
        try {
            const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.error("Failed to load state", e);
        }
        return initialState;
    };

    const [state, dispatch] = useReducer(trackerReducer, loadInitialState());

    // Save to local storage on change
    useEffect(() => {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    }, [state]);

    // Master timer tick effect
    useEffect(() => {
        const hasActiveTasks = state.tasks.some(t => t.timerStartedAt !== null);
        const hasActiveCalls = state.projects.some(p => p.callTimerStartedAt !== null);
        if (!hasActiveTasks && !hasActiveCalls) return;

        const timerId = setInterval(() => {
            dispatch({ type: 'TICK_TIMERS', payload: 1000 });
        }, 1000);

        return () => clearInterval(timerId);
    }, [state.tasks, state.projects]);


    // Add default project if none exists
    useEffect(() => {
        if (state.projects.length === 0) {
            dispatch({ type: 'ADD_PROJECT', payload: { name: 'My First Project' } });
        }
    }, [state.projects.length]);

    return (
        <TrackerContext.Provider value={{ state, dispatch }}>
            {children}
        </TrackerContext.Provider>
    );
}

export function useTracker() {
    const context = useContext(TrackerContext);
    if (context === undefined) {
        throw new Error('useTracker must be used within a TrackerProvider');
    }
    return context;
}
