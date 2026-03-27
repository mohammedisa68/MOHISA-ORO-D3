
import React, { useState } from 'react';
import { Task, Language } from '../types';

interface TaskListSectionProps {
  language: Language;
}

const TaskListSection: React.FC<TaskListSectionProps> = ({ language }) => {
  const [tasks, setTasks] = useState<Task[]>([
    { id: '1', text: 'Learn Afaan Oromo basics', completed: false, timestamp: new Date().toISOString() },
    { id: '2', text: 'Explore AI Image Generation', completed: true, timestamp: new Date().toISOString() },
    { id: '3', text: 'Try Voice Call AI', completed: false, timestamp: new Date().toISOString() }
  ]);
  const [newTask, setNewTask] = useState('');

  const getT = (lang: Language) => {
    const base = {
      om: {
        title: "Tarree Hojii (Task List)",
        addBtn: "Ida'i",
        placeholder: "Hojii haaraa barreessi...",
        empty: "Hojiin hin jiru.",
        pending: "Hojiiwwan jiran",
        completed: "Hojiiwwan xumuraman"
      },
      en: {
        title: "Task List",
        addBtn: "Add",
        placeholder: "Write a new task...",
        empty: "No tasks found.",
        pending: "Pending Tasks",
        completed: "Completed Tasks"
      }
    };
    return (base as any)[lang] || base.en;
  };
  const t = getT(language);

  const addTask = () => {
    if (!newTask.trim()) return;
    const task: Task = {
      id: Math.random().toString(36).substr(2, 9),
      text: newTask,
      completed: false,
      timestamp: new Date().toISOString()
    };
    setTasks([task, ...tasks]);
    setNewTask('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(task => 
      task.id === id ? { ...task, completed: !task.completed } : task
    ));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  return (
    <div className="p-4 md:p-8 animate-fade-in max-w-2xl mx-auto">
      <h2 className="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-700 to-pink-600 mb-6 text-center uppercase tracking-widest">
        {t.title}
      </h2>

      <div className="flex gap-2 mb-8">
        <input 
          type="text" 
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addTask()}
          placeholder={t.placeholder}
          className="flex-1 p-3 md:p-4 bg-white/50 border-2 border-white/40 rounded-xl md:rounded-2xl font-bold focus:border-pink-500 outline-none transition-all text-sm md:text-base shadow-lg"
        />
        <button 
          onClick={addTask}
          className="bg-black text-white px-6 md:px-8 rounded-xl md:rounded-2xl font-black uppercase text-[10px] md:text-xs tracking-widest hover:bg-gray-800 transition-all shadow-xl active:scale-95"
        >
          {t.addBtn}
        </button>
      </div>

      <div className="space-y-6">
        {tasks.length === 0 ? (
          <div className="text-center py-12 bg-white/30 rounded-3xl border-2 border-dashed border-white/40">
            <p className="text-gray-500 font-bold italic">{t.empty}</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {tasks.map(task => (
                <div 
                  key={task.id} 
                  className={`group flex items-center justify-between p-3 md:p-4 rounded-xl md:rounded-2xl border-2 transition-all duration-300 ${
                    task.completed 
                      ? 'bg-white/20 border-white/10 opacity-60' 
                      : 'bg-white/80 border-white/60 shadow-md hover:shadow-xl hover:-translate-y-1'
                  }`}
                >
                  <div className="flex items-center gap-3 md:gap-4 flex-1">
                    <button 
                      onClick={() => toggleTask(task.id)}
                      className={`w-6 h-6 md:w-7 md:h-7 rounded-full border-2 flex items-center justify-center transition-all ${
                        task.completed 
                          ? 'bg-green-500 border-green-500 text-white' 
                          : 'border-gray-300 hover:border-pink-500'
                      }`}
                    >
                      {task.completed && <span className="text-xs md:text-sm">✓</span>}
                    </button>
                    <span className={`text-sm md:text-base font-bold transition-all ${
                      task.completed ? 'line-through text-gray-500' : 'text-gray-800'
                    }`}>
                      {task.text}
                    </span>
                  </div>
                  <button 
                    onClick={() => deleteTask(task.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors p-2"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TaskListSection;
