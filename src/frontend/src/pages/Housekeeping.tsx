import React, { useState, useEffect } from 'react';
import { housekeepingService, HousekeepingTask } from '../services/hotelServices';
import { Brush, Sparkles, CheckSquare, Clock, RefreshCw, Hammer } from 'lucide-react';

const Housekeeping: React.FC = () => {
  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await housekeepingService.getDirtyRooms();
      setTasks(data);
    } catch (err) {
      setError('Tozalash ro\'yxatini yuklashda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleStart = async (roomId: string) => {
    setUpdatingId(roomId);
    try {
      await housekeepingService.startCleaning(roomId);
      fetchTasks();
    } catch (err: any) {
      if (err.response?.status === 403) {
        alert('Sizda tozalashni boshlash huquqi yo\'q.');
      } else if (err.response?.status === 400) {
        alert(err.response?.data || 'Faqat "Dirty" statusdagi xonalar tozalanishi mumkin.');
      } else {
        alert('Tozalashni boshlashda xatolik yuz berdi.');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleComplete = async (roomId: string) => {
    setUpdatingId(roomId);
    try {
      await housekeepingService.completeCleaning(roomId);
      fetchTasks();
    } catch (err: any) {
      if (err.response?.status === 403) {
        alert('Sizda tozalashni yakunlash huquqi yo\'q.');
      } else if (err.response?.status === 400) {
        alert(err.response?.data || 'Xona "Cleaning" yoki "Dirty" statusda bo\'lishi kerak.');
      } else {
        alert('Tozalashni yakunlashda xatolik yuz berdi.');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  // Separate tasks into dirty and cleaning groups
  const dirtyTasks = tasks.filter(t => t.status === 3);
  const cleaningTasks = tasks.filter(t => t.status === 4);

  return (
    <div className="space-y-6 font-sans">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-indigo-500">
            Housekeeping Panel
          </h1>
          <p className="text-slate-400 text-sm mt-1">Xonalar tozalash navbatini boshqaring va tayyorgarlik holatini kuzating.</p>
        </div>
        <button 
          onClick={fetchTasks}
          className="p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-xl transition-all duration-200"
          title="Ro'yxatni yangilash"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-panel p-4 rounded-xl border border-rose-500/20">
          <div className="flex items-center gap-2 text-rose-400">
            <Brush size={16} />
            <span className="text-xs font-bold uppercase">Dirty</span>
          </div>
          <p className="text-2xl font-bold text-slate-200 mt-1">{dirtyTasks.length}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-amber-500/20">
          <div className="flex items-center gap-2 text-amber-400">
            <Sparkles size={16} />
            <span className="text-xs font-bold uppercase">Cleaning</span>
          </div>
          <p className="text-2xl font-bold text-slate-200 mt-1">{cleaningTasks.length}</p>
        </div>
        <div className="glass-panel p-4 rounded-xl border border-emerald-500/20">
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckSquare size={16} />
            <span className="text-xs font-bold uppercase">Jami navbat</span>
          </div>
          <p className="text-2xl font-bold text-slate-200 mt-1">{tasks.length}</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-sky-500/20 border-t-sky-500 rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl">{error}</div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-12 border border-slate-850 rounded-xl bg-slate-900/10 max-w-lg mx-auto">
          <CheckSquare className="mx-auto text-emerald-450 mb-3" size={36} />
          <p className="text-slate-200 font-semibold text-sm">Barcha xonalar tayyorlangan!</p>
          <p className="text-slate-500 text-xs mt-1">Hozircha "Dirty" yoki "Cleaning" statusdagi xonalar mavjud emas.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tasks.map((task) => (
            <div 
              key={task.roomId} 
              className={`glass-panel p-5 rounded-2xl border transition-card flex flex-col justify-between ${
                task.status === 4 
                  ? 'border-amber-500/20 shadow-lg shadow-amber-500/5' 
                  : 'border-rose-500/20 shadow-lg shadow-rose-500/5'
              }`}
            >
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200">Xona {task.roomNumber}</h3>
                    <p className="text-xs text-slate-500">Qavat {task.floor}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                    task.status === 4 
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25' 
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                  }`}>
                    {task.status === 4 ? 'Tozalanmoqda' : 'Iflos'}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-450 bg-slate-900/40 p-2.5 rounded-lg border border-slate-900">
                  <Clock size={12} className="text-slate-500" />
                  <span>Oxirgi tozalangan: {task.lastCleanedAt ? new Date(task.lastCleanedAt).toLocaleString() : 'Hech qachon'}</span>
                </div>
              </div>

              <div className="mt-6 flex gap-2">
                {task.status === 3 ? (
                  <button
                    onClick={() => handleStart(task.roomId)}
                    disabled={updatingId === task.roomId}
                    className="w-full flex items-center justify-center gap-2 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
                  >
                    {updatingId === task.roomId ? (
                      <div className="w-3 h-3 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                    ) : (
                      <Brush size={12} />
                    )}
                    <span>Tozalashni boshlash</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleComplete(task.roomId)}
                    disabled={updatingId === task.roomId}
                    className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
                  >
                    {updatingId === task.roomId ? (
                      <div className="w-3 h-3 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                    ) : (
                      <Sparkles size={12} />
                    )}
                    <span>Tozalash yakunlandi</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Housekeeping;
