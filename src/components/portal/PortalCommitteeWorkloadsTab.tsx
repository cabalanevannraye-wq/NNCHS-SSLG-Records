import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  Edit3,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  COMMITTEE_WORKLOAD_NAMES,
  type CommitteeWorkloadName,
  type CommitteeWorkloadTask,
  type PortalState,
  type WorkloadTaskPriority,
  type WorkloadTaskStatus,
} from '../../lib/portalStore.ts';

const STATUS_OPTIONS: readonly WorkloadTaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export function PortalCommitteeWorkloadsTab({
  portal,
  onUpdatePortal,
  onNotify,
}: {
  portal: PortalState;
  onUpdatePortal: (
    updater: (prev: PortalState) => PortalState,
    options?: { immediate?: boolean }
  ) => void;
  onNotify: (msg: string) => void;
}) {
  const tasks = portal.committeeWorkloads || [];

  const [committeeFilter, setCommitteeFilter] = useState<'All' | CommitteeWorkloadName>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | WorkloadTaskStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Task Form State
  const [committee, setCommittee] = useState<CommitteeWorkloadName>('SSLG Officers');
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<WorkloadTaskPriority>('Normal');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<WorkloadTaskStatus>('Pending');
  const [notes, setNotes] = useState('');

  // Inline Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CommitteeWorkloadTask | null>(null);

  const summaryCounts = useMemo(() => {
    const pending = tasks.filter((t) => t.status === 'Pending').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    return {
      total: tasks.length,
      pending,
      inProgress,
      completed,
      active: pending + inProgress,
    };
  }, [tasks]);

  const committeeStats = useMemo(() => {
    return COMMITTEE_WORKLOAD_NAMES.map((name) => {
      const list = tasks.filter((t) => t.committee === name);
      const completed = list.filter((t) => t.status === 'Completed').length;
      const inProgress = list.filter((t) => t.status === 'In Progress').length;
      const pending = list.filter((t) => t.status === 'Pending').length;
      const active = pending + inProgress;
      const total = list.length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return {
        name,
        total,
        active,
        pending,
        inProgress,
        completed,
        pct,
      };
    });
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (committeeFilter !== 'All' && t.committee !== committeeFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.committee.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });
  }, [tasks, committeeFilter, statusFilter, searchQuery]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const newTask: CommitteeWorkloadTask = {
      id: `cw-${Date.now()}`,
      committee,
      title: title.trim(),
      assignee: assignee.trim() || `${committee} Lead`,
      priority,
      dueDate: dueDate || new Date().toISOString().slice(0, 10),
      notes: notes.trim() || 'Assigned via NNCHS SSLG Committee Workloads Manager.',
      status,
      updatedAt: new Date().toISOString(),
    };
    onUpdatePortal((prev) => ({
      ...prev,
      committeeWorkloads: [newTask, ...(prev.committeeWorkloads || [])],
    }));
    setTitle('');
    setAssignee('');
    setNotes('');
    setPriority('Normal');
    setStatus('Pending');
    onNotify(`Task assigned to ${committee}.`);
  };

  const handleQuickStatus = (taskId: string, nextStatus: WorkloadTaskStatus) => {
    onUpdatePortal((prev) => ({
      ...prev,
      committeeWorkloads: (prev.committeeWorkloads || []).map((t) =>
        t.id === taskId ? { ...t, status: nextStatus, updatedAt: new Date().toISOString() } : t
      ),
    }));
    onNotify(`Task marked as "${nextStatus}".`);
  };

  const handleDeleteTask = (taskId: string) => {
    onUpdatePortal((prev) => ({
      ...prev,
      committeeWorkloads: (prev.committeeWorkloads || []).filter((t) => t.id !== taskId),
    }));
    if (editingId === taskId) {
      setEditingId(null);
      setEditDraft(null);
    }
    onNotify('Committee task removed.');
  };

  const startEdit = (task: CommitteeWorkloadTask) => {
    setEditingId(task.id);
    setEditDraft({ ...task });
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDraft || !editDraft.title.trim()) return;
    const updatedTask: CommitteeWorkloadTask = {
      ...editDraft,
      title: editDraft.title.trim(),
      assignee: editDraft.assignee.trim() || `${editDraft.committee} Lead`,
      notes: editDraft.notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    onUpdatePortal((prev) => ({
      ...prev,
      committeeWorkloads: (prev.committeeWorkloads || []).map((t) =>
        t.id === updatedTask.id ? updatedTask : t
      ),
    }));
    setEditingId(null);
    setEditDraft(null);
    onNotify('Committee task updated.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Aggregate Metrics */}
      <div className="backdrop-blur-md bg-white/80 dark:bg-slate-900/75 rounded-2xl border border-blue-900/10 dark:border-yellow-400/20 shadow-sm p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-blue-950 dark:text-white flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-blue-700 dark:text-[#fde047]" />
            <span>Committee Workloads Manager</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Assign deliverables, monitor workload progress, and coordinate execution across all 6 NNCHS SSLG committees.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700">
            <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
              Total Tasks
            </p>
            <p className="text-lg font-extrabold text-blue-950 dark:text-white tabular-nums">
              {summaryCounts.total}
            </p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-slate-800 border border-blue-200 dark:border-slate-700">
            <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
              Pending
            </p>
            <p className="text-lg font-extrabold text-blue-800 dark:text-blue-300 tabular-nums">
              {summaryCounts.pending}
            </p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#facc15]/20 dark:bg-yellow-950/40 border border-[#eab308]/70">
            <p className="text-[10px] font-bold uppercase text-blue-950 dark:text-yellow-300">
              In Progress
            </p>
            <p className="text-lg font-extrabold text-blue-950 dark:text-[#fde047] tabular-nums">
              {summaryCounts.inProgress}
            </p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-[#1e3a8a] text-white border border-blue-800">
            <p className="text-[10px] font-bold uppercase text-[#fde047]">Completed</p>
            <p className="text-lg font-extrabold text-white tabular-nums">
              {summaryCounts.completed}
            </p>
          </div>
        </div>
      </div>

      {/* 6 Committee Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {committeeStats.map((stat) => {
          const isSelected = committeeFilter === stat.name;
          return (
            <button
              key={stat.name}
              type="button"
              onClick={() =>
                setCommitteeFilter((prev) => (prev === stat.name ? 'All' : stat.name))
              }
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                isSelected
                  ? 'bg-[#1e3a8a] text-white border-[#facc15] shadow-md'
                  : 'backdrop-blur-md bg-white/80 dark:bg-slate-900/75 border-blue-900/10 dark:border-yellow-400/20 hover:border-blue-400 dark:hover:border-yellow-400/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className={`text-sm font-extrabold truncate ${
                      isSelected ? 'text-white' : 'text-blue-950 dark:text-white'
                    }`}
                  >
                    {stat.name}
                  </p>
                  <p
                    className={`text-[11px] font-semibold mt-0.5 ${
                      isSelected ? 'text-[#fde047]' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {stat.total} {stat.total === 1 ? 'task' : 'tasks'} assigned
                  </p>
                </div>
                <span
                  className={`px-2 py-1 rounded-lg text-[11px] font-extrabold tabular-nums shrink-0 ${
                    isSelected
                      ? 'bg-[#facc15] text-slate-950'
                      : 'bg-blue-50 dark:bg-slate-800 text-blue-900 dark:text-[#fde047] border border-blue-200 dark:border-slate-700'
                  }`}
                >
                  {stat.pct}%
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-blue-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isSelected ? 'bg-[#facc15]' : 'bg-[#1e3a8a] dark:bg-[#facc15]'
                  }`}
                  style={{ width: `${stat.pct}%` }}
                />
              </div>

              <div
                className={`flex items-center justify-between text-[11px] font-bold tabular-nums ${
                  isSelected ? 'text-blue-100' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <span>Active: {stat.active}</span>
                <span>In Progress: {stat.inProgress}</span>
                <span>Completed: {stat.completed}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Add Task Form & Filterable Task Registry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add / Assign Task Form */}
        <form
          onSubmit={handleAddTask}
          className="lg:col-span-5 backdrop-blur-md bg-white/80 dark:bg-slate-900/75 rounded-2xl border border-blue-900/10 dark:border-yellow-400/20 shadow-sm p-6 space-y-3.5"
        >
          <h3 className="text-base font-extrabold text-blue-950 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-700 dark:text-[#fde047]" />
            <span>Add / Assign Committee Task</span>
          </h3>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Committee *
            </label>
            <select
              value={committee}
              onChange={(e) => setCommittee(e.target.value as CommitteeWorkloadName)}
              className="w-full px-3 py-2 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {COMMITTEE_WORKLOAD_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Prepare Q3 Activity Proposal & Budget"
              className="w-full px-3 py-2 text-xs rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Assigned Lead / Member
            </label>
            <input
              type="text"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="e.g., Officer Name or Committee Team"
              className="w-full px-3 py-2 text-xs rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as WorkloadTaskPriority)}
                className="w-full px-2.5 py-2 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as WorkloadTaskStatus)}
                className="w-full px-2.5 py-2 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Task Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Deliverables, coordination instructions, or target room..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-[#1e3a8a] hover:bg-[#1d4ed8] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#fde047]" />
            <span>Assign Committee Task</span>
          </button>
        </form>

        {/* Right: Filter Controls & Task List */}
        <div className="lg:col-span-7 backdrop-blur-md bg-white/80 dark:bg-slate-900/75 rounded-2xl border border-blue-900/10 dark:border-yellow-400/20 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-extrabold text-blue-950 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-700 dark:text-[#fde047]" />
              <span>
                Committee Task Queue ({filteredTasks.length}
                {committeeFilter !== 'All' ? ` · ${committeeFilter}` : ''})
              </span>
            </h3>
            {committeeFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setCommitteeFilter('All')}
                className="text-xs font-bold text-blue-700 dark:text-[#fde047] hover:underline cursor-pointer"
              >
                Show All 6 Committees
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, leads, notes..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <select
              value={committeeFilter}
              onChange={(e) =>
                setCommitteeFilter(e.target.value as 'All' | CommitteeWorkloadName)
              }
              className="sm:col-span-4 px-3 py-2 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              <option value="All">All 6 Committees</option>
              {COMMITTEE_WORKLOAD_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | WorkloadTaskStatus)}
              className="sm:col-span-3 px-3 py-2 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {filteredTasks.map((task) => {
              const isEditing = editingId === task.id && editDraft !== null;
              return (
                <div
                  key={task.id}
                  className="p-4 rounded-xl bg-blue-50/40 dark:bg-slate-800/60 border border-blue-100 dark:border-slate-700 space-y-3 text-xs"
                >
                  {isEditing && editDraft ? (
                    <form onSubmit={saveEdit} className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-blue-950 dark:text-[#fde047]">
                          Edit Task
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditDraft(null);
                          }}
                          className="p-1 text-slate-500 hover:text-blue-950 dark:hover:text-white cursor-pointer"
                          aria-label="Cancel edit"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={editDraft.title}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, title: e.target.value })
                        }
                        className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-600 bg-white dark:bg-slate-900"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={editDraft.committee}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              committee: e.target.value as CommitteeWorkloadName,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-600 bg-white dark:bg-slate-900"
                        >
                          {COMMITTEE_WORKLOAD_NAMES.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editDraft.assignee}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, assignee: e.target.value })
                          }
                          placeholder="Assigned lead"
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-blue-200 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={editDraft.priority}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              priority: e.target.value as WorkloadTaskPriority,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-600 bg-white dark:bg-slate-900"
                        >
                          <option value="Normal">Normal</option>
                          <option value="High">High</option>
                        </select>
                        <select
                          value={editDraft.status}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              status: e.target.value as WorkloadTaskStatus,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-blue-200 dark:border-slate-600 bg-white dark:bg-slate-900"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <input
                          type="date"
                          value={editDraft.dueDate}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, dueDate: e.target.value })
                          }
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-blue-200 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={editDraft.notes}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, notes: e.target.value })
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-blue-200 dark:border-slate-600 bg-white dark:bg-slate-900"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditDraft(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-600 font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-[#facc15] hover:bg-[#eab308] text-slate-950 font-extrabold cursor-pointer"
                        >
                          Save Changes
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="text-blue-800 dark:text-[#fde047]">
                              {task.committee}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span
                              className={
                                task.priority === 'High'
                                  ? 'px-2 py-0.5 rounded bg-[#facc15] text-slate-950 font-extrabold'
                                  : 'text-slate-500 dark:text-slate-300'
                              }
                            >
                              {task.priority} Priority
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 tabular-nums">
                              <Clock3 className="w-3 h-3" />
                              Due {task.dueDate}
                            </span>
                          </div>
                          <h4 className="text-sm font-extrabold text-blue-950 dark:text-white">
                            {task.title}
                          </h4>
                          <p className="text-slate-600 dark:text-slate-300">
                            <strong>Lead:</strong> {task.assignee}
                          </p>
                          {task.notes && (
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                              {task.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(task)}
                            aria-label={`Edit ${task.title}`}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 text-blue-800 dark:text-[#fde047] hover:bg-blue-50 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            aria-label={`Delete ${task.title}`}
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 text-slate-500 hover:text-blue-900 dark:hover:text-[#fde047] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-100 dark:border-slate-700">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          Quick Status:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {STATUS_OPTIONS.map((st) => {
                            const active = task.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleQuickStatus(task.id, st)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                  active
                                    ? st === 'Completed'
                                      ? 'bg-[#1e3a8a] text-white'
                                      : st === 'In Progress'
                                      ? 'bg-[#facc15] text-slate-950'
                                      : 'bg-blue-200 text-blue-950'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-blue-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800'
                                }`}
                              >
                                {active && st === 'Completed' && (
                                  <CheckCircle2 className="w-3 h-3 text-[#fde047]" />
                                )}
                                <span>{st}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            {filteredTasks.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                No committee workload tasks match your filter. Add a task on the left.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
