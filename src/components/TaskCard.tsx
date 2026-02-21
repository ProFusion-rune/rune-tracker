import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, Pause, CircleDashed, CheckCircle2, Circle, ChevronDown, ChevronUp, Trash2, RotateCcw, Clock, Plus, X } from 'lucide-react';
import type { Task, Priority, Status } from '../types';
import { useTracker } from '../context/TrackerContext';
import { formatTime } from './Header'; // Reuse the helper


const priorityStyles: Record<Priority, string> = {
    Low: 'bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-300 border-gray-200 dark:border-gray-700/50',
    Medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800/50',
    High: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800/50',
    Critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800/50',
};

export function TaskCard({ task }: { task: Task }) {
    const { dispatch } = useTracker();
    const [expanded, setExpanded] = useState(false);
    const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean, type: 'delete' | 'reset' }>({ isOpen: false, type: 'reset' });
    const [deleteConfirmed, setDeleteConfirmed] = useState(false);
    const [showAddTime, setShowAddTime] = useState(false);
    const [addTimeHours, setAddTimeHours] = useState('');
    const [addTimeMinutes, setAddTimeMinutes] = useState('');

    const isActive = task.timerStartedAt !== null;
    const isCompleted = task.status === 'Closed';
    const isDeleted = task.status === 'Deleted';

    const handleToggleTimer = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isCompleted) return;

        if (task.status === 'Open') {
            // Starting from Open automatically moves to In Progress
            dispatch({
                type: 'UPDATE_TASK',
                payload: { id: task.id, updates: { status: 'In Progress' } }
            });
            // Delay toggle slightly to ensure state update, or handle combined logic in reducer.
            // Easiest is to manually toggle immediately since our reducer handles setting the time.
            setTimeout(() => dispatch({ type: 'TOGGLE_TIMER', payload: task.id }), 10);
        } else {
            dispatch({ type: 'TOGGLE_TIMER', payload: task.id });
        }
    };

    const handleCycleStatus = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isCompleted || task.status === 'Deleted') return;

        const cycle: Record<Status, Status> = {
            'Open': 'In Progress',
            'In Progress': 'Closed',
            'Closed': 'Open',
            'Deleted': 'Deleted'
        };

        const nextStatus = cycle[task.status];
        const updates: Partial<Task> = { status: nextStatus };

        if (nextStatus === 'Closed') {
            updates.completedAt = Date.now();
            // If it was running, stop it
            if (task.timerStartedAt) {
                dispatch({ type: 'TOGGLE_TIMER', payload: task.id });
            }
        }

        dispatch({
            type: 'UPDATE_TASK',
            payload: { id: task.id, updates }
        });
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setConfirmModal({ isOpen: true, type: 'delete' });
    };

    const handleResetTimer = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setConfirmModal({ isOpen: true, type: 'reset' });
    };

    const confirmAction = () => {
        if (confirmModal.type === 'delete' && !deleteConfirmed) return;

        if (confirmModal.type === 'delete') {
            dispatch({ type: 'DELETE_TASK', payload: task.id });
        } else {
            dispatch({ type: 'RESET_TASK_TIMER', payload: task.id });
        }
        setConfirmModal({ isOpen: false, type: 'reset' });
        setDeleteConfirmed(false);
    };

    const cancelAction = () => {
        setConfirmModal({ isOpen: false, type: 'reset' });
        setDeleteConfirmed(false);
    };
    const StatusIcon = () => {
        switch (task.status) {
            case 'Closed': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
            case 'In Progress': return <CircleDashed className="w-5 h-5 text-blue-500 animate-[spin_4s_linear_infinite]" />;
            case 'Deleted': return <Trash2 className="w-5 h-5 text-red-500/50" />;
            default: return <Circle className="w-5 h-5 text-muted-foreground" />;
        }
    };

    return (
        <>
            <div className={`bg-card border rounded-xl p-5 shadow-sm hover:shadow-md transition-all group flex flex-col h-full ${isCompleted ? 'opacity-70 grayscale-[0.3]' : ''} ${isDeleted ? 'opacity-50 grayscale' : ''} animate-fade-in ${task.wasMasterPaused ? 'ring-2 ring-emerald-500/40 ring-offset-1 ring-offset-background' : ''}`}>

                {/* Header Row */}
                <div className="flex justify-between items-start mb-3 gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${priorityStyles[task.priority]}`}>
                            {task.priority}
                        </span>
                        {task.wasMasterPaused && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 animate-pulse">
                                <Play className="w-3 h-3 fill-current" />
                                Will Resume
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            onClick={handleCycleStatus}
                            className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md hover:bg-muted"
                            title={`Current Status: ${task.status}. Click to cycle.`}
                        >
                            <StatusIcon />
                        </button>
                        <button
                            onClick={handleDelete}
                            className="text-muted-foreground hover:text-red-500 transition-colors p-1 rounded-md hover:bg-red-500/10 opacity-0 group-hover:opacity-100"
                            title="Delete Task"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Title & Description */}
                <h3 className="font-semibold text-lg mb-2 leading-tight">{task.title}</h3>

                {task.description && (
                    <div className="mb-4 flex-grow text-sm text-muted-foreground">
                        <p className={expanded ? '' : 'line-clamp-2'}>
                            {task.description}
                        </p>
                        {task.description.length > 80 && (
                            <button
                                onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
                                className="flex items-center gap-1 mt-1 text-xs font-medium text-foreground hover:underline"
                            >
                                {expanded ? <><ChevronUp className="w-3 h-3" /> Less</> : <><ChevronDown className="w-3 h-3" /> More</>}
                            </button>
                        )}
                    </div>
                )}
                {!task.description && <div className="flex-grow min-h-[1rem]" />}

                {/* Footer / Timer */}
                <div className="mt-auto pt-4 border-t flex items-center justify-between">
                    <div className={`font-mono text-lg font-medium tracking-tight ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                        {formatTime(task.accumulatedTime)}
                    </div>

                    <div className="flex items-center gap-2">
                        {!isCompleted && !isDeleted && (
                            <button
                                onClick={(e) => { e.stopPropagation(); setShowAddTime(!showAddTime); }}
                                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted text-muted-foreground transition-colors hover:text-primary opacity-0 group-hover:opacity-100"
                                title="Add time manually"
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                        )}
                        {task.accumulatedTime > 0 && !isCompleted && !isDeleted && (
                            <button
                                onClick={handleResetTimer}
                                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted text-muted-foreground transition-colors hover:text-red-500"
                                title="Reset Timer"
                            >
                                <RotateCcw className="w-4 h-4" />
                            </button>
                        )}
                        {!isCompleted && !isDeleted && (
                            <button
                                onClick={handleToggleTimer}
                                className={`w-10 h-10 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-sm ${isActive
                                    ? 'bg-primary/20 text-primary hover:bg-primary/30'
                                    : 'bg-muted text-foreground hover:bg-muted-foreground/20'
                                    }`}
                                title={isActive ? "Pause Timer" : "Start Timer"}
                            >
                                {isActive ? (
                                    <Pause className="w-5 h-5 fill-current" />
                                ) : (
                                    <Play className="w-5 h-5 ml-0.5 fill-current" />
                                )}
                            </button>
                        )}
                    </div>
                </div>

                {/* Manual Time Entry Inline Form */}
                {showAddTime && (
                    <div className="mt-3 pt-3 border-t border-dashed animate-slide-up">
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground shrink-0">Add:</span>
                            <input
                                type="number"
                                min="0"
                                placeholder="H"
                                value={addTimeHours}
                                onChange={e => setAddTimeHours(e.target.value)}
                                className="w-14 px-2 py-1 text-sm bg-background border rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 text-foreground text-center"
                            />
                            <span className="text-xs text-muted-foreground">h</span>
                            <input
                                type="number"
                                min="0"
                                max="59"
                                placeholder="M"
                                value={addTimeMinutes}
                                onChange={e => setAddTimeMinutes(e.target.value)}
                                className="w-14 px-2 py-1 text-sm bg-background border rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 text-foreground text-center"
                            />
                            <span className="text-xs text-muted-foreground">m</span>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const hours = parseInt(addTimeHours) || 0;
                                    const minutes = parseInt(addTimeMinutes) || 0;
                                    const totalMs = (hours * 3600 + minutes * 60) * 1000;
                                    if (totalMs > 0) {
                                        dispatch({ type: 'ADD_TASK_TIME', payload: { id: task.id, timeMs: totalMs } });
                                        setAddTimeHours('');
                                        setAddTimeMinutes('');
                                        setShowAddTime(false);
                                    }
                                }}
                                disabled={!addTimeHours && !addTimeMinutes}
                                className="px-2.5 py-1 text-xs font-medium rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Add
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); setShowAddTime(false); setAddTimeHours(''); setAddTimeMinutes(''); }}
                                className="p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
                                title="Cancel"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {
                confirmModal.isOpen && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in" onClick={cancelAction}>
                        <div className="bg-popover border border-border shadow-2xl rounded-xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
                            <h3 className="text-lg font-semibold mb-2">
                                {confirmModal.type === 'delete' ? 'Delete Task' : 'Reset Task Timer'}
                            </h3>
                            <div className="mb-6">
                                <p className="text-muted-foreground mb-4">
                                    {confirmModal.type === 'delete'
                                        ? `Are you sure you want to permanently delete "${task.title}"?`
                                        : 'Are you sure you want to reset the time for this task? This will permanently remove all previous time logs.'}
                                </p>
                                {confirmModal.type === 'delete' && (
                                    <label className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg cursor-pointer border border-border/50 hover:bg-muted transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={deleteConfirmed}
                                            onChange={(e) => setDeleteConfirmed(e.target.checked)}
                                            className="mt-1 w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-600 focus:ring-2 accent-red-600 shrink-0"
                                        />
                                        <span className="text-sm text-foreground font-medium leading-snug">
                                            I understand this deletes the task and permanently removes its tracked time.
                                        </span>
                                    </label>
                                )}
                            </div>
                            <div className="flex gap-3 justify-end">
                                <button onClick={cancelAction} className="px-4 py-2 rounded-lg bg-muted hover:bg-muted/80 text-foreground transition-colors font-medium">Cancel</button>
                                <button
                                    onClick={confirmAction}
                                    disabled={confirmModal.type === 'delete' && !deleteConfirmed}
                                    className="px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {confirmModal.type === 'delete' ? 'Delete' : 'Reset Timer'}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )
            }
        </>
    );
}
