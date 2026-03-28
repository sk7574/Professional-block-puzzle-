import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Map, Settings as SettingsIcon, Lock } from 'lucide-react';
import HomeScreen from './HomeScreen';
import AdventuresScreen from './AdventuresScreen';
import SettingsScreen from './SettingsScreen';
import { playSound } from '../utils/audio';
import { useGameStore } from '../store/useGameStore';

interface MainScreenProps {
  onStartGame: (level: number) => void;
}

export default function MainScreen({ onStartGame }: MainScreenProps) {
  const [activeTab, setActiveTab] = useState<'adventures' | 'home' | 'settings'>('home');
  const [showComingSoon, setShowComingSoon] = useState(false);
  const { highestLevel } = useGameStore();

  const handleTabChange = (tab: 'adventures' | 'home' | 'settings') => {
    if (tab === 'adventures') {
      playSound('click');
      setShowComingSoon(true);
      setTimeout(() => setShowComingSoon(false), 2000);
      return;
    }
    if (tab !== activeTab) {
      playSound('click');
      setActiveTab(tab);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-stone-900 overflow-hidden relative">
      {/* Wood texture background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
        backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px)'
      }} />

      <div className="flex-1 relative z-10 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="absolute inset-0"
            >
              <HomeScreen onStartGame={() => onStartGame(highestLevel)} />
            </motion.div>
          )}
          {activeTab === 'adventures' && (
            <motion.div
              key="adventures"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="absolute inset-0"
            >
              <AdventuresScreen onStartGame={onStartGame} />
            </motion.div>
          )}
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute inset-0"
            >
              <SettingsScreen />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Navigation */}
      <div className="h-20 bg-stone-950 border-t border-stone-800 flex items-center justify-around px-4 z-20 pb-safe relative">
        <AnimatePresence>
          {showComingSoon && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute -top-12 left-1/2 -translate-x-1/2 bg-stone-800 text-amber-500 px-4 py-2 rounded-full shadow-lg border border-stone-700 flex items-center gap-2 text-sm font-medium z-50 whitespace-nowrap"
            >
              <Lock size={14} />
              Coming Soon
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={() => handleTabChange('adventures')}
          className={`flex flex-col items-center justify-center w-20 h-full transition-colors ${activeTab === 'adventures' ? 'text-amber-500' : 'text-stone-500 hover:text-stone-400'}`}
        >
          <div className="relative mb-1">
            <Map size={24} />
            <div className="absolute -bottom-1 -right-1 bg-stone-950 rounded-full p-0.5">
              <Lock size={10} className="text-amber-500" />
            </div>
          </div>
          <span className="text-xs font-medium">Adventures</span>
        </button>
        <button
          onClick={() => handleTabChange('home')}
          className={`flex flex-col items-center justify-center w-20 h-full transition-colors ${activeTab === 'home' ? 'text-amber-500' : 'text-stone-500 hover:text-stone-400'}`}
        >
          <Home size={24} className="mb-1" />
          <span className="text-xs font-medium">Home</span>
        </button>
        <button
          onClick={() => handleTabChange('settings')}
          className={`flex flex-col items-center justify-center w-20 h-full transition-colors ${activeTab === 'settings' ? 'text-amber-500' : 'text-stone-500 hover:text-stone-400'}`}
        >
          <SettingsIcon size={24} className="mb-1" />
          <span className="text-xs font-medium">Settings</span>
        </button>
      </div>
    </div>
  );
}
