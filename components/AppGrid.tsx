import React from 'react';
import { AppItem } from '../types';
import { Lock, Smartphone, Ban } from 'lucide-react';

interface AppGridProps {
  apps: AppItem[];
  onAppClick: (app: AppItem) => void;
  currentTime: number;
  isDarkMode: boolean;
  isFocusMode: boolean;
}

export const AppGrid: React.FC<AppGridProps> = ({ apps, onAppClick, currentTime, isDarkMode, isFocusMode }) => {
  
  const getIcon = (iconName: string, colorClass: string) => {
    switch (iconName) {
      case 'tiktok':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={`w-6 h-6 ${colorClass}`}>
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
          </svg>
        );
      case 'insta':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`w-6 h-6 ${colorClass}`}>
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
          </svg>
        );
      case 'twitter':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={`w-5 h-5 ${colorClass}`}>
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        );
      case 'youtube':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={`w-6 h-6 ${colorClass}`}>
            <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/>
            <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="white"/>
          </svg>
        );
      default:
        return <Smartphone size={24} className={colorClass} />;
    }
  };

  return (
    <div className="grid grid-cols-2 gap-5 w-full">
      {apps.map((app) => {
        const isUnlocked = !app.locked && app.unlockExpiresAt && app.unlockExpiresAt > currentTime;
        const timeLeft = isUnlocked && app.unlockExpiresAt 
          ? Math.max(0, Math.ceil((app.unlockExpiresAt - currentTime) / 1000 / 60)) 
          : 0;

        let iconContainerClass = '';
        let iconColorClass = '';
        
        if (isFocusMode) {
           iconContainerClass = isDarkMode ? 'bg-red-900/20' : 'bg-red-100/50';
           iconColorClass = isDarkMode ? 'text-red-800' : 'text-red-300';
        } else if (!isUnlocked) {
           iconContainerClass = isDarkMode ? 'bg-slate-800' : 'bg-slate-100';
           iconColorClass = isDarkMode ? 'text-slate-600' : 'text-slate-400';
        } else {
           // Unlocked State Styles
           if (app.icon === 'tiktok') { iconContainerClass = 'bg-black'; iconColorClass = 'text-white'; }
           else if (app.icon === 'insta') { iconContainerClass = 'bg-gradient-to-tr from-orange-400 to-purple-600'; iconColorClass = 'text-white'; }
           else if (app.icon === 'twitter') { iconContainerClass = 'bg-black'; iconColorClass = 'text-white'; }
           else if (app.icon === 'youtube') { iconContainerClass = 'bg-red-600'; iconColorClass = 'text-white'; }
           else { iconContainerClass = 'bg-blue-500'; iconColorClass = 'text-white'; }
        }

        return (
          <button
            key={app.id}
            onClick={() => onAppClick(app)}
            disabled={isFocusMode}
            className={`
              relative flex flex-col justify-between p-5 h-44 rounded-[32px] transition-all duration-300
              border
              ${isFocusMode
                ? (isDarkMode 
                   ? 'bg-slate-900 border-red-900/30 opacity-60 grayscale cursor-not-allowed' 
                   : 'bg-slate-100 border-red-100 opacity-60 grayscale cursor-not-allowed')
                : isUnlocked 
                  ? (isDarkMode 
                      ? 'bg-slate-800 border-slate-700 shadow-[0_0_20px_rgba(34,197,94,0.1)]' 
                      : 'bg-white border-white/60 shadow-[0_10px_40px_-10px_rgba(34,197,94,0.2)] ring-2 ring-green-100')
                  : (isDarkMode 
                      ? 'bg-slate-900/50 border-slate-800 hover:bg-slate-800' 
                      : 'bg-white/80 backdrop-blur-sm border-white/60 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.05)] hover:bg-white hover:scale-[1.02]')
              }
            `}
          >
            {/* Top Row: Icon and Status */}
            <div className="flex justify-between items-start w-full">
               <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm transition-all ${iconContainerClass}`}>
                  {isFocusMode ? <Ban size={24} className={iconColorClass} /> : getIcon(app.icon, iconColorClass)}
               </div>

               {/* Toggle/Status Switch Visual */}
               <div className={`
                 w-10 h-6 rounded-full flex items-center p-1 transition-colors duration-300
                 ${isFocusMode 
                    ? 'bg-red-500/20 justify-center'
                    : isUnlocked 
                      ? 'bg-green-500 justify-end' 
                      : (isDarkMode ? 'bg-slate-700 justify-start' : 'bg-slate-200 justify-start')}
               `}>
                 {isFocusMode ? (
                   <div className="w-2 h-2 rounded-full bg-red-500"></div>
                 ) : (
                   <div className="w-4 h-4 rounded-full bg-white shadow-sm"></div>
                 )}
               </div>
            </div>

            {/* Bottom Row: Name and Info */}
            <div className="text-left mt-4">
              <h4 className={`font-bold text-lg leading-tight ${isDarkMode ? (isUnlocked ? 'text-white' : 'text-slate-500') : (isUnlocked ? 'text-slate-900' : 'text-slate-400')}`}>
                {app.name}
              </h4>
              
              <div className="mt-1 flex items-center gap-1">
                {isFocusMode ? (
                  <span className="text-xs font-bold text-red-500 tracking-wide">DEEP WORK</span>
                ) : isUnlocked ? (
                  <>
                     <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                     <span className="text-xs font-medium text-green-500">{timeLeft}m active</span>
                  </>
                ) : (
                   <span className={`text-xs font-medium flex items-center gap-1 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                     <Lock size={10} /> Locked
                   </span>
                )}
              </div>
            </div>
            
            {/* Decorative soft gradient for unlocked */}
            {isUnlocked && !isFocusMode && (
               <div className={`absolute -bottom-10 -right-10 w-32 h-32 rounded-full blur-2xl pointer-events-none ${isDarkMode ? 'bg-green-500/10' : 'bg-green-400/10'}`}></div>
            )}
          </button>
        );
      })}
    </div>
  );
};