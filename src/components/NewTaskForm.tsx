import React, { useState } from 'react';
import { useTracker } from '../context/TrackerContext';
import type { Priority, Status } from '../types';

export function NewTaskForm({ onClose }: { onClose: () => void }) {
    const { dispatch } = useTracker();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<Priority>('Medium');
    const [status, setStatus] = useState<Status>('Open');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        dispatch({
            type: 'ADD_TASK',
            payload: {
                title: title.trim(),
                description: description.trim(),
                priority,
                status
            }
        });

        setTitle('');
        setDescription('');
        onClose();
    };

    return (
        <div className="bg-card border rounded-xl p-5 shadow-sm animate-slide-up mb-6">
            <h3 className="font-semibold text-lg mb-4">Create New Task</h3>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-muted-foreground mb-1">Title <span className="text-red-500">*</span></label>
                    <input
                        type="text"
                        autoFocus
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        className="w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
                        placeholder="e.g. Design Database Schema"
                        required
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-muted-foreground mb-1">Description</label>
                    <textarea
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        className="w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground resize-none min-h-[80px]"
                        placeholder="Optional details..."
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-1">Priority</label>
                        <select
                            value={priority}
                            onChange={e => setPriority(e.target.value as Priority)}
                            className="w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground appearance-none"
                        >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Critical">Critical</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-1">Status</label>
                        <select
                            value={status}
                            onChange={e => setStatus(e.target.value as Status)}
                            className="w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground appearance-none"
                        >
                            <option value="Open">Open</option>
                            <option value="In Progress">In Progress</option>
                        </select>
                    </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg font-medium text-sm text-muted-foreground hover:bg-muted transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={!title.trim()}
                        className="px-4 py-2 rounded-lg font-medium text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Create Task
                    </button>
                </div>
            </form>
        </div>
    );
}
