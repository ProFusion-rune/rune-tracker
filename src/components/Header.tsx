import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Sun, Moon, Clock, X } from 'lucide-react';
import { useTracker } from '../context/TrackerContext';

// Helper to format ms to HH:MM:SS
export function formatTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
        hours.toString().padStart(2, '0'),
        minutes.toString().padStart(2, '0'),
        seconds.toString().padStart(2, '0')
    ].join(':');
}


export function Header({ darkMode, setDarkMode }: { darkMode: boolean, setDarkMode: (d: boolean) => void }) {
    const { state } = useTracker();
    const [showSessionsModal, setShowSessionsModal] = useState(false);
    const [logoPreview, setLogoPreview] = useState<string | null>(localStorage.getItem('rune_custom_logo'));

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result as string;
                setLogoPreview(base64String);
                localStorage.setItem('rune_custom_logo', base64String);
            };
            reader.readAsDataURL(file);
        }
    };

    // Calculate actual project time 
    const activeProjectId = state.activeProjectId;
    let totalMs = 0;

    if (activeProjectId) {
        const projectSessions = (state.sessions || []).filter(s => s.projectId === activeProjectId);
        totalMs = projectSessions.reduce((acc, session) => {
            const end = session.endTime || Date.now();
            return acc + (end - session.startTime);
        }, 0);
    }

    return (
        <header className="sticky top-0 z-50 glass border-b px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 shrink-0">
                <div className="relative w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold italic overflow-hidden shadow-sm shrink-0 group">
                    {logoPreview ? (
                        <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                        'r'
                    )}
                    <label className="absolute inset-0 cursor-pointer bg-black/0 focus-within:ring-2 focus-within:ring-primary group-hover:bg-black/20 transition-colors flex items-center justify-center">
                        <input type="file" accept="image/*" onChange={handleLogoUpload} className="opacity-0 absolute inset-0 w-full h-full cursor-pointer" title="Upload custom logo" />
                    </label>
                </div>
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight">
                    rune.<span className="font-bold">Tracker</span>
                </h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                <button
                    onClick={() => setShowSessionsModal(true)}
                    className="flex items-center gap-1.5 sm:gap-3 bg-muted/50 px-2.5 sm:px-4 py-1.5 rounded-full border border-border hover:bg-muted transition-colors cursor-pointer"
                    title="View Time Breakdown"
                >
                    <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-mono font-medium text-sm sm:text-base tabular-nums">{formatTime(totalMs)}</span>
                </button>

                <button
                    className="p-2 rounded-full hover:bg-muted transition-colors"
                    onClick={() => setDarkMode(!darkMode)}
                >
                    {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
            </div>

            {showSessionsModal && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowSessionsModal(false)}>
                    <div className="bg-card w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-xl overflow-hidden flex flex-col border border-border mt-safe" onClick={e => e.stopPropagation()}>
                        <div className="px-6 py-4 border-b border-border flex justify-between items-center bg-muted/30 shrink-0">
                            <h2 className="font-semibold text-lg">Project Time Breakdown</h2>
                            <button onClick={() => setShowSessionsModal(false)} className="p-1.5 hover:bg-muted rounded-md text-muted-foreground transition-colors"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-0 overflow-y-auto flex-1 h-full">
                            {(!state.sessions || state.sessions.filter(s => s.projectId === activeProjectId).length === 0) ? (
                                <div className="p-8 text-center text-muted-foreground">No time tracking sessions yet.</div>
                            ) : (
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-muted/50 text-muted-foreground font-medium border-b border-border sticky top-0">
                                        <tr>
                                            <th className="px-4 sm:px-6 py-3">Date</th>
                                            <th className="px-4 sm:px-6 py-3">Start</th>
                                            <th className="px-4 sm:px-6 py-3">End</th>
                                            <th className="px-4 sm:px-6 py-3">Duration</th>
                                            <th className="px-4 sm:px-6 py-3 hidden sm:table-cell">Tasks</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {(state.sessions || [])
                                            .filter(s => s.projectId === activeProjectId)
                                            .sort((a, b) => b.startTime - a.startTime)
                                            .map(session => {
                                                const end = session.endTime || Date.now();
                                                const durationMs = end - session.startTime;
                                                const tasksWorkedOn = session.taskIds
                                                    .map(id => id === '__call__' ? '📞 Call' : state.tasks.find(t => t.id === id)?.title || 'Unknown Task')
                                                    .join(', ');

                                                return (
                                                    <tr key={session.id} className="hover:bg-muted/30 transition-colors">
                                                        <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-xs sm:text-sm">{new Date(session.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}</td>
                                                        <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-xs sm:text-sm">{new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                                        <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-xs sm:text-sm">{session.endTime ? new Date(session.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : <span className="text-emerald-500 font-medium animate-pulse">Running</span>}</td>
                                                        <td className="px-4 sm:px-6 py-3 font-mono text-xs sm:text-sm">{formatTime(durationMs)}</td>
                                                        <td className="px-4 sm:px-6 py-3 text-muted-foreground truncate max-w-[200px] hidden sm:table-cell text-xs sm:text-sm" title={tasksWorkedOn}>{tasksWorkedOn || '-'}</td>
                                                    </tr>
                                                );
                                            })}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </header>
    );
}
