import React from 'react';
import { UserStats } from '../types';
import { Trophy, Clock, Zap, Crown, BarChart3, TrendingUp } from 'lucide-react';

interface AchievementsProps {
  stats: UserStats;
  isDarkMode: boolean;
  levelInfo: { level: number; title: string; nextLevelXp: number; currentLevelXp: number };
}

export const Achievements: React.FC<AchievementsProps> = ({ stats, isDarkMode, levelInfo }) => {
  const dailyGoal = 3;
  const isWinner = stats.tasksCompleted >= dailyGoal && stats.tasksCompleted > 0;
  
  // XP Progress Calculation
  const xpPercent = Math.min((levelInfo.currentLevelXp / levelInfo.nextLevelXp) * 100, 100);

  // Weekly Data (Mocking last 7 days if history is sparse)
  const getLast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toDateString();
      const existing = stats.history.find(h => new Date(h.date).toDateString() === dateStr);
      days.push({
        label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        tasks: existing ? existing.tasksCompleted : 0,
        minutes: existing ? existing.minutesUnlocked : 0,
        isToday: i === 0
      });
    }
    return days;
  };

  const weeklyData = getLast7Days();
  const maxTasks = Math.max(...weeklyData.map(d => d.tasks), 5); // Minimum scale of 5

  return (
    <div className="space-y-6">
      
      {/* Level Card */}
      <div className={`w-full rounded-[32px] p-6 shadow-lg relative overflow-hidden
        ${isDarkMode ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-white/60'}
      `}>
         <div className="flex justify-between items-start mb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-500">Current Rank</span>
              <h2 className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{levelInfo.title}</h2>
              <p className={`text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Level {levelInfo.level}</p>
            </div>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
               <Crown size={24} />
            </div>
         </div>
         
         <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
               <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>XP Progress</span>
               <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>{Math.floor(stats.xp)} / {Math.floor(stats.xp + (levelInfo.nextLevelXp - levelInfo.currentLevelXp))} XP</span>
            </div>
            <div className={`w-full h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-900' : 'bg-slate-100'}`}>
               <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${xpPercent}%` }}
               ></div>
            </div>
            <p className="text-xs text-right text-slate-500">Next level in {levelInfo.nextLevelXp - levelInfo.currentLevelXp} XP</p>
         </div>
      </div>

      {/* Weekly Analytics Chart */}
      <div className={`w-full rounded-[32px] p-6 shadow-lg relative overflow-hidden transition-all duration-500
        ${isWinner 
          ? 'bg-gradient-to-br from-amber-200 to-yellow-400 border-none' 
          : (isDarkMode ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-white/60')
        }
      `}>
        {/* Winner Effects */}
        {isWinner && (
          <div className="absolute top-0 right-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30 mix-blend-overlay pointer-events-none"></div>
        )}

        {/* Header */}
        <div className="flex justify-between items-center mb-6 relative z-10">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${isWinner ? 'bg-white/50 text-amber-800' : (isDarkMode ? 'bg-slate-700 text-blue-400' : 'bg-slate-100 text-slate-800')}`}>
               <BarChart3 size={20} />
            </div>
            <div>
               <h3 className={`font-bold text-lg leading-tight ${isWinner ? 'text-amber-900' : (isDarkMode ? 'text-white' : 'text-slate-800')}`}>
                 Last 7 Days
               </h3>
               <p className={`text-xs ${isWinner ? 'text-amber-800/70' : (isDarkMode ? 'text-slate-400' : 'text-slate-500')}`}>
                 Your productivity consistency
               </p>
            </div>
          </div>
        </div>

        {/* The Bar Chart */}
        <div className="flex items-end justify-between h-32 gap-2 relative z-10">
           {weeklyData.map((day, idx) => {
              const heightPercent = Math.max((day.tasks / maxTasks) * 100, 10); // Min height 10%
              
              return (
                <div key={idx} className="flex flex-col items-center flex-1 gap-2 group">
                   <div className="relative w-full flex justify-center h-full items-end">
                      <div 
                         className={`w-full max-w-[12px] rounded-t-full transition-all duration-700 ease-out relative group-hover:scale-110
                           ${day.isToday 
                              ? (isWinner ? 'bg-amber-600' : 'bg-blue-500') 
                              : (isWinner ? 'bg-amber-900/20' : (isDarkMode ? 'bg-slate-700' : 'bg-slate-200'))}
                         `}
                         style={{ height: `${heightPercent}%` }}
                      >
                      </div>
                      
                      {/* Tooltip */}
                      <div className={`absolute -top-8 text-[10px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20
                          ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-slate-800 text-white'}
                      `}>
                         {day.tasks} Tasks
                      </div>
                   </div>
                   <span className={`text-[10px] font-bold uppercase ${day.isToday ? (isWinner ? 'text-amber-900' : 'text-blue-500') : (isWinner ? 'text-amber-900/50' : (isDarkMode ? 'text-slate-500' : 'text-slate-400'))}`}>
                     {day.label}
                   </span>
                </div>
              );
           })}
        </div>
      </div>
      
      {/* Additional Stats Row */}
      <div className="grid grid-cols-2 gap-4">
         <div className={`p-4 rounded-[24px] ${isDarkMode ? 'bg-slate-800/50' : 'bg-white/50'}`}>
            <div className="flex items-center gap-2 mb-1 text-slate-500">
               <Zap size={14} />
               <span className="text-xs font-bold uppercase">Current Streak</span>
            </div>
            <span className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{stats.streakDays} <span className="text-sm font-medium text-slate-500">days</span></span>
         </div>
         <div className={`p-4 rounded-[24px] ${isDarkMode ? 'bg-slate-800/50' : 'bg-white/50'}`}>
            <div className="flex items-center gap-2 mb-1 text-slate-500">
               <TrendingUp size={14} />
               <span className="text-xs font-bold uppercase">Total Earned</span>
            </div>
            <span className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{stats.scrollMinutesEarned} <span className="text-sm font-medium text-slate-500">mins</span></span>
         </div>
      </div>

    </div>
  );
};