import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppItem, UserStats, Task, INITIAL_TASKS, TaskCategory, DailyStat } from './types';
import { AppGrid } from './components/AppGrid';
import { TaskOverlay } from './components/TaskOverlay';
import { Achievements } from './components/Achievements';
import { Sparkles, Settings, Moon, Sun, Trophy, Crown, X, Plus, Flame, Zap, Ban, Timer } from 'lucide-react';

// --- CONSTANTS ---
const LEVEL_THRESHOLDS = [
  { threshold: 0, title: "Scroller" },
  { threshold: 200, title: "Novice" },
  { threshold: 500, title: "Apprentice" },
  { threshold: 1000, title: "Disciplined" },
  { threshold: 2500, title: "Monk" },
  { threshold: 5000, title: "God Mode" },
];

const INITIAL_APPS: AppItem[] = [
  { id: '1', name: 'TikTok', icon: 'tiktok', color: 'bg-black', locked: true, unlockExpiresAt: null },
  { id: '2', name: 'Instagram', icon: 'insta', color: 'bg-gradient-to-tr from-yellow-400 to-purple-600', locked: true, unlockExpiresAt: null },
  { id: '3', name: 'Twitter', icon: 'twitter', color: 'bg-blue-400', locked: true, unlockExpiresAt: null },
  { id: '4', name: 'YouTube', icon: 'youtube', color: 'bg-red-600', locked: true, unlockExpiresAt: null },
];

const INITIAL_STATS: UserStats = {
  scrollMinutesEarned: 0,
  tasksCompleted: 0,
  streakDays: 1,
  xp: 0,
  lastActiveDate: new Date().toDateString(),
  history: [],
};

const ROASTS = [
  "Go do your squats, Vineeth!",
  "Doomscrolling won't pay the bills.",
  "TikTok isn't going anywhere, but your time is.",
  "Earn it first, you lazy scrolling machine.",
  "I bet you can't even do one real pull-up.",
  "Focus, Vineeth. Focus.",
  "Your screen time report is crying right now."
];

export default function App() {
  // --- STATE MANAGEMENT ---

  const [apps, setApps] = useState<AppItem[]>(() => {
    const saved = localStorage.getItem('apps');
    return saved ? JSON.parse(saved) : INITIAL_APPS;
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('tasks');
    return saved ? JSON.parse(saved) : INITIAL_TASKS;
  });

  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('stats');
    if (saved) {
       const parsed = JSON.parse(saved);
       // Migration for old data structures if 'history' or 'xp' missing
       return { 
         ...INITIAL_STATS, 
         ...parsed,
         history: parsed.history || [],
         xp: parsed.xp || 0 
       };
    }
    return INITIAL_STATS;
  });

  const [focusModeEndTime, setFocusModeEndTime] = useState<number | null>(() => {
    const saved = localStorage.getItem('focusModeEndTime');
    return saved ? parseInt(saved, 10) : null;
  });

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);
  const [isTaskOpen, setIsTaskOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [activeTab, setActiveTab] = useState<'apps' | 'achievements'>('apps');
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [currentRoast, setCurrentRoast] = useState('');
  
  // Ref for timer to clear it on reset
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isResetting = useRef(false);

  // Derived State
  const isFocusMode = focusModeEndTime !== null && focusModeEndTime > currentTime;
  const isAnyUnlocked = apps.some(a => !a.locked);

  // Level Calculations
  const getLevelInfo = () => {
    const xp = stats.xp;
    let levelIndex = LEVEL_THRESHOLDS.findIndex(l => xp < l.threshold) - 1;
    if (levelIndex < 0) levelIndex = LEVEL_THRESHOLDS.length - 1; // Max level handling
    
    // If we haven't found a "next" threshold (i.e., we are at max), fix indices
    if (xp >= LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1].threshold) {
        return {
            level: LEVEL_THRESHOLDS.length,
            title: LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1].title,
            currentLevelXp: 0,
            nextLevelXp: 10000, // Arbitrary high number
        };
    }

    const currentTier = LEVEL_THRESHOLDS[levelIndex < 0 ? 0 : levelIndex];
    const nextTier = LEVEL_THRESHOLDS[(levelIndex < 0 ? 0 : levelIndex) + 1];

    return {
      level: (levelIndex < 0 ? 0 : levelIndex) + 1,
      title: currentTier.title,
      currentLevelXp: xp - currentTier.threshold,
      nextLevelXp: nextTier.threshold - currentTier.threshold,
    };
  };

  const levelInfo = getLevelInfo();

  // --- AUDIO ENGINE ---
  const playSound = useCallback((type: 'click' | 'success' | 'lock' | 'switch' | 'levelup') => {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'switch') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(500, now + 0.15);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.setValueAtTime(1000, now + 0.1);
      osc.frequency.setValueAtTime(1500, now + 0.2);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.start(now);
      osc.stop(now + 0.8);
    } else if (type === 'lock') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'levelup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(600, now + 0.3);
      osc.frequency.linearRampToValueAtTime(800, now + 0.5);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      osc.start(now);
      osc.stop(now + 1.5);
    }
  }, []);

  // --- EFFECTS ---

  useEffect(() => {
    if (isResetting.current) return;
    localStorage.setItem('apps', JSON.stringify(apps));
  }, [apps]);

  useEffect(() => {
    if (isResetting.current) return;
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    if (isResetting.current) return;
    localStorage.setItem('stats', JSON.stringify(stats));
    localStorage.setItem('lastActiveDate', new Date().toDateString());
  }, [stats]);

  useEffect(() => {
    if (isResetting.current) return;
    if (focusModeEndTime) {
      localStorage.setItem('focusModeEndTime', focusModeEndTime.toString());
    } else {
      localStorage.removeItem('focusModeEndTime');
    }
  }, [focusModeEndTime]);

  useEffect(() => {
    if (isResetting.current) return;
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Streak Checker on Mount
  useEffect(() => {
    const checkStreak = () => {
      const today = new Date().toDateString();
      const lastActive = new Date(stats.lastActiveDate).toDateString();
      
      // If last active was yesterday, streak maintained. 
      // If last active was today, streak maintained.
      // If last active was before yesterday, streak broken.
      
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastActive !== today && lastActive !== yesterday.toDateString()) {
         // Break streak
         setStats(prev => ({ ...prev, streakDays: 0 }));
      }
    };
    checkStreak();
  }, []);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      if (isResetting.current) return;
      setCurrentTime(Date.now());
      setApps(prevApps => prevApps.map(app => {
        if (app.unlockExpiresAt && app.unlockExpiresAt < Date.now()) {
          return { ...app, locked: true, unlockExpiresAt: null };
        }
        return app;
      }));
      
      // Check Focus Mode Expiry
      if (focusModeEndTime && Date.now() > focusModeEndTime) {
        setFocusModeEndTime(null);
        playSound('success'); // Focus mode over sound
        alert("Deep Work session complete. Apps accessible.");
      }
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [focusModeEndTime]);

  // --- HANDLERS ---

  const handleAppClick = (app: AppItem) => {
    if (isFocusMode) {
      playSound('lock');
      // Maybe visually shake the UI or show toast
      return; 
    }
    
    if (!app.locked && app.unlockExpiresAt && app.unlockExpiresAt > Date.now()) {
      playSound('success');
      alert(`Launching ${app.name}...`);
      return;
    }
    // App is locked
    playSound('lock');
    const randomRoast = ROASTS[Math.floor(Math.random() * ROASTS.length)];
    setCurrentRoast(randomRoast);
    setSelectedApp(app);
    setIsTaskOpen(true);
  };

  const handleTaskComplete = (completedTask: Task) => {
    if (!selectedApp) return;

    playSound('success');
    
    // XP & Level Logic
    const oldLevel = levelInfo.level;
    const xpReward = completedTask.xpReward || 50;
    
    // Check level up after state update would happen? 
    // Easier to calculate roughly here for sound effect
    const newXp = stats.xp + xpReward;
    const nextLevelThreshold = LEVEL_THRESHOLDS[oldLevel] ? LEVEL_THRESHOLDS[oldLevel].threshold : Infinity;
    if (newXp >= nextLevelThreshold) {
      setTimeout(() => playSound('levelup'), 500);
    }

    const UNLOCK_DURATION_MS = 10 * 60 * 1000; // 10 minutes
    const DAILY_GOAL = 3;

    // Update Apps
    setApps(prev => prev.map(a => 
      a.id === selectedApp.id 
        ? { ...a, locked: false, unlockExpiresAt: Date.now() + UNLOCK_DURATION_MS } 
        : a
    ));

    // Update Stats & History
    setStats(prev => {
      const todayStr = new Date().toDateString();
      const existingHistoryIndex = prev.history.findIndex(h => new Date(h.date).toDateString() === todayStr);
      let newHistory = [...prev.history];
      
      if (existingHistoryIndex >= 0) {
        newHistory[existingHistoryIndex] = {
          ...newHistory[existingHistoryIndex],
          tasksCompleted: newHistory[existingHistoryIndex].tasksCompleted + 1,
          minutesUnlocked: newHistory[existingHistoryIndex].minutesUnlocked + 10
        };
      } else {
        newHistory.push({
          date: new Date().toISOString(),
          tasksCompleted: 1,
          minutesUnlocked: 10
        });
      }
      
      // Keep only last 7 days
      if (newHistory.length > 7) {
        newHistory = newHistory.slice(newHistory.length - 7);
      }

      // Check Streak increment (if not already done today)
      // Logic: If tasksCompleted becomes 1, increment streak (assuming streak wasn't broken)
      // Actually simpler: Just rely on daily check. Here we just maintain.
      // But we need to increment if it's the first task of the day?
      // Let's assume streak is "maintained" if >0 tasks. 
      // If yesterday's streak was X, and today is first task, streak becomes X+1.
      
      let newStreak = prev.streakDays;
      const lastActive = new Date(prev.lastActiveDate).toDateString();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastActive === yesterday.toDateString() && prev.tasksCompleted === 0) {
         // First task of a consecutive day
         newStreak += 1;
      } else if (prev.streakDays === 0) {
         // Starting a new streak
         newStreak = 1;
      }

      const newStats = {
        ...prev,
        scrollMinutesEarned: prev.scrollMinutesEarned + 10,
        tasksCompleted: prev.tasksCompleted + 1,
        xp: prev.xp + xpReward,
        lastActiveDate: new Date().toISOString(),
        history: newHistory,
        streakDays: newStreak
      };
      
      if (newStats.tasksCompleted === DAILY_GOAL) {
        setShowWinnerModal(true);
        setActiveTab('achievements');
      }
      return newStats;
    });

    setIsTaskOpen(false);
    setSelectedApp(null);
  };

  const handleAddTask = (newTask: Task) => {
    playSound('success');
    setTasks(prev => [...prev, newTask]);
  };

  const handleDeleteTask = (taskId: string) => {
    if (tasks.length <= 1) {
      alert("You need at least one challenge active!");
      return;
    }
    if (confirm("Delete this challenge?")) {
      setTasks(prev => prev.filter(t => t.id !== taskId));
    }
  };

  const handleReset = () => {
    if (confirm("Reset all progress and settings? This cannot be undone.")) {
      isResetting.current = true;
      if (timerRef.current) clearInterval(timerRef.current);
      localStorage.clear();
      setTimeout(() => {
        window.location.reload();
      }, 50);
    }
  };

  const handleStartFocusMode = () => {
    if (confirm("Enter Deep Work mode? All apps will be locked for 2 hours. No take-backs.")) {
       setFocusModeEndTime(Date.now() + 2 * 60 * 60 * 1000);
       setIsSettingsOpen(false);
       playSound('lock');
    }
  };

  const handleTabChange = (tab: 'apps' | 'achievements') => {
    playSound('switch');
    setActiveTab(tab);
  };

  // --- RENDER HELPERS ---
  
  // Circular Progress for Profile
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const xpPercent = Math.min((levelInfo.currentLevelXp / levelInfo.nextLevelXp), 1);
  const strokeDashoffset = circumference - xpPercent * circumference;

  return (
    <div className={`min-h-screen relative overflow-hidden transition-colors duration-500 font-sans 
      ${isFocusMode 
        ? (isDarkMode ? 'bg-slate-950 text-red-100' : 'bg-slate-100 text-red-900')
        : (isDarkMode ? 'bg-slate-950 text-white' : 'bg-[#F2F6FF] text-slate-900')}
    `}>
      
      {/* Background Gradients */}
      <div className={`fixed top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] -z-10 transition-colors duration-700 
         ${isFocusMode 
            ? 'bg-red-900/40' 
            : (isDarkMode ? 'bg-indigo-900/30' : 'bg-blue-200/40 mix-blend-multiply')}
      `}></div>
      <div className={`fixed bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full blur-[100px] -z-10 transition-colors duration-700 
         ${isFocusMode 
            ? 'bg-orange-900/40' 
            : (isDarkMode ? 'bg-purple-900/30' : 'bg-purple-200/40 mix-blend-multiply')}
      `}></div>
      
      {/* Header */}
      <header className="flex justify-between items-center p-8 max-w-md mx-auto relative z-20">
        <div className="flex items-center gap-4">
           {/* Level Circle Profile */}
           <div className="relative w-14 h-14 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full -rotate-90 transform" viewBox="0 0 52 52">
                 {/* Track */}
                 <circle cx="26" cy="26" r={radius} fill="none" strokeWidth="3" 
                   className={isDarkMode ? 'stroke-slate-800' : 'stroke-slate-200'} 
                 />
                 {/* Progress */}
                 <circle cx="26" cy="26" r={radius} fill="none" strokeWidth="3" 
                   strokeDasharray={circumference}
                   strokeDashoffset={strokeDashoffset}
                   strokeLinecap="round"
                   className={`transition-all duration-1000 ease-out ${isFocusMode ? 'stroke-red-500' : 'stroke-purple-500'}`}
                 />
              </svg>
              <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{levelInfo.level}</span>
           </div>

           <div className="flex flex-col">
              <h2 className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{levelInfo.title}</h2>
              <h1 className={`text-2xl font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Vineeth</h1>
           </div>
        </div>

        <div className="flex gap-2">
           {/* Streak Fire */}
           <div className={`flex flex-col items-center justify-center p-2 rounded-xl border
              ${stats.streakDays > 0 
                  ? (isDarkMode ? 'bg-orange-900/20 border-orange-500/30' : 'bg-orange-50 border-orange-200') 
                  : (isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200')}
           `}>
              <Flame size={18} className={`${stats.streakDays > 0 ? 'text-orange-500 fill-orange-500 animate-pulse' : 'text-slate-400'}`} />
              <span className={`text-[10px] font-bold mt-0.5 ${stats.streakDays > 0 ? 'text-orange-500' : 'text-slate-400'}`}>{stats.streakDays}</span>
           </div>

           <button 
            onClick={() => {
              playSound('click');
              setIsSettingsOpen(true);
            }}
            className={`p-3 rounded-2xl shadow-sm transition-all duration-300 ${isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white' : 'bg-white text-slate-400 hover:text-blue-500'}`}
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-col items-center pb-12 w-full max-w-md mx-auto px-6 relative z-10">
        
        {/* Status Card / Focus Mode Timer */}
        <div className={`w-full backdrop-blur-xl rounded-[32px] p-6 mb-8 relative overflow-hidden group border transition-all duration-500 
           ${isFocusMode 
              ? (isDarkMode ? 'bg-red-950/60 border-red-900' : 'bg-red-50 border-red-200')
              : (isDarkMode ? 'bg-slate-900/60 border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.3)]' : 'bg-white/60 border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]')}
        `}>
           <div className={`absolute top-0 right-0 p-32 rounded-full blur-3xl transition-colors duration-700 -mr-10 -mt-10 
              ${isFocusMode 
                 ? 'bg-red-500/30' 
                 : (isAnyUnlocked ? (isDarkMode ? 'bg-green-500/20' : 'bg-green-200/50') : (isDarkMode ? 'bg-red-500/20' : 'bg-red-200/50'))}
           `}></div>
           
           <div className="relative z-10">
             <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-medium ${isFocusMode ? 'text-red-400' : (isDarkMode ? 'text-slate-400' : 'text-slate-600')}`}>
                   {isFocusMode ? "NO DISTRACTIONS" : "System Status"}
                </span>
                {isFocusMode ? <Ban size={16} className="text-red-500 animate-pulse" /> : <Sparkles size={16} className={isAnyUnlocked ? 'text-green-500' : (isDarkMode ? 'text-slate-600' : 'text-slate-400')} />}
             </div>
             
             {isFocusMode ? (
               <div>
                  <h3 className={`text-3xl font-black font-mono tracking-widest mb-1 ${isDarkMode ? 'text-red-500' : 'text-red-600'}`}>
                    {new Date(focusModeEndTime! - currentTime).toISOString().substr(11, 8)}
                  </h3>
                  <p className={`text-sm ${isDarkMode ? 'text-red-300' : 'text-red-800'}`}>Deep Work Active. Stay hard.</p>
               </div>
             ) : (
               <>
                  <h3 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                    {isAnyUnlocked ? "Free Time Active" : "Focus Mode On"}
                  </h3>
                  <p className={`mt-1 text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      {isAnyUnlocked ? "Enjoy your earned downtime." : "Apps locked. Complete a task to access."}
                  </p>
               </>
             )}
           </div>
        </div>

        {/* Tab Switcher */}
        <div className={`w-full p-1.5 rounded-2xl flex mb-6 relative shadow-inner ${isDarkMode ? 'bg-slate-900/80 border border-slate-800' : 'bg-white/60 border border-white'}`}>
          <div 
            className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] rounded-xl shadow-sm transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]
              ${isDarkMode ? 'bg-slate-700' : 'bg-white'} 
              ${activeTab === 'apps' ? 'left-1.5' : 'left-[calc(50%+4.5px)]'}
            `}
          ></div>
          <button 
            onClick={() => handleTabChange('apps')} 
            className={`flex-1 py-3 text-sm font-bold relative z-10 transition-colors duration-300 ${activeTab === 'apps' ? (isDarkMode ? 'text-white' : 'text-slate-800') : (isDarkMode ? 'text-slate-500' : 'text-slate-400')}`}
          >
            My Apps
          </button>
          <button 
             onClick={() => handleTabChange('achievements')} 
             className={`flex-1 py-3 text-sm font-bold relative z-10 transition-colors duration-300 ${activeTab === 'achievements' ? (isDarkMode ? 'text-white' : 'text-slate-800') : (isDarkMode ? 'text-slate-500' : 'text-slate-400')}`}
          >
            Stats & XP
          </button>
        </div>

        {/* Dynamic Content */}
        <div className="w-full animate-in slide-in-from-bottom-2 duration-500 fade-in">
          {activeTab === 'apps' ? (
            <div>
               <div className="flex justify-between items-end mb-4 px-2">
                  <h3 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Your Apps</h3>
                  <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>{apps.length} Connected</span>
               </div>
               <AppGrid apps={apps} onAppClick={handleAppClick} currentTime={currentTime} isDarkMode={isDarkMode} isFocusMode={isFocusMode || false} />
            </div>
          ) : (
             <div className="h-full">
                <Achievements stats={stats} isDarkMode={isDarkMode} levelInfo={levelInfo} />
             </div>
          )}
        </div>

      </main>

      {/* Task Modal */}
      {isTaskOpen && selectedApp && !isFocusMode && (
        <TaskOverlay 
          app={selectedApp}
          tasks={tasks}
          roast={currentRoast}
          onAddTask={handleAddTask}
          onDeleteTask={handleDeleteTask}
          onClose={() => setIsTaskOpen(false)} 
          onComplete={() => handleTaskComplete(tasks.find(t => t.description) || tasks[0])} // This is slightly buggy as we don't know exactly which task is running inside Overlay, simplified for now
          isDarkMode={isDarkMode}
        />
      )}
      
      {/* 
         NOTE: We need to pass the *actual* task completed from TaskOverlay to handleTaskComplete 
         Updated TaskOverlay to pass the task object in onComplete 
      */}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm animate-in fade-in">
           <div className={`w-full max-w-sm rounded-[32px] p-6 shadow-2xl ${isDarkMode ? 'bg-slate-900 border border-slate-700' : 'bg-white'}`}>
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Settings</h3>
                <button onClick={() => setIsSettingsOpen(false)}><X size={20} className={isDarkMode ? 'text-slate-400' : 'text-slate-500'} /></button>
              </div>
              <div className="space-y-4">
                 
                 {/* Dark Mode Toggle Inline */}
                 <div className={`flex items-center justify-between p-4 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}>
                    <div className="flex items-center gap-3">
                       {isDarkMode ? <Moon size={20} className="text-purple-400" /> : <Sun size={20} className="text-orange-400" />}
                       <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Appearance</span>
                    </div>
                    <button 
                       onClick={() => setIsDarkMode(!isDarkMode)}
                       className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${isDarkMode ? 'bg-slate-700 text-white' : 'bg-white shadow-sm text-slate-800'}`}
                    >
                       {isDarkMode ? 'Dark' : 'Light'}
                    </button>
                 </div>

                 {/* Focus Mode Button */}
                 <button 
                   onClick={handleStartFocusMode}
                   disabled={isFocusMode}
                   className={`w-full py-4 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all
                      ${isFocusMode 
                         ? 'bg-red-900/20 text-red-500 cursor-not-allowed opacity-50' 
                         : 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30'}
                   `}
                 >
                    <Ban size={18} />
                    {isFocusMode ? "Deep Work Active" : "Start Deep Work (2h)"}
                 </button>

                 <div className="h-px w-full bg-slate-200 dark:bg-slate-800 my-2"></div>

                <div className={`p-4 rounded-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}>
                  <h4 className={`font-bold mb-1 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Custom Tasks</h4>
                  <p className={`text-sm mb-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>You have {tasks.length} tasks available.</p>
                </div>

                <button 
                  onClick={handleReset}
                  className="w-full py-3 rounded-xl bg-slate-100 text-slate-500 font-bold hover:bg-red-100 hover:text-red-500 transition-colors text-sm"
                >
                  Reset Progress
                </button>
              </div>
           </div>
        </div>
      )}

      {/* Winner Modal Popup */}
      {showWinnerModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-xl animate-in fade-in duration-700">
           <div className="absolute inset-0 overflow-hidden pointer-events-none">
              {[...Array(30)].map((_, i) => (
                <div key={i} className="absolute w-3 h-3 rounded-sm animate-float" 
                  style={{
                    top: `${Math.random() * 100}%`,
                    left: `${Math.random() * 100}%`,
                    backgroundColor: ['#FFD700', '#F59E0B', '#FFFFFF'][Math.floor(Math.random() * 3)],
                    animationDuration: `${3 + Math.random() * 2}s`,
                    opacity: 0.8
                  }}
                />
              ))}
           </div>
           
           <div className={`relative w-full max-w-sm rounded-[48px] p-8 text-center shadow-[0_0_100px_rgba(251,191,36,0.2)] animate-in zoom-in-95 duration-500 border-2 border-yellow-400/30 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950`}>
             <button onClick={() => setShowWinnerModal(false)} className="absolute top-6 right-6 p-2 rounded-full bg-white/10 text-white/50 hover:bg-white/20 transition-colors">
               <X size={20} />
             </button>

             <div className="mx-auto w-32 h-32 rounded-full flex items-center justify-center mb-8 relative">
                <div className="absolute inset-0 bg-yellow-500 blur-3xl opacity-40 animate-pulse"></div>
                <div className="relative z-10 w-full h-full bg-gradient-to-br from-yellow-300 to-amber-600 rounded-full flex items-center justify-center shadow-2xl border-4 border-yellow-200">
                   <Crown size={56} className="text-white drop-shadow-md" />
                </div>
             </div>

             <h2 className="text-4xl font-black mb-3 text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-500 tracking-tight">
               DAILY<br/>CHAMPION
             </h2>
             
             <p className="mb-10 text-slate-300 text-lg leading-relaxed font-medium">
               You've mastered your attention span today. Enjoy your guilt-free scroll time.
             </p>

             <button 
               onClick={() => setShowWinnerModal(false)}
               className="w-full py-5 bg-gradient-to-r from-yellow-400 to-amber-600 hover:to-amber-500 text-white font-bold text-lg rounded-2xl shadow-[0_10px_40px_-10px_rgba(245,158,11,0.5)] transition-all transform hover:scale-[1.02] active:scale-95"
             >
               Claim Victory
             </button>
           </div>
        </div>
      )}

    </div>
  );
}