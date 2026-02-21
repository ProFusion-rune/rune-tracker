import React, { useState, useRef, useEffect } from 'react';
import { Plus, Download, Upload, Pencil, Check, X } from 'lucide-react';
import { useTracker } from '../context/TrackerContext';

export function ProjectControls({ onNewTask }: { onNewTask: () => void }) {
    const { state, dispatch } = useTracker();
    const [isAddingProject, setIsAddingProject] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');
    const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');
    const addInputRef = useRef<HTMLInputElement>(null);
    const editInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isAddingProject && addInputRef.current) {
            addInputRef.current.focus();
        }
    }, [isAddingProject]);

    useEffect(() => {
        if (editingProjectId && editInputRef.current) {
            editInputRef.current.focus();
            editInputRef.current.select();
        }
    }, [editingProjectId]);

    const handleAddProject = () => {
        if (newProjectName.trim()) {
            dispatch({ type: 'ADD_PROJECT', payload: { name: newProjectName.trim() } });
            setNewProjectName('');
            setIsAddingProject(false);
        }
    };

    const handleStartEdit = (projectId: string, currentName: string) => {
        setEditingProjectId(projectId);
        setEditingName(currentName);
    };

    const handleSaveEdit = () => {
        if (editingProjectId && editingName.trim()) {
            dispatch({ type: 'RENAME_PROJECT', payload: { id: editingProjectId, name: editingName.trim() } });
        }
        setEditingProjectId(null);
        setEditingName('');
    };

    const handleCancelEdit = () => {
        setEditingProjectId(null);
        setEditingName('');
    };

    const handleExport = () => {
        const data = JSON.stringify(state, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rune-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target?.result as string);
                // Basic validation
                if (data && typeof data === 'object' && Array.isArray(data.projects) && Array.isArray(data.tasks)) {
                    dispatch({ type: 'IMPORT_STATE', payload: data });
                } else {
                    alert("Invalid JSON file format.");
                }
            } catch (error) {
                alert("Error parsing JSON file.");
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset input
    };

    return (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            {/* Project Selector */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
                {editingProjectId ? (
                    <div className="flex items-center gap-1">
                        <input
                            ref={editInputRef}
                            type="text"
                            value={editingName}
                            onChange={e => setEditingName(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') handleSaveEdit();
                                if (e.key === 'Escape') handleCancelEdit();
                            }}
                            className="px-3 py-2 rounded-lg bg-background border border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground text-sm w-[180px]"
                        />
                        <button onClick={handleSaveEdit} className="p-1.5 rounded-md text-emerald-500 hover:bg-emerald-500/10 transition-colors" title="Save">
                            <Check className="w-4 h-4" />
                        </button>
                        <button onClick={handleCancelEdit} className="p-1.5 rounded-md text-muted-foreground hover:bg-muted transition-colors" title="Cancel">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ) : isAddingProject ? (
                    <div className="flex items-center gap-1">
                        <input
                            ref={addInputRef}
                            type="text"
                            value={newProjectName}
                            onChange={e => setNewProjectName(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter') handleAddProject();
                                if (e.key === 'Escape') { setIsAddingProject(false); setNewProjectName(''); }
                            }}
                            placeholder="Project name..."
                            className="px-3 py-2 rounded-lg bg-background border border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground text-sm w-[180px] placeholder:text-muted-foreground"
                        />
                        <button onClick={handleAddProject} disabled={!newProjectName.trim()} className="p-1.5 rounded-md text-emerald-500 hover:bg-emerald-500/10 transition-colors disabled:opacity-40" title="Add">
                            <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => { setIsAddingProject(false); setNewProjectName(''); }} className="p-1.5 rounded-md text-muted-foreground hover:bg-muted transition-colors" title="Cancel">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                ) : (
                    <>
                        <select
                            value={state.activeProjectId || ''}
                            onChange={e => dispatch({ type: 'SET_ACTIVE_PROJECT', payload: e.target.value })}
                            className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-card border shadow-sm text-foreground font-medium text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 appearance-none cursor-pointer sm:min-w-[200px] truncate"
                        >
                            {state.projects.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                        {state.activeProjectId && (
                            <button
                                onClick={() => {
                                    const project = state.projects.find(p => p.id === state.activeProjectId);
                                    if (project) handleStartEdit(project.id, project.name);
                                }}
                                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                                title="Rename project"
                            >
                                <Pencil className="w-4 h-4" />
                            </button>
                        )}
                        <button
                            onClick={() => setIsAddingProject(true)}
                            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                            title="New project"
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </>
                )}
            </div>

            {/* Global Actions */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                    onClick={onNewTask}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg transition-colors shadow-sm font-medium text-sm active:scale-95"
                >
                    <Plus className="w-4 h-4" />
                    New Task
                </button>

                <div className="flex gap-2 relative">
                    <button
                        onClick={() => {
                            if (!state.activeProjectId) return;
                            const project = state.projects.find(p => p.id === state.activeProjectId);
                            if (!project) return;

                            const projectSessions = (state.sessions || []).filter(s => s.projectId === project.id);

                            const headers = ['Project Name', 'Date', 'Session Start', 'Session End', 'Total Time Tracked', 'Items Worked On'];
                            const rows = projectSessions.map(session => {
                                const sessionDate = new Date(session.startTime).toLocaleDateString();
                                const start = new Date(session.startTime).toLocaleString();
                                const end = session.endTime ? new Date(session.endTime).toLocaleString() : 'Running';
                                const durationMs = session.endTime ? session.endTime - session.startTime : Date.now() - session.startTime;
                                const time = new Date(durationMs).toISOString().substring(11, 19); // HH:MM:SS

                                const itemsWorkedOn = session.taskIds
                                    .map(id => id === '__call__' ? '📞 Call' : state.tasks.find(t => t.id === id)?.title || 'Unknown Task')
                                    .join(' | ')
                                    .replace(/"/g, '""');

                                return `"${project.name.replace(/"/g, '""')}","${sessionDate}","${start}","${end}",${time},"${itemsWorkedOn}"`;
                            });

                            const csv = [headers.join(','), ...rows].join('\n');
                            const blob = new Blob([csv], { type: 'text/csv' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `rune-tracker-${project.name.toLowerCase().replace(/\s+/g, '-')}-timesheet.csv`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            URL.revokeObjectURL(url);
                        }}
                        className="px-4 py-2 rounded-lg bg-card border hover:bg-muted transition-colors text-muted-foreground font-medium text-sm hidden sm:flex items-center gap-2"
                        title="Export Timesheet (CSV)"
                    >
                        Export CSV
                    </button>

                    <button
                        onClick={handleExport}
                        className="p-2 rounded-lg bg-card border hover:bg-muted transition-colors text-muted-foreground group"
                        title="Export JSON"
                    >
                        <Download className="w-4 h-4 group-hover:text-foreground transition-colors" />
                    </button>

                    <label className="p-2 rounded-lg bg-card border hover:bg-muted transition-colors text-muted-foreground group cursor-pointer" title="Import JSON">
                        <Upload className="w-4 h-4 group-hover:text-foreground transition-colors" />
                        <input type="file" accept=".json" className="hidden" onChange={handleImport} />
                    </label>
                </div>
            </div>
        </div>
    );
}
