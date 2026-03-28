import React, { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { Volume2, VolumeX, Vibrate, VibrateOff, Trash2, AlertTriangle } from 'lucide-react';
import { playSound } from '../utils/audio';
import { motion, AnimatePresence } from 'motion/react';

export default function SettingsScreen() {
  const { soundEnabled, vibrationEnabled, toggleSound, toggleVibration, resetData } = useGameStore();
  const [isClearDataModalOpen, setIsClearDataModalOpen] = useState(false);
  const [isClearDataConfirmed, setIsClearDataConfirmed] = useState(false);

  const handleToggleSound = () => {
    toggleSound();
    playSound('click');
  };

  const handleToggleVibration = () => {
    toggleVibration();
    playSound('click');
  };

  const handleClearData = () => {
    playSound('click');
    localStorage.removeItem('wooden-block-storage');
    resetData();
    window.location.reload();
  };

  return (
    <div className="w-full h-full flex flex-col p-6 relative">
      <h2 className="text-3xl font-bold text-amber-500 tracking-widest uppercase mb-8 mt-12 text-center drop-shadow-md">
        Settings
      </h2>

      <div className="flex flex-col gap-4 max-w-md mx-auto w-full">
        <div className="bg-stone-800/80 backdrop-blur-md rounded-2xl p-6 flex items-center justify-between border border-stone-700 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-stone-700 flex items-center justify-center text-amber-500">
              {soundEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-200">Sound Effects</h3>
              <p className="text-sm text-stone-400">Wood clicks and UI sounds</p>
            </div>
          </div>
          <button
            onClick={handleToggleSound}
            className={`w-14 h-8 rounded-full p-1 transition-colors ${soundEnabled ? 'bg-amber-600' : 'bg-stone-600'}`}
          >
            <div className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${soundEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
          </button>
        </div>

        <div className="bg-stone-800/80 backdrop-blur-md rounded-2xl p-6 flex items-center justify-between border border-stone-700 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-stone-700 flex items-center justify-center text-amber-500">
              {vibrationEnabled ? <Vibrate size={24} /> : <VibrateOff size={24} />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-200">Vibration</h3>
              <p className="text-sm text-stone-400">Haptic feedback on drop</p>
            </div>
          </div>
          <button
            onClick={handleToggleVibration}
            className={`w-14 h-8 rounded-full p-1 transition-colors ${vibrationEnabled ? 'bg-amber-600' : 'bg-stone-600'}`}
          >
            <div className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform ${vibrationEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
          </button>
        </div>
        <div className="bg-stone-800/80 backdrop-blur-md rounded-2xl p-6 flex items-center justify-between border border-stone-700 shadow-lg mt-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-900/30 flex items-center justify-center text-red-500">
              <Trash2 size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-red-400">Clear All Data</h3>
              <p className="text-sm text-stone-400">Reset progress and settings</p>
            </div>
          </div>
          <button
            onClick={() => {
              playSound('click');
              setIsClearDataModalOpen(true);
              setIsClearDataConfirmed(false);
            }}
            className="px-4 py-2 bg-red-900/50 hover:bg-red-800/50 text-red-400 border border-red-900/50 rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors text-sm"
          >
            Clear
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isClearDataModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              style={{ willChange: 'transform, opacity' }}
              className="bg-stone-800 border-2 border-red-900/50 rounded-3xl p-6 w-full max-w-sm shadow-2xl flex flex-col items-center text-center"
            >
              <div className="w-16 h-16 rounded-full bg-red-900/30 flex items-center justify-center text-red-500 mb-4">
                <AlertTriangle size={32} />
              </div>
              <h2 className="text-2xl font-black text-red-500 uppercase tracking-widest mb-2">Critical Warning</h2>
              <p className="text-stone-300 mb-6 text-sm leading-relaxed">
                You are about to permanently delete all local data. This includes all your <strong>level progress</strong>, <strong>high scores</strong>, and <strong>custom preferences</strong>. This action cannot be undone.
              </p>
              
              <label className="flex items-center gap-3 mb-8 w-full bg-stone-900/50 p-4 rounded-xl border border-stone-700 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={isClearDataConfirmed}
                  onChange={(e) => {
                    playSound('click');
                    setIsClearDataConfirmed(e.target.checked);
                  }}
                  className="w-5 h-5 rounded border-stone-600 text-red-500 focus:ring-red-500 focus:ring-offset-stone-900 bg-stone-800"
                />
                <span className="text-stone-300 font-medium text-sm text-left">I understand and accept that all my data will be wiped.</span>
              </label>
              
              <div className="flex gap-4 w-full">
                <button 
                  onClick={() => { 
                    playSound('click'); 
                    setIsClearDataModalOpen(false); 
                  }} 
                  className="flex-1 py-4 bg-stone-700 hover:bg-stone-600 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleClearData} 
                  disabled={!isClearDataConfirmed}
                  className={`flex-1 py-4 rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors ${
                    isClearDataConfirmed 
                      ? 'bg-red-600 hover:bg-red-500 text-white' 
                      : 'bg-stone-700 text-stone-500 cursor-not-allowed'
                  }`}
                >
                  Confirm Clear Data
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
