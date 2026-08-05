// TaskPlanner.tsx (optimized with virtualization)
'use client';

import { useCallback, useRef, useMemo, useState, useEffect } from 'react';
import {
  Plus, X, GripVertical, Info, CalendarRange, AlertTriangle,
  Building2, Clock, Flag, Link2, CheckCircle2, ZoomIn, ZoomOut,
  ChevronLeft, ChevronRight, Maximize2, Minimize2,
} from 'lucide-react';

const GANTT_COLORS = [
  '#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#6366f1', '#14b8a6', '#f43f5e',
];

const MIN_DAY_WIDTH = 28;
const MAX_DAY_WIDTH = 80;
const ROW_HEIGHT = 42;
const LABEL_WIDTH = 220;
const BAR_V_PAD = 6;
const VIRTUAL_BUFFER = 5; // Extra rows to render outside viewport

interface TaskItem {
  _idx?: number;
  task_type_id: string;
  sequence_no: number;
  start_day: number;
  duration: number;
  priority_id: string;
  is_mandatory: boolean;
  remarks: string;
  depends_on_task_type_ids: string[];
  dependency_type: string;
}

interface TaskPlannerProps {
  programName: string;
  duration: number;
  tasks: TaskItem[];
  onTasksChange: (tasks: TaskItem[]) => void;
  taskTypes: any[];
  hasTaskTypes: boolean;
  getTaskTypeObj: (typeId: string) => any;
  getTaskName: (typeId: string) => string;
  getTaskDefaultDays: (typeId: string) => number;
  errors?: Record<string, string>;
}

function parseDepFlags(desc: string | null) {
  const raw = desc || '';
  const match = raw.match(/\[DEP:([A-Z]{2})(?::([^\]]*))?\]/);
  if (match) {
    const depType = match[1];
    const codes = match[2] ? match[2].split(',').map(c => c.trim()).filter(Boolean) : [];
    return { requiresDep: true, depType, dependsOnCodes: codes };
  }
  return { requiresDep: false, depType: 'FS', dependsOnCodes: [] as string[] };
}

