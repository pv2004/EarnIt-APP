import React, { useState, useEffect, useRef } from 'react';
import { AppItem, Task, TaskCategory, RiddleResponse } from '../types';
import { generateRiddle, verifyImageTask } from '../services/geminiService';
import { X, Camera, RefreshCw, CheckCircle, Brain, Activity, ArrowRight, Loader2, Plus, Flame, Trash2, BookOpen, Sun } from 'lucide-react';

interface TaskOverlayProps {
  app: AppItem;
  tasks: Task[];
  roast?: string;
  onAddTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onClose: () => void;
  onComplete: (task: Task) => void;
  isDarkMode: boolean;
}

export const TaskOverlay: React.FC<TaskOverlayProps> = ({ app, tasks, roast, onAddTask, onDeleteTask, onClose, onComplete, isDarkMode }) => {
  const [step, setStep] = useState<'SELECT' | 'CREATE' | 'DOING' | 'VERIFYING' | 'SUCCESS'>('SELECT');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  
  // Create Task State
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskType, setNewTaskType] = useState<TaskCategory>(TaskCategory.PHYSICAL);

  // Riddle State
  const [riddle, setRiddle] = useState<RiddleResponse | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [riddleError, setRiddleError] = useState('');

  // Camera State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // General State
  const [loading, setLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const handleCreateTask = () => {
    if (!newTaskDesc.trim()) return;
    
    // Determine verification method based on category
    let method: 'AI_IMAGE' | 'AI_TEXT' = 'AI_IMAGE';
    if (newTaskType === TaskCategory.MENTAL) method = 'AI_TEXT';
    
    const newTask: Task = {
      id: Date.now().toString(),
      category: newTaskType,
      description: newTaskDesc,
      durationSeconds: 60,
      verificationMethod: method,
      xpReward: 50 // Default custom task reward
    };
    
    onAddTask(newTask);
    
    // Immediate feedback before heavy async work
    setSelectedTask(newTask);
    setLoading(true);
    
    setTimeout(() => {
       startTaskLogic(newTask);
    }, 50);
  };

  const startTask = (task: Task) => {
    setSelectedTask(task);
    setLoading(true);
    
    setTimeout(() => {
      startTaskLogic(task);
    }, 50);
  };

  const startTaskLogic = async (task: Task) => {
    if (task.category === TaskCategory.MENTAL) {
      const newRiddle = await generateRiddle();
      setRiddle(newRiddle);
      setLoading(false);
      setStep('DOING');
    } else {
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({ video: true });
        setStream(newStream);
        setStep('DOING');
      } catch (err) {
        setCameraError("Camera access required.");
      }
      setLoading(false);
    }
  };

  const handleRiddleSubmit = () => {
    if (!riddle) return;
    const normalizedUser = userAnswer.trim().toLowerCase();
    const normalizedAnswer = riddle.answer.trim().toLowerCase();

    if (normalizedUser.includes(normalizedAnswer) || normalizedAnswer.includes(normalizedUser)) {
      setStep('SUCCESS');
      setTimeout(() => {
        if (selectedTask) onComplete(selectedTask);
      }, 2000);
    } else {
      setRiddleError("Incorrect. Try again.");
    }
  };

  const captureAndVerify = async () => {
    if (!videoRef.current || !selectedTask) return;
    setStep('VERIFYING');
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    const base64 = canvas.toDataURL('image/jpeg');

    const result = await verifyImageTask(base64, selectedTask.description);
    
    setAiFeedback(result.message);
    if (result.success) {
      setStep('SUCCESS');
      setTimeout(() => {
         onComplete(selectedTask);
      }, 2500);
    } else {
      setStep('DOING');
    }
  };

  const getCategoryIcon = (category: TaskCategory, isDark: boolean) => {
    const size = 20;
    switch (category) {
      case TaskCategory.MENTAL:
        return <Brain size={size} className={isDark ? 'text-purple-400' : 'text-purple-600'} />;
      case TaskCategory.READING:
        return <BookOpen size={size} className={isDark ? 'text-blue-400' : 'text-blue-600'} />;
      case TaskCategory.OUTDOORS:
        return <Sun size={size} className={isDark ? 'text-green-400' : 'text-green-600'} />;
      default: // PHYSICAL
        return <Activity size={size} className={isDark ? 'text-orange-400' : 'text-orange-600'} />;
    }
  };

  const getCategoryBg = (category: TaskCategory, isDark: boolean) => {
    switch (category) {
      case TaskCategory.MENTAL:
        return isDark ? 'bg-purple-900/40' : 'bg-purple-100';
      case TaskCategory.READING:
        return isDark ? 'bg-blue-900/40' : 'bg-blue-100';
      case TaskCategory.OUTDOORS:
        return isDark ? 'bg-green-900/40' : 'bg-green-100';
      default:
        return isDark ? 'bg-orange-900/40' : 'bg-orange-100';
    }
  };

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-md animate-in fade-in duration-300 ${isDarkMode ? 'bg-slate-900/60' : 'bg-slate-900/40'}`}>
      <div className={`w-full max-w-md rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.3)] border overflow-hidden flex flex-col max-h-[85vh] transition-colors duration-300
        ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-white/50'}
      `}>
        
        {/* Header */}
        <div className="p-8 pb-4 flex justify-between items-start">
          <div>
            <span className="text-xs font-bold text-blue-500 uppercase tracking-widest mb-1 block">Unlock Access</span>
            <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{app.name}</h2>
          </div>
          <button 
            onClick={onClose} 
            className={`p-2 rounded-full transition-colors ${isDarkMode ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600'}`}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="px-8 pb-8 overflow-y-auto flex-1 custom-scrollbar">
          
          {/* Roast Message */}
          {step === 'SELECT' && roast && (
            <div className={`mb-6 p-4 rounded-2xl flex items-start gap-3 border animate-in slide-in-from-top-2 duration-500 ${isDarkMode ? 'bg-red-900/20 border-red-500/20 text-red-300' : 'bg-red-50 border-red-100 text-red-600'}`}>
              <Flame size={20} className="shrink-0 mt-0.5" />
              <p className="text-sm font-bold italic">"{roast}"</p>
            </div>
          )}
          
          {step === 'SELECT' && (
            <div className="space-y-3 mt-4">
              <p className={`text-sm mb-4 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Complete one task to unlock 10 minutes.</p>
              
              {/* Existing Tasks */}
              {tasks.map((task, idx) => (
                <div 
                  key={task.id} 
                  className="animate-in slide-in-from-bottom-2 duration-500 fill-mode-backwards"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <div
                    onClick={() => !loading && startTask(task)}
                    className={`w-full group relative overflow-hidden rounded-[24px] transition-all duration-300 p-1 border border-transparent text-left
                      ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 hover:border-slate-600' : 'bg-slate-50 hover:bg-blue-50 hover:border-blue-100'}
                      ${loading ? 'cursor-wait opacity-70' : 'cursor-pointer'}
                    `}
                    role="button"
                  >
                    <div className="relative z-10 flex items-center p-4 gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${getCategoryBg(task.category, isDarkMode)}`}>
                          {getCategoryIcon(task.category, isDarkMode)}
                      </div>
                      <div className="flex-1 min-w-0">
                          <h3 className={`font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{task.description}</h3>
                          <p className={`text-xs uppercase font-semibold tracking-wider ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>{task.xpReward || 50} XP • {task.category}</p>
                      </div>
                      
                      {/* Action Area */}
                      {loading && selectedTask?.id === task.id ? (
                          <Loader2 className="animate-spin text-blue-500" />
                      ) : (
                          <div className="flex items-center gap-2">
                             <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteTask(task.id);
                                }}
                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white scale-90 hover:scale-100 z-20
                                  ${isDarkMode ? 'text-slate-600 bg-slate-900 shadow-md' : 'text-slate-400 bg-white shadow-sm'}
                                `}
                                title="Delete Task"
                             >
                               <Trash2 size={14} />
                             </button>
                             <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-all group-hover:translate-x-1
                                 ${isDarkMode ? 'bg-slate-700 text-slate-400 group-hover:text-white' : 'bg-white text-slate-300 group-hover:text-blue-500'}
                             `}>
                                <ArrowRight size={16} />
                             </div>
                          </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Add Custom Task Button */}
              <button
                onClick={() => setStep('CREATE')}
                disabled={loading}
                className={`w-full border-2 border-dashed rounded-[24px] p-4 flex items-center justify-center gap-2 transition-colors font-bold mt-2
                    ${isDarkMode ? 'border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300' : 'border-slate-200 text-slate-400 hover:border-blue-300 hover:text-blue-500'}
                    ${loading ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                <Plus size={20} />
                <span>Create Custom Challenge</span>
              </button>
            </div>
          )}

          {step === 'CREATE' && (
            <div className="mt-4 animate-in slide-in-from-right-4">
               <h3 className={`font-bold text-lg mb-4 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Create New Task</h3>
               
               <div className="space-y-4">
                 <div>
                   <label className={`text-xs font-bold uppercase tracking-wider block mb-2 ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>Challenge Name</label>
                   <input 
                      type="text" 
                      placeholder="e.g. Read 5 pages" 
                      value={newTaskDesc}
                      onChange={(e) => setNewTaskDesc(e.target.value)}
                      className={`w-full p-4 rounded-2xl outline-none font-medium transition-colors border
                        ${isDarkMode 
                            ? 'bg-slate-800 text-white border-slate-700 focus:border-blue-500' 
                            : 'bg-slate-50 text-slate-900 border-slate-100 focus:border-blue-500'}
                      `}
                   />
                 </div>
                 
                 <div>
                   <label className={`text-xs font-bold uppercase tracking-wider block mb-2 ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>Type</label>
                   <div className="grid grid-cols-2 gap-2">
                     {[
                       { type: TaskCategory.PHYSICAL, label: 'Physical', icon: <Activity size={16} /> },
                       { type: TaskCategory.MENTAL, label: 'Mental', icon: <Brain size={16} /> },
                       { type: TaskCategory.READING, label: 'Reading', icon: <BookOpen size={16} /> },
                       { type: TaskCategory.OUTDOORS, label: 'Outdoors', icon: <Sun size={16} /> },
                     ].map(opt => (
                        <button 
                          key={opt.type}
                          onClick={() => setNewTaskType(opt.type)}
                          className={`p-3 rounded-xl border-2 font-bold transition-all flex items-center justify-center gap-2 text-sm
                            ${newTaskType === opt.type 
                                ? (isDarkMode ? 'border-blue-500 bg-blue-500/20 text-blue-400' : 'border-blue-500 bg-blue-50 text-blue-600')
                                : (isDarkMode ? 'border-slate-700 text-slate-500 hover:border-slate-600' : 'border-slate-100 text-slate-400 hover:border-slate-200')
                            }
                          `}
                        >
                          {opt.icon}
                          {opt.label}
                        </button>
                     ))}
                   </div>
                 </div>

                 <div className="flex gap-3 mt-6">
                   <button onClick={() => setStep('SELECT')} className={`flex-1 py-4 font-bold rounded-2xl ${isDarkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}>Cancel</button>
                   <button 
                      onClick={handleCreateTask}
                      disabled={!newTaskDesc.trim()}
                      className="flex-1 py-4 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Create & Start
                   </button>
                 </div>
               </div>
            </div>
          )}

          {step === 'DOING' && selectedTask?.category === TaskCategory.MENTAL && (
            <div className="flex flex-col gap-6 mt-4">
              {riddle ? (
                <>
                   <div className={`p-6 rounded-[24px] ${isDarkMode ? 'bg-purple-900/20' : 'bg-purple-50'}`}>
                    <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">The Challenge</span>
                    <p className={`text-xl font-medium mt-2 leading-relaxed ${isDarkMode ? 'text-purple-100' : 'text-purple-900'}`}>"{riddle.question}"</p>
                  </div>
                  
                  {riddleError && <div className="text-red-500 text-sm text-center bg-red-500/10 py-2 rounded-xl border border-red-500/20">{riddleError}</div>}
                  
                  <input
                    type="text"
                    placeholder="Enter answer..."
                    className={`w-full p-4 rounded-2xl border border-transparent focus:ring-4 outline-none transition-all text-center text-lg font-medium
                        ${isDarkMode 
                            ? 'bg-slate-800 text-white focus:bg-slate-700 focus:border-purple-500/50 focus:ring-purple-900/50 placeholder:text-slate-600' 
                            : 'bg-slate-50 text-slate-800 focus:border-purple-200 focus:bg-white focus:ring-purple-50 placeholder:text-slate-400'}
                    `}
                    value={userAnswer}
                    onChange={(e) => {
                      setUserAnswer(e.target.value);
                      setRiddleError('');
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && handleRiddleSubmit()}
                  />
                  
                  <div className="flex justify-between items-center mt-2">
                    <button 
                      onClick={() => alert(`HINT: ${riddle.hint}`)} 
                      className={`text-sm font-medium transition-colors ${isDarkMode ? 'text-slate-500 hover:text-purple-400' : 'text-slate-400 hover:text-purple-500'}`}
                    >
                      Need a hint?
                    </button>
                    <button
                      onClick={handleRiddleSubmit}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-full font-bold shadow-[0_10px_20px_-5px_rgba(147,51,234,0.3)] transition-all transform active:scale-95"
                    >
                      Unlock
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center py-12 gap-4">
                  <Loader2 className="animate-spin text-slate-300" size={32} />
                  <span className={`text-sm font-medium ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Generating Riddle...</span>
                </div>
              )}
            </div>
          )}

          {step === 'DOING' && selectedTask?.category !== TaskCategory.MENTAL && (
            <div className="flex flex-col items-center gap-6 mt-2">
              {cameraError ? (
                <div className="text-red-500 bg-red-500/10 border border-red-500/20 p-4 rounded-2xl text-center w-full">
                  {cameraError}
                </div>
              ) : (
                <div className={`relative w-full aspect-[4/3] rounded-[32px] overflow-hidden shadow-inner ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                  <video
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    onLoadedMetadata={() => videoRef.current?.play()}
                    ref={(ref) => {
                        videoRef.current = ref;
                        if (ref && stream) {
                            ref.srcObject = stream;
                        }
                    }}
                  />
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center z-20">
                    <button
                      onClick={captureAndVerify}
                      className={`p-4 rounded-full shadow-lg hover:scale-110 active:scale-95 transition-all ${isDarkMode ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-white hover:bg-slate-50 text-slate-900'}`}
                    >
                      <Camera size={28} />
                    </button>
                  </div>
                </div>
              )}
              <div className="text-center">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-2 uppercase tracking-wide ${getCategoryBg(selectedTask.category, isDarkMode)} ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{selectedTask.category} Task</span>
                <p className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{selectedTask.description}</p>
              </div>
            </div>
          )}

          {step === 'VERIFYING' && (
            <div className="flex flex-col items-center justify-center h-64 gap-6">
              <div className="relative p-6">
                <div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping opacity-20"></div>
                <RefreshCw className="animate-spin text-blue-500 relative z-10" size={40} />
              </div>
              <div className="text-center">
                <p className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Checking...</p>
                <p className={`text-sm ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>AI is verifying your {selectedTask?.category.toLowerCase()} activity</p>
              </div>
            </div>
          )}

          {step === 'SUCCESS' && (
            <div className="flex flex-col items-center justify-center h-64 gap-6 animate-in zoom-in-90 duration-500">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-2 ${isDarkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-500'}`}>
                 <CheckCircle size={40} />
              </div>
              <div className="text-center">
                <h3 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Unlocked!</h3>
                {aiFeedback && <p className={`mt-2 text-sm italic ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>"{aiFeedback}"</p>}
                <div className="mt-4 px-4 py-1 rounded-full bg-yellow-400/20 text-yellow-600 font-bold text-sm inline-block">
                  +{selectedTask?.xpReward || 50} XP
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};