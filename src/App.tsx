import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import LoadingScreen from './components/LoadingScreen';
import MainScreen from './components/MainScreen';
import GameScreen from './components/GameScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'loading' | 'main' | 'game'>('loading');
  const [activeLevel, setActiveLevel] = useState<number>(1);

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setCurrentScreen('main');
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  const startGame = (level: number) => {
    setActiveLevel(level);
    setCurrentScreen('game');
  };

  const goHome = () => {
    setCurrentScreen('main');
  };

  return (
    <div className="w-full h-[100dvh] bg-stone-900 text-stone-100 overflow-hidden font-sans select-none">
      <AnimatePresence mode="wait">
        {currentScreen === 'loading' && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            <LoadingScreen />
          </motion.div>
        )}
        {currentScreen === 'main' && (
          <motion.div
            key="main"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute inset-0"
          >
            <MainScreen onStartGame={startGame} />
          </motion.div>
        )}
        {currentScreen === 'game' && (
          <motion.div
            key="game"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="absolute inset-0"
          >
            <GameScreen 
              level={activeLevel} 
              onExit={goHome} 
              onNextLevel={(nextLevel) => setActiveLevel(nextLevel)} 
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
