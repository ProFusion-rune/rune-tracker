import { CircleDashed, CheckCircle2, Pause, Play, Phone } from 'lucide-react';
import { useTracker } from '../context/TrackerContext';
import { formatTime } from './Header';

export function ProgressStats() {
    const { state, dispatch } = useTracker();
    const activeProjectId = state.activeProjectId;

    if (!activeProjectId) return null;

    const project = state.projects.find(p => p.id === activeProjectId);
    if (!project) return null;

    const projectTasks = state.tasks.filter(t => t.projectId === activeProjectId);
    const totalTasks = projectTasks.length;

    const inProgressCount = projectTasks.filter(t => t.status === 'In Progress').length;
    const completedCount = projectTasks.filter(t => t.status === 'Closed').length;

    // Calculate percentages for the progress bar
    const completedPercent = totalTasks > 0 ? (completedCount / totalTasks) * 100 : 0;
    const inProgressPercent = totalTasks > 0 ? (inProgressCount / totalTasks) * 100 : 0;

    const hasActiveTasks = projectTasks.some(t => t.timerStartedAt !== null);
    const hasPausedByMaster = projectTasks.some(t => t.wasMasterPaused);
    const showResume = !hasActiveTasks && hasPausedByMaster;

    const isCallActive = !!project.callTimerStartedAt;

    const handleToggleMaster = () => {
        dispatch({ type: 'PAUSE_ALL_TIMERS' }); // This hits TOGGLE behavior now based on Reducer logic
    };

    return (
        <section className="glass rounded-2xl p-4 sm:p-6 shadow-sm border border-border/50">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-4">
                <div>
                    <h2 className="text-sm font-medium text-muted-foreground mb-1">Project Progress</h2>
                    <div className="flex items-center gap-4 text-sm font-medium">
                        <div className="flex items-center gap-1.5">
                            <CircleDashed className="w-4 h-4 text-blue-500" />
                            <span>{inProgressCount} In Progress</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            <span>{completedCount} Completed</span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                    <button
                        onClick={() => dispatch({ type: 'TOGGLE_CALL' })}
                        className={`flex items-center justify-center gap-2 px-4 py-2 w-full sm:w-[160px] tabular-nums ${isCallActive ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20 hover:bg-amber-500/20' : 'bg-card text-muted-foreground hover:bg-muted border border-border'} rounded-lg transition-colors font-medium text-sm active:scale-95 shadow-sm`}
                    >
                        <Phone className={`w-4 h-4 shrink-0 ${isCallActive ? 'animate-pulse' : ''}`} />
                        <span className="truncate">{isCallActive ? formatTime(project.callAccumulatedTime || 0) : 'Start Call'}</span>
                    </button>

                    <button
                        onClick={handleToggleMaster}
                        className={`flex items-center justify-center gap-2 px-4 py-2 w-full sm:w-[160px] tabular-nums ${showResume ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20' : 'bg-primary/10 text-primary hover:bg-primary/20'} rounded-lg transition-colors font-medium text-sm active:scale-95 shadow-sm`}
                    >
                        {showResume ? (
                            <>
                                <Play className="w-4 h-4 ml-0.5 fill-current shrink-0" />
                                <span className="truncate">Resume All</span>
                            </>
                        ) : (
                            <>
                                <Pause className="w-4 h-4 fill-current shrink-0" />
                                <span className="truncate">Pause All</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Progress Bar Container */}
            <div className="h-4 w-full bg-muted rounded-full overflow-hidden flex relative">
                <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500 rounded-r-full absolute left-0 z-20"
                    style={{ width: `${completedPercent}%` }}
                />
                <div
                    className="h-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-500 rounded-r-full absolute left-0 z-10"
                    style={{ width: `${completedPercent + inProgressPercent}%` }}
                />
            </div>
        </section>
    );
}
