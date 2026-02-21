import { useState, useEffect } from 'react';
import { useTracker } from './context/TrackerContext';
import { Header } from './components/Header';
import { ProgressStats } from './components/ProgressStats';
import { ProjectControls } from './components/ProjectControls';
import { NewTaskForm } from './components/NewTaskForm';
import { TaskCard } from './components/TaskCard';
import type { Priority, Status } from './types';
import { Search } from 'lucide-react';

function AppContent() {
  const { state } = useTracker();
  const [darkMode, setDarkMode] = useState(true);
  const [isCreatingTask, setIsCreatingTask] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<Status | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'All'>('All');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Derived state
  const activeProjectId = state.activeProjectId;
  const projectTasks = state.tasks.filter(t => t.projectId === activeProjectId);

  // Apply filters
  const filteredTasks = projectTasks.filter(task => {
    if (statusFilter !== 'All' && task.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && task.priority !== priorityFilter) return false;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      return task.title.toLowerCase().includes(query) ||
        (task.description && task.description.toLowerCase().includes(query));
    }
    return true;
  });

  // Split into active vs archived for layout
  const activeTasks = filteredTasks.filter(t => t.status !== 'Closed' && t.status !== 'Deleted');
  const archivedTasks = filteredTasks.filter(t => t.status === 'Closed');
  const deletedTasks = filteredTasks.filter(t => t.status === 'Deleted');

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300 font-sans">
      <Header darkMode={darkMode} setDarkMode={setDarkMode} />

      <main className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        <ProgressStats />

        <ProjectControls onNewTask={() => setIsCreatingTask(true)} />

        {isCreatingTask && (
          <NewTaskForm onClose={() => setIsCreatingTask(false)} />
        )}

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-end bg-card/50 p-4 rounded-xl border border-border/50 shadow-sm animate-fade-in">
          <div className="flex-1 w-full relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground text-sm"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <div className="flex-1 sm:flex-none">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as Status | 'All')}
                className="w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground text-sm appearance-none sm:min-w-[140px]"
              >
                <option value="All">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Closed">Closed / Archived</option>
              </select>
            </div>

            <div className="flex-1 sm:flex-none">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as Priority | 'All')}
                className="w-full px-3 py-2 bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground text-sm appearance-none sm:min-w-[140px]"
              >
                <option value="All">All Priorities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Tasks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeTasks.length > 0 ? (
            activeTasks.map(task => <TaskCard key={task.id} task={task} />)
          ) : (
            <div className="col-span-full py-12 text-center text-muted-foreground bg-muted/20 border border-dashed rounded-xl">
              <p>No active tasks found.</p>
              <button
                onClick={() => setIsCreatingTask(true)}
                className="mt-2 text-primary hover:underline font-medium text-sm"
              >
                Create one now
              </button>
            </div>
          )}
        </div>

        {/* Archive Section */}
        {archivedTasks.length > 0 && (
          <section className="pt-8 border-t mt-12 animate-slide-up">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              Archive <span className="text-sm font-normal text-muted-foreground px-2 py-0.5 bg-muted rounded-full">{archivedTasks.length}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-80">
              {archivedTasks.map(task => <TaskCard key={task.id} task={task} />)}
            </div>
          </section>
        )}

        {/* Deleted Section */}
        {deletedTasks.length > 0 && (
          <section className="pt-8 border-t mt-12 animate-slide-up">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-muted-foreground">
              Deleted Items <span className="text-sm font-normal px-2 py-0.5 bg-muted rounded-full">{deletedTasks.length}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-50 grayscale hover:grayscale-[0.5] transition-all">
              {deletedTasks.map(task => <TaskCard key={task.id} task={task} />)}
            </div>
          </section>
        )}

      </main>
    </div>
  );
}

function App() {
  return (
    <AppContent />
  );
}

export default App;