export default function TaskPlanner({
  programName,
  duration,
  tasks,
  onTasksChange,
  taskTypes,
  hasTaskTypes,
  getTaskTypeObj,
  getTaskName,
  getTaskDefaultDays,
  errors = {},
}: TaskPlannerProps) {
  const timelineRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Zoom state
  const [dayWidth, setDayWidth] = useState(42);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });
  
  // Calculate visible days based on container width
  useEffect(() => {
    if (!containerRef.current) return;
    
    const containerWidth = containerRef.current.clientWidth - LABEL_WIDTH;
    const visibleDays = Math.ceil(containerWidth / dayWidth) + 2;
    const startDay = Math.floor(scrollLeft / dayWidth);
    
    setVisibleRange({
      start: Math.max(0, startDay - 1),
      end: Math.min(duration, startDay + visibleDays + 1),
    });
  }, [scrollLeft, dayWidth, duration]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollLeft(e.currentTarget.scrollLeft);
  }, []);

  const dayNumbers = useMemo(() => 
    Array.from({ length: duration }, (_, i) => i + 1),
    [duration]
  );
  
  const visibleDayNumbers = useMemo(() => 
    dayNumbers.slice(visibleRange.start, visibleRange.end),
    [dayNumbers, visibleRange]
  );

  const getWeekNum = (day: number) => Math.ceil(day / 7);

  // Build dependency map
  const depMap = useMemo(() => {
    const map = new Map<string, { predecessors: string[]; depType: string }>();
    for (const task of tasks) {
      if (!task.task_type_id) continue;
      const ttObj = getTaskTypeObj(task.task_type_id);
      if (!ttObj) continue;
      const { requiresDep, depType, dependsOnCodes } = parseDepFlags(ttObj.description);
      if (requiresDep && dependsOnCodes.length > 0) {
        const predecessorTypeIds = dependsOnCodes
          .map(code => {
            const found = taskTypes.find(t => t.code === code);
            return found?.id;
          })
          .filter(Boolean)
          .filter(id => tasks.some(t => t.task_type_id === id));
        if (predecessorTypeIds.length > 0) {
          map.set(task.task_type_id, { predecessors: predecessorTypeIds, depType });
        }
      }
    }
    return map;
  }, [tasks, taskTypes, getTaskTypeObj]);

  const getEarliestStart = useCallback((taskTypeId: string): number => {
    const dep = depMap.get(taskTypeId);
    if (!dep) return 0;

    let earliest = 0;
    for (const predTypeId of dep.predecessors) {
      const predTask = tasks.find(t => t.task_type_id === predTypeId);
      if (!predTask) continue;

      const predEnd = (predTask.start_day || 0) + (predTask.duration || 1);
      const predStart = predTask.start_day || 0;

      switch (dep.depType) {
        case 'FS':
          earliest = Math.max(earliest, predEnd);
          break;
        case 'SS':
          earliest = Math.max(earliest, predStart);
          break;
      }
    }
    return earliest;
  }, [depMap, tasks]);

  const getViolation = useCallback((taskTypeId: string, startDay: number, dur: number): string | null => {
    const dep = depMap.get(taskTypeId);
    if (!dep) return null;

    for (const predTypeId of dep.predecessors) {
      const predTask = tasks.find(t => t.task_type_id === predTypeId);
      if (!predTask) continue;

      const predEnd = (predTask.start_day || 0) + (predTask.duration || 1);
      const predStart = predTask.start_day || 0;
      const predName = getTaskName(predTypeId);
      const thisEnd = startDay + dur;

      switch (dep.depType) {
        case 'FS':
          if (startDay < predEnd) return `Must start after "${predName}" finishes (day ${predEnd + 1})`;
          break;
        case 'SS':
          if (startDay < predStart) return `Must start on or after "${predName}" starts (day ${predStart + 1})`;
          break;
        case 'FF':
          if (thisEnd < predEnd) return `Must finish on or after "${predName}" finishes (day ${predEnd})`;
          break;
        case 'SF':
          if (thisEnd < predStart) return `Must finish on or after "${predName}" starts (day ${predStart + 1})`;
          break;
      }
    }
    return null;
  }, [depMap, tasks, getTaskName]);

  const updateTaskWithConstraints = useCallback((updatedTasks: TaskItem[]): TaskItem[] => {
    const result = [...updatedTasks];
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      for (let i = 0; i < result.length; i++) {
        const task = result[i];
        if (!task.task_type_id) continue;

        const dep = depMap.get(task.task_type_id);
        if (!dep) continue;

        let minStart = 0;
        for (const predTypeId of dep.predecessors) {
          const predTask = result.find(t => t.task_type_id === predTypeId);
          if (!predTask) continue;

          const predEnd = (predTask.start_day || 0) + (predTask.duration || 1);
          const predStart = predTask.start_day || 0;

          if (dep.depType === 'FS') minStart = Math.max(minStart, predEnd);
          else if (dep.depType === 'SS') minStart = Math.max(minStart, predStart);
        }

        if ((task.start_day || 0) < minStart) {
          result[i] = { ...task, start_day: Math.min(minStart, duration - (task.duration || 1)) };
          changed = true;
        }
      }
      if (!changed) break;
    }
    return result;
  }, [depMap, duration]);

  const updateTask = useCallback(
    (idx: number, field: string, value: any) => {
      let updated = tasks.map((t, i) => (i === idx ? { ...t, [field]: value } : t));
      if (field === 'start_day' || field === 'duration') {
        updated = updateTaskWithConstraints(updated);
      }
      onTasksChange(updated);
    },
    [tasks, onTasksChange, updateTaskWithConstraints],
  );

  const addTask = () => {
    onTasksChange([
      ...tasks,
      {
        _idx: Date.now(),
        task_type_id: '',
        sequence_no: tasks.length + 1,
        start_day: 0,
        duration: 3,
        priority_id: '',
        is_mandatory: true,
        remarks: '',
        depends_on_task_type_ids: [],
        dependency_type: 'FS',
      },
    ]);
  };

  const removeTask = (idx: number) => {
    onTasksChange(
      tasks.filter((_, i) => i !== idx).map((t, i) => ({ ...t, sequence_no: i + 1 })),
    );
  };

  const moveTask = (idx: number, direction: 'up' | 'down') => {
    const arr = [...tasks];
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    onTasksChange(arr.map((t, i) => ({ ...t, sequence_no: i + 1 })));
  };

  const handleTaskTypeSelect = (idx: number, typeId: string) => {
    const dur = typeId ? getTaskDefaultDays(typeId) : 3;
    let startDay = tasks[idx]?.start_day || 0;

    if (typeId) {
      const ttObj = taskTypes.find(t => t.id === typeId);
      if (ttObj) {
        const { requiresDep, depType, dependsOnCodes } = parseDepFlags(ttObj.description);
        if (requiresDep && dependsOnCodes.length > 0) {
          let earliest = 0;
          for (const code of dependsOnCodes) {
            const predType = taskTypes.find(t => t.code === code);
            if (!predType) continue;
            const predTask = tasks.find(t => t.task_type_id === predType.id);
            if (!predTask) continue;
            const predEnd = (predTask.start_day || 0) + (predTask.duration || 1);
            if (depType === 'FS') earliest = Math.max(earliest, predEnd);
            else if (depType === 'SS') earliest = Math.max(earliest, predTask.start_day || 0);
          }
          startDay = Math.max(startDay, earliest);
        }
      }
    }

    let updated = tasks.map((t, i) =>
      i === idx
        ? { ...t, task_type_id: typeId, duration: Math.min(dur, duration - startDay), start_day: startDay, sequence_no: i + 1 }
        : t,
    );
    updated = updateTaskWithConstraints(updated);
    onTasksChange(updated);
  };

  const handleBarMouseDown = useCallback(
    (idx: number, e: React.MouseEvent, type: 'move' | 'resize') => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const origStart = tasks[idx]?.start_day || 0;
      const origDur = tasks[idx]?.duration || 3;
      const taskTypeId = tasks[idx]?.task_type_id;

      const handleMouseMove = (me: MouseEvent) => {
        const dx = me.clientX - startX;
        const daysDelta = Math.round(dx / dayWidth);
        if (type === 'move') {
          let ns = origStart + daysDelta;
          const minStart = taskTypeId ? getEarliestStart(taskTypeId) : 0;
          ns = Math.max(minStart, Math.min(duration - origDur, ns));
          updateTask(idx, 'start_day', ns);
        } else {
          let nd = origDur + daysDelta;
          nd = Math.max(1, Math.min(duration - origStart, nd));
          updateTask(idx, 'duration', nd);
        }
      };
      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    },
    [tasks, duration, dayWidth, updateTask, getEarliestStart],
  );

  const zoomIn = () => setDayWidth(w => Math.min(MAX_DAY_WIDTH, w + 8));
  const zoomOut = () => setDayWidth(w => Math.max(MIN_DAY_WIDTH, w - 8));

  // Calculate virtual row range
  const [visibleRowRange, setVisibleRowRange] = useState({ start: 0, end: 20 });
  
  useEffect(() => {
    if (!containerRef.current) return;
    const containerHeight = containerRef.current.clientHeight - 80; // header height
    const visibleRows = Math.ceil(containerHeight / ROW_HEIGHT);
    const scrollTop = containerRef.current.scrollTop || 0;
    const startRow = Math.floor(scrollTop / ROW_HEIGHT);
    
    setVisibleRowRange({
      start: Math.max(0, startRow - VIRTUAL_BUFFER),
      end: Math.min(tasks.length, startRow + visibleRows + VIRTUAL_BUFFER),
    });
  }, [tasks.length]);

  const handleVerticalScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const containerHeight = e.currentTarget.clientHeight - 80;
    const visibleRows = Math.ceil(containerHeight / ROW_HEIGHT);
    const scrollTop = e.currentTarget.scrollTop;
    const startRow = Math.floor(scrollTop / ROW_HEIGHT);
    
    setVisibleRowRange({
      start: Math.max(0, startRow - VIRTUAL_BUFFER),
      end: Math.min(tasks.length, startRow + visibleRows + VIRTUAL_BUFFER),
    });
  }, [tasks.length]);

  if (!hasTaskTypes && tasks.length === 0) {
    return (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
        <Info size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-amber-800">No task types available</p>
          <p className="text-xs text-amber-600 mt-1">Create task types first to start building your schedule</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      {/* Header with zoom controls */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
        <div>
          <h4 className="text-sm font-bold text-slate-900">{programName} — {duration} Day Planner</h4>
          <p className="text-xs text-slate-500 mt-0.5">Drag bars to reposition • Drag right edge to resize</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={zoomOut}
            className="p-1.5 rounded hover:bg-slate-200 text-slate-600"
            title="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs font-medium text-slate-600 w-16 text-center">
            {dayWidth}px/day
          </span>
          <button
            onClick={zoomIn}
            className="p-1.5 rounded hover:bg-slate-200 text-slate-600"
            title="Zoom in"
          >
            <ZoomIn size={16} />
          </button>
          <div className="w-px h-4 bg-slate-300 mx-2" />
          <button
            onClick={addTask}
            disabled={!hasTaskTypes}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus size={12} /> Add Task
          </button>
        </div>
      </div>

      {tasks.length > 0 ? (
        <div 
          ref={containerRef}
          className="overflow-auto max-h-[600px]"
          onScroll={handleVerticalScroll}
        >
          <div 
            className="overflow-x-auto"
            onScroll={handleScroll}
            ref={timelineRef}
          >
            <div style={{ minWidth: `${LABEL_WIDTH + duration * dayWidth}px` }}>
              {/* Week header */}
              <div className="flex bg-slate-900 text-white sticky top-0 z-20">
                <div className="sticky left-0 z-30 bg-slate-900 w-[220px] px-3 py-2 flex items-center justify-between border-r border-slate-700">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Task</span>
                  <span className="text-[10px] font-semibold text-slate-500">Order</span>
                </div>
                <div className="flex">
                  {visibleDayNumbers.map(d => {
                    const isNewWeek = d === 1 || (d - 1) % 7 === 0;
                    if (!isNewWeek) return null;
                    return (
                      <div 
                        key={`wh-${d}`} 
                        style={{ width: `${dayWidth * 7}px`, marginLeft: d === 1 ? 0 : undefined }}
                        className="flex items-center justify-center py-1.5 border-l border-slate-700"
                      >
                        <span className="text-[10px] font-bold text-slate-400">W{getWeekNum(d)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Day header */}
              <div className="flex border-b-2 border-slate-300 sticky top-[36px] z-20">
                <div className="sticky left-0 z-30 bg-slate-800 w-[220px] px-3 py-2 border-r border-slate-700">
                  <span className="text-[10px] text-slate-400">Drag to schedule</span>
                </div>
                <div className="flex bg-slate-800">
                  {visibleDayNumbers.map(d => {
                    const isWeekend = d % 7 === 6 || d % 7 === 0;
                    return (
                      <div 
                        key={`dh-${d}`} 
                        style={{ width: `${dayWidth}px` }}
                        className="text-center py-1.5 border-l border-slate-700"
                      >
                        <span className={`text-[11px] font-bold ${isWeekend ? 'text-red-400' : 'text-slate-300'}`}>
                          {d}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Virtualized Task rows */}
              <div style={{ height: `${tasks.length * ROW_HEIGHT}px`, position: 'relative' }}>
                {tasks.slice(visibleRowRange.start, visibleRowRange.end).map((task, idx) => {
                  const actualIdx = visibleRowRange.start + idx;
                  const startDay = task.start_day || 0;
                  const dur = task.duration || 3;
                  const barColor = GANTT_COLORS[actualIdx % GANTT_COLORS.length];
                  const taskName = task.task_type_id ? getTaskName(task.task_type_id) : `Task ${actualIdx + 1}`;
                  const canUp = actualIdx > 0;
                  const canDown = actualIdx < tasks.length - 1;
                  const violation = task.task_type_id ? getViolation(task.task_type_id, startDay, dur) : null;
                  const hasDeps = depMap.has(task.task_type_id);
                  const earliestStart = task.task_type_id ? getEarliestStart(task.task_type_id) : 0;
                  const taskError = errors[`tasks.${actualIdx}.task_type_id`];

                  return (
                    <div 
                      key={task._idx || actualIdx}
                      style={{ 
                        position: 'absolute', 
                        top: `${actualIdx * ROW_HEIGHT}px`,
                        height: `${ROW_HEIGHT}px`,
                        width: '100%',
                      }}
                    >
                      <div className={`flex ${violation ? 'bg-red-50' : 'bg-white'} ${taskError ? 'ring-1 ring-red-400' : ''}`}>
                        {/* Label */}
                        <div className="sticky left-0 z-10 bg-inherit w-[220px] px-2 flex items-center gap-2 border-r border-slate-200 h-[42px]">
                          <div className="flex flex-col gap-0.5">
                            <button 
                              onClick={() => moveTask(actualIdx, 'up')} 
                              disabled={!canUp}
                              className="w-4 h-3.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 flex items-center justify-center text-[8px]"
                            >
                              ▲
                            </button>
                            <button 
                              onClick={() => moveTask(actualIdx, 'down')} 
                              disabled={!canDown}
                              className="w-4 h-3.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 flex items-center justify-center text-[8px]"
                            >
                              ▼
                            </button>
                          </div>
                          <div style={{ backgroundColor: barColor }} className="w-1 h-5 rounded-full" />
                          <select 
                            value={task.task_type_id} 
                            onChange={e => handleTaskTypeSelect(actualIdx, e.target.value)}
                            className={`flex-1 text-xs font-semibold bg-transparent border-none outline-none min-w-0 ${taskError ? 'text-red-600' : 'text-slate-800'}`}
                          >
                            <option value="">— Select —</option>
                            {taskTypes.map((t: any) => (
                              <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                          </select>
                          {hasDeps && <Link2 size={10} className="text-violet-500 flex-shrink-0" />}
                          <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded flex-shrink-0">
                            {dur}d
                          </span>
                          <button 
                            onClick={() => removeTask(actualIdx)}
                            className="w-5 h-5 rounded bg-red-50 hover:bg-red-100 flex items-center justify-center flex-shrink-0 opacity-60 hover:opacity-100"
                          >
                            <X size={10} className="text-red-600" />
                          </button>
                        </div>

                        {/* Timeline */}
                        <div className="relative h-[42px]" style={{ width: `${duration * dayWidth}px` }}>
                          {/* Grid cells */}
                          <div className="flex h-full">
                            {visibleDayNumbers.map(d => {
                              const dayIdx = d - 1;
                              const isWeekend = d % 7 === 6 || d % 7 === 0;
                              const isBlocked = task.task_type_id && dayIdx < earliestStart;
                              return (
                                <div
                                  key={`c-${actualIdx}-${d}`}
                                  onClick={() => {
                                    if (!task.task_type_id || isBlocked) return;
                                    const minStart = getEarliestStart(task.task_type_id);
                                    updateTask(actualIdx, 'start_day', Math.max(dayIdx, minStart));
                                  }}
                                  style={{ width: `${dayWidth}px` }}
                                  className={`h-full border-l border-slate-100 ${isBlocked ? 'bg-red-50/50' : isWeekend ? 'bg-slate-50/50' : ''} ${task.task_type_id && !isBlocked ? 'cursor-pointer hover:bg-blue-50/30' : ''}`}
                                />
                              );
                            })}
                          </div>

                          {/* Earliest start marker */}
                          {task.task_type_id && earliestStart > 0 && (
                            <div 
                              style={{ left: `${earliestStart * dayWidth}px` }}
                              className="absolute top-0 bottom-0 w-0.5 bg-red-400/50 z-0"
                            />
                          )}

                          {/* Task bar */}
                          {task.task_type_id && (
                            <div
                              onMouseDown={e => handleBarMouseDown(actualIdx, e, 'move')}
                              style={{
                                left: `${startDay * dayWidth + 2}px`,
                                width: `${dur * dayWidth - 4}px`,
                                top: `${BAR_V_PAD}px`,
                                height: `${ROW_HEIGHT - BAR_V_PAD * 2}px`,
                                backgroundColor: violation ? '#ef4444' : barColor,
                              }}
                              className="absolute rounded-md cursor-grab active:cursor-grabbing flex items-center justify-between px-2 shadow-sm z-10 select-none min-w-[20px]"
                            >
                              <span className="text-[10px] font-bold text-white truncate flex-1">
                                {dur >= 3 ? taskName : `${dur}d`}
                              </span>
                              <div 
                                onMouseDown={e => { e.stopPropagation(); handleBarMouseDown(actualIdx, e, 'resize'); }}
                                className="w-3 h-full cursor-ew-resize flex items-center justify-center border-l border-white/30"
                              >
                                <GripVertical size={10} className="text-white/50" />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Violation warning */}
                      {violation && (
                        <div className="ml-[220px] px-3 py-1 bg-red-50 border-b border-red-100 flex items-center gap-2">
                          <AlertTriangle size={11} className="text-red-500" />
                          <span className="text-[10px] font-semibold text-red-600">{violation}</span>
                        </div>
                      )}
                      
                      {/* Field error */}
                      {taskError && (
                        <div className="ml-[220px] px-3 py-1 bg-red-50 border-b border-red-100 flex items-center gap-2">
                          <AlertTriangle size={11} className="text-red-500" />
                          <span className="text-[10px] font-semibold text-red-600">{taskError}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-12 text-center">
          <CalendarRange size={40} className="mx-auto mb-3 text-slate-300" />
          <p className="text-sm font-semibold text-slate-600 mb-1">No tasks added yet</p>
          <p className="text-xs text-slate-400">Click &quot;Add Task&quot; to start building your schedule</p>
        </div>
      )}

      {/* Task properties summary */}
      {tasks.some(t => t.task_type_id) && (
        <div className="border-t border-slate-200 p-4 bg-slate-50 max-h-[200px] overflow-y-auto">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Task Properties</p>
          <div className="space-y-2">
            {tasks.filter(t => t.task_type_id).map((task, idx) => {
              const ttObj = getTaskTypeObj(task.task_type_id);
              if (!ttObj) return null;
              const { requiresDep, depType, dependsOnCodes } = parseDepFlags(ttObj.description);
              const barColor = GANTT_COLORS[idx % GANTT_COLORS.length];
              
              return (
                <div key={idx} className="flex items-center gap-3 p-2.5 bg-white rounded-lg border border-slate-200 text-xs">
                  <div style={{ backgroundColor: barColor }} className="w-1 h-8 rounded-full" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-900 truncate">{ttObj.name}</p>
                    <p className="text-slate-500">Day {(task.start_day || 0) + 1} – {(task.start_day || 0) + (task.duration || 3)}</p>
                  </div>
                  {ttObj.organization_nodes && (
                    <span className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded text-slate-600">
                      <Building2 size={10} /> {ttObj.organization_nodes.name}
                    </span>
                  )}
                  {ttObj.task_priorities && (
                    <span 
                      className="flex items-center gap-1 px-2 py-1 rounded font-semibold"
                      style={{ 
                        backgroundColor: `${ttObj.task_priorities.color}20`, 
                        color: ttObj.task_priorities.color 
                      }}
                    >
                      <Flag size={10} /> {ttObj.task_priorities.name}
                    </span>
                  )}
                  <span className={`flex items-center gap-1 px-2 py-1 rounded font-semibold ${requiresDep ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
                    {requiresDep ? <><Link2 size={10} /> {depType}</> : <><CheckCircle2 size={10} /> Independent</>}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}