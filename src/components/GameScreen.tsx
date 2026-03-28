import React, { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, Settings, RotateCcw, Home, Lightbulb } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { playSound, vibrate, initAudio } from '../utils/audio';
import { Shape, generateShape, generateLevelGrid, canFitAnywhere, getLevelDescription, findValidPlacement } from '../utils/shapes';

interface GameScreenProps {
  level: number;
  onExit: () => void;
  onNextLevel: (level: number) => void;
}

type DraggedShape = {
  shape: Shape;
  trayIndex: number;
  offsetX: number;
  offsetY: number;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
};

export default function GameScreen({ level, onExit, onNextLevel }: GameScreenProps) {
  const { highestLevel, setHighestLevel, highScore, setHighScore, soundEnabled, vibrationEnabled, toggleSound, toggleVibration, difficulty } = useGameStore();

  const [grid, setGrid] = useState<number[][]>(() => generateLevelGrid(level, difficulty));
  const [tray, setTray] = useState<(Shape | null)[]>([null, null, null]);
  const [score, setScore] = useState(0);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  
  const [draggedShape, setDraggedShape] = useState<DraggedShape | null>(null);
  const [hintCells, setHintCells] = useState<{r: number, c: number}[]>([]);
  
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'exit' | 'restart' | null>(null);
  const [gameState, setGameState] = useState<'playing' | 'animating_win' | 'won' | 'lost' | 'level_transition'>('playing');

  const gridRef = useRef<HTMLDivElement>(null);
  const draggedShapeRef = useRef<HTMLDivElement>(null);
  const hoverPosRef = useRef<{ r: number; c: number } | null>(null);
  const requestRef = useRef<number>();
  const lastEventRef = useRef<PointerEvent | null>(null);
  const hintTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [cellSize, setCellSize] = useState(0);

  useLayoutEffect(() => {
    if (draggedShape && draggedShapeRef.current) {
      draggedShapeRef.current.style.transition = 'none';
      draggedShapeRef.current.style.transform = `translate3d(${draggedShape.clientX - draggedShape.offsetX}px, ${draggedShape.clientY - draggedShape.offsetY}px, 0)`;
    }
  }, [draggedShape]);

  // Initialize tray
  useEffect(() => {
    const newGrid = generateLevelGrid(level, difficulty);
    setGrid(newGrid);
    setTray([generateShape(newGrid), generateShape(newGrid), generateShape(newGrid)]);
    setScore(0);
    setGameState('playing');
  }, [level, difficulty]);

  // Calculate cell size
  useEffect(() => {
    const updateSize = () => {
      if (gridRef.current) {
        const firstCell = gridRef.current.querySelector(':first-child');
        if (firstCell) {
          setCellSize(firstCell.getBoundingClientRect().width);
        } else {
          setCellSize(gridRef.current.clientWidth / 8);
        }
      }
    };
    updateSize();
    const timeoutId = setTimeout(updateSize, 100);
    window.addEventListener('resize', updateSize);
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Check win/loss condition
  useEffect(() => {
    if (gameState !== 'playing') return;

    // Check win
    const isFull = grid.every(row => row.every(cell => cell !== 0));
    if (isFull) {
      playSound('win');
      setGameState('animating_win');
      return;
    }

    // Check loss
    const hasAvailableShapes = tray.some(shape => shape !== null);
    if (!hasAvailableShapes) return; // Wait for tray to refill

    const canPlaceAny = tray.some(shape => shape && canFitAnywhere(grid, shape));
    if (!canPlaceAny) {
      playSound('error');
      if (score > highScore) {
        setIsNewHighScore(true);
        setHighScore(score);
      } else {
        setIsNewHighScore(false);
      }
      setGameState('lost');
    }
  }, [grid, tray, gameState, level, highestLevel, score, highScore, setHighestLevel, setHighScore]);

  // Handle win animation
  useEffect(() => {
    let timeouts: NodeJS.Timeout[] = [];
    if (gameState === 'animating_win') {
      setTray([null, null, null]); // Hide remaining shapes in tray
      setHintCells([]); // Clear any active hints
      if (hintTimeoutRef.current) {
        clearTimeout(hintTimeoutRef.current);
        hintTimeoutRef.current = null;
      }
      
      const centerR = 3.5;
      const centerC = 3.5;
      const cells: { r: number, c: number, dist: number }[] = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const dist = Math.sqrt(Math.pow(r - centerR, 2) + Math.pow(c - centerC, 2));
          cells.push({ r, c, dist });
        }
      }
      cells.sort((a, b) => a.dist - b.dist);
      
      let delay = 0;
      cells.forEach((cell, i) => {
        const t = setTimeout(() => {
          setGrid(prev => {
            const g = [...prev.map(row => [...row])];
            g[cell.r][cell.c] = 3; // 3 is the special animation state
            return g;
          });
          if (i % 8 === 0) playSound('pickup'); // Play sound occasionally to not overwhelm
        }, delay);
        timeouts.push(t);
        delay += 15; // 15ms per cell
      });
      
      const tFinal = setTimeout(() => {
        setGameState('won');
        if (level === highestLevel) {
          setHighestLevel(level + 1);
        }
        if (score > highScore) {
          setIsNewHighScore(true);
          setHighScore(score);
        } else {
          setIsNewHighScore(false);
        }
      }, delay + 500);
      timeouts.push(tFinal);
    }
    
    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [gameState, level, highestLevel, score, highScore, setHighestLevel, setHighScore]);

  const gridRectRef = useRef<DOMRect | null>(null);

  const handlePointerDown = (e: React.PointerEvent, shape: Shape, index: number) => {
    if (gameState !== 'playing' || isMenuOpen || confirmAction) return;
    
    e.preventDefault();
    initAudio(); // Ensure audio context is resumed on interaction
    const target = e.currentTarget as HTMLElement;
    
    if (gridRef.current) {
      gridRectRef.current = gridRef.current.getBoundingClientRect();
    }
    
    const targetRect = target.getBoundingClientRect();
    
    // Calculate exact offset of the pointer relative to the shape's top-left corner
    const pointerOffsetX = e.clientX - targetRect.left;
    const pointerOffsetY = e.clientY - targetRect.top;
    
    // Scale the offset to match the dragged shape's size
    const trayWidth = targetRect.width || 1;
    const trayHeight = targetRect.height || 1;
    
    // The dragged shape has cells of size `cellSize` and gaps of 4px
    const draggedWidth = shape[0].length * cellSize + Math.max(0, shape[0].length - 1) * 4;
    const draggedHeight = shape.length * cellSize + Math.max(0, shape.length - 1) * 4;
    
    const offsetX = (pointerOffsetX / trayWidth) * draggedWidth;
    const offsetY = (pointerOffsetY / trayHeight) * draggedHeight;

    playSound('pickup');
    vibrate(50);

    setDraggedShape({
      shape,
      trayIndex: index,
      offsetX,
      offsetY,
      clientX: e.clientX,
      clientY: e.clientY,
      startX: targetRect.left,
      startY: targetRect.top
    });
  };

  const clearHover = useCallback(() => {
    if (!gridRef.current) return;
    const overlays = gridRef.current.querySelectorAll('.hover-overlay:not(.hidden)');
    overlays.forEach(el => el.classList.add('hidden'));
  }, []);

  const applyHover = useCallback((pos: { r: number, c: number }, shape: Shape) => {
    if (!gridRef.current) return;
    for (let sr = 0; sr < shape.length; sr++) {
      for (let sc = 0; sc < shape[0].length; sc++) {
        if (shape[sr][sc] === 1) {
          const cell = gridRef.current.querySelector(`[data-coord="${pos.r + sr}-${pos.c + sc}"]`);
          if (cell) {
            const overlay = cell.querySelector('.hover-overlay');
            if (overlay) overlay.classList.remove('hidden');
          }
        }
      }
    }
  }, []);

  const updatePosition = useCallback(() => {
    if (!draggedShape || !lastEventRef.current) return;
    const e = lastEventRef.current;
    
    if (draggedShapeRef.current) {
      draggedShapeRef.current.style.transform = `translate3d(${e.clientX - draggedShape.offsetX}px, ${e.clientY - draggedShape.offsetY}px, 0)`;
    }

    if (gridRef.current && gridRectRef.current) {
      const gridRect = gridRectRef.current;
      const shapeLeft = e.clientX - draggedShape.offsetX;
      const shapeTop = e.clientY - draggedShape.offsetY;

      // Calculate grid coordinates accounting for 8px padding (p-2) and 4px gap (gap-1)
      const r = Math.round((shapeTop - gridRect.top - 8) / (cellSize + 4));
      const c = Math.round((shapeLeft - gridRect.left - 8) / (cellSize + 4));

      // Check if valid
      let isValid = true;
      const shape = draggedShape.shape;
      
      if (r >= 0 && r + shape.length <= 8 && c >= 0 && c + shape[0].length <= 8) {
        for (let sr = 0; sr < shape.length; sr++) {
          for (let sc = 0; sc < shape[0].length; sc++) {
            if (shape[sr][sc] === 1 && grid[r + sr][c + sc] !== 0) {
              isValid = false;
              break;
            }
          }
        }
      } else {
        isValid = false;
      }

      if (isValid) {
        if (!hoverPosRef.current || hoverPosRef.current.r !== r || hoverPosRef.current.c !== c) {
          clearHover();
          const newPos = { r, c };
          hoverPosRef.current = newPos;
          applyHover(newPos, shape);
        }
      } else {
        if (hoverPosRef.current !== null) {
          clearHover();
          hoverPosRef.current = null;
        }
      }
    }
    
    requestRef.current = undefined;
  }, [draggedShape, cellSize, grid, clearHover, applyHover]);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!draggedShape) return;
    lastEventRef.current = e;
    if (requestRef.current === undefined) {
      requestRef.current = requestAnimationFrame(updatePosition);
    }
  }, [draggedShape, updatePosition]);

  const handlePointerUp = useCallback((e: PointerEvent) => {
    if (!draggedShape) return;

    if (requestRef.current !== undefined) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = undefined;
    }

    if (hoverPosRef.current) {
      // Place shape
      playSound('drop');
      vibrate(20);
      
      const newGrid = [...grid.map(row => [...row])];
      const shape = draggedShape.shape;
      let blocksPlaced = 0;

      for (let sr = 0; sr < shape.length; sr++) {
        for (let sc = 0; sc < shape[0].length; sc++) {
          if (shape[sr][sc] === 1) {
            newGrid[hoverPosRef.current.r + sr][hoverPosRef.current.c + sc] = 1;
            blocksPlaced++;
          }
        }
      }

      setGrid(newGrid);
      const scoreToAdd = (blocksPlaced * 10) + ((level - 1) * 10);
      setScore(s => s + scoreToAdd);

      // Update tray
      const newTray = [...tray];
      newTray[draggedShape.trayIndex] = null;
      setTray(newTray);

      // Refill tray slot after a short delay
      setTimeout(() => {
        setTray(currentTray => {
          const t = [...currentTray];
          t[draggedShape.trayIndex] = generateShape(newGrid);
          return t;
        });
      }, 300);

    } else {
      // Snap back
      playSound('error');
      if (draggedShapeRef.current) {
        draggedShapeRef.current.style.transition = 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        draggedShapeRef.current.style.transformOrigin = 'top left';
        draggedShapeRef.current.style.transform = `translate3d(${draggedShape.startX}px, ${draggedShape.startY}px, 0) scale(${cellSize ? 16 / cellSize : 1})`;
        
        clearHover();
        hoverPosRef.current = null;
        
        setTimeout(() => {
          setDraggedShape(null);
        }, 200);
        return;
      }
    }

    clearHover();
    setDraggedShape(null);
    hoverPosRef.current = null;
  }, [draggedShape, grid, tray, level, clearHover]);

  useEffect(() => {
    return () => {
      if (requestRef.current !== undefined) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (draggedShape) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggedShape, handlePointerMove, handlePointerUp]);

  const handleRestart = () => {
    playSound('click');
    const newGrid = generateLevelGrid(level, difficulty);
    setGrid(newGrid);
    setTray([null, null, null]);
    setTimeout(() => {
      setTray([generateShape(newGrid), generateShape(newGrid), generateShape(newGrid)]);
    }, 100);
    setScore(0);
    setGameState('playing');
    setConfirmAction(null);
    setIsMenuOpen(false);
  };

  const handleHint = () => {
    if (gameState !== 'playing') return;
    playSound('click');
    
    if (hintTimeoutRef.current) {
      clearTimeout(hintTimeoutRef.current);
    }
    
    for (let i = 0; i < tray.length; i++) {
      const shape = tray[i];
      if (shape) {
        const placement = findValidPlacement(grid, shape);
        if (placement) {
          const newHintCells: {r: number, c: number}[] = [];
          for (let sr = 0; sr < shape.length; sr++) {
            for (let sc = 0; sc < shape[0].length; sc++) {
              if (shape[sr][sc] === 1) {
                newHintCells.push({ r: placement.r + sr, c: placement.c + sc });
              }
            }
          }
          setHintCells(newHintCells);
          hintTimeoutRef.current = setTimeout(() => {
            setHintCells([]);
            hintTimeoutRef.current = null;
          }, 3000);
          return;
        }
      }
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#4e342e] relative overflow-hidden touch-none">
      {/* Hyper-realistic Wood table background */}
      <div className="absolute inset-0 bg-[#3e2723]" />
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
        backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px)',
      }} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.15)_0%,rgba(0,0,0,0.6)_100%)] pointer-events-none" />

      {/* HUD */}
      <div className="h-20 flex items-center justify-between px-6 z-10 bg-stone-950/50 backdrop-blur-sm border-b border-stone-800">
        <div className="flex flex-col">
          <span className="text-xs text-stone-400 uppercase tracking-wider font-bold">Score</span>
          <span className={`text-2xl font-black text-amber-500 ${gameState === 'animating_win' ? 'animate-pulse scale-110 transition-transform text-amber-300' : 'transition-transform'}`}>{score}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-xs text-stone-400 uppercase tracking-wider font-bold">Level</span>
          <span className={`text-2xl font-black text-amber-100 ${gameState === 'animating_win' ? 'animate-pulse scale-110 transition-transform text-white' : 'transition-transform'}`}>{level}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleHint}
            className="w-12 h-12 flex items-center justify-center rounded-xl bg-stone-800 text-amber-500 border border-stone-700 shadow-md active:scale-95 transition-transform"
          >
            <Lightbulb size={24} />
          </button>
          <button
            onClick={() => { playSound('click'); setIsMenuOpen(true); }}
            className="w-12 h-12 flex items-center justify-center rounded-xl bg-stone-800 text-amber-500 border border-stone-700 shadow-md active:scale-95 transition-transform"
          >
            <Menu size={24} />
          </button>
        </div>
      </div>

      {/* Game Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 z-10 w-full max-w-md mx-auto">
        {/* Grid */}
        <div 
          ref={gridRef}
          className="w-full aspect-square bg-[#2d1b15] rounded-xl p-2 grid grid-cols-8 grid-rows-8 gap-1 shadow-[inset_0_10px_20px_rgba(0,0,0,0.8),0_2px_4px_rgba(255,255,255,0.1)] border-4 border-[#1e100a] relative"
        >
          {grid.map((row, r) => 
            row.map((cell, c) => {
              const isHinted = hintCells.some(hc => hc.r === r && hc.c === c);
              return (
                <div 
                  key={`${r}-${c}`}
                  data-coord={`${r}-${c}`}
                  className={`w-full h-full rounded-sm transition-all duration-300 relative
                    ${cell === 1 ? 'bg-gradient-to-br from-[#ffb300] to-[#f57c00] shadow-[inset_0_2px_4px_rgba(255,255,255,0.5),inset_0_-2px_4px_rgba(0,0,0,0.5),0_4px_8px_rgba(0,0,0,0.6)] border border-[#e65100]' : ''}
                    ${cell === 2 ? 'bg-[#3e2723] border border-[#1e100a] shadow-[inset_0_4px_8px_rgba(0,0,0,0.8)]' : ''}
                    ${cell === 0 ? 'bg-[#1e100a]/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)]' : ''}
                    ${cell === 3 ? 'bg-white shadow-[0_0_30px_rgba(255,255,255,1)] scale-125 opacity-0' : ''}
                    ${isHinted ? 'ring-2 ring-yellow-400 ring-inset bg-yellow-400/20' : ''}
                  `}
                >
                  {cell === 1 && (
                     <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
                      backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.1), rgba(0,0,0,0.1) 2px, transparent 2px, transparent 4px)'
                    }} />
                  )}
                  <div className="hover-overlay absolute inset-0 bg-green-500/60 rounded-sm shadow-[0_0_15px_rgba(34,197,94,0.8),inset_0_0_10px_rgba(34,197,94,0.5)] ring-2 ring-green-400 ring-inset z-10 pointer-events-none hidden animate-pulse" />
                </div>
              );
            })
          )}
        </div>

        {/* Tray */}
        <div className="w-full h-32 mt-8 flex items-center justify-around bg-stone-800/50 rounded-2xl p-4 border border-stone-700 shadow-inner">
          {tray.map((shape, index) => (
            <div key={`tray-${index}`} className="w-20 h-20 flex items-center justify-center relative">
              <AnimatePresence>
                {shape && (!draggedShape || draggedShape.trayIndex !== index) && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    onPointerDown={(e) => handlePointerDown(e, shape, index)}
                    className="grid gap-[2px] cursor-grab active:cursor-grabbing touch-none"
                    style={{ 
                      willChange: 'transform, opacity',
                      gridTemplateColumns: `repeat(${shape[0].length}, 1fr)`,
                      gridTemplateRows: `repeat(${shape.length}, 1fr)`,
                      width: `${shape[0].length * 16}px`,
                      height: `${shape.length * 16}px`
                    }}
                  >
                    {shape.map((row, r) => 
                      row.map((cell, c) => (
                        <div key={`tray-cell-${r}-${c}`} className="w-full h-full">
                          {cell === 1 && (
                            <div className="w-full h-full bg-gradient-to-br from-[#ffb300] to-[#f57c00] rounded-[2px] shadow-[inset_0_1px_2px_rgba(255,255,255,0.5),inset_0_-1px_2px_rgba(0,0,0,0.5),0_2px_4px_rgba(0,0,0,0.6)] border border-[#e65100] relative overflow-hidden">
                               <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
                                backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.1), rgba(0,0,0,0.1) 2px, transparent 2px, transparent 4px)'
                              }} />
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Dragged Shape Portal-like rendering */}
      {draggedShape && (
        <div 
          ref={draggedShapeRef}
          className="fixed pointer-events-none z-50"
          style={{
            left: 0,
            top: 0,
            willChange: 'transform',
            transform: `translate3d(${draggedShape.clientX - draggedShape.offsetX}px, ${draggedShape.clientY - draggedShape.offsetY}px, 0)`,
            width: `${draggedShape.shape[0].length * cellSize + Math.max(0, draggedShape.shape[0].length - 1) * 4}px`,
            height: `${draggedShape.shape.length * cellSize + Math.max(0, draggedShape.shape.length - 1) * 4}px`,
          }}
        >
          <motion.div 
            initial={{ scale: cellSize ? 16 / cellSize : 1, opacity: 0.8, y: 0 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="grid drop-shadow-2xl w-full h-full"
            style={{
              willChange: 'transform, opacity',
              gap: '4px',
              gridTemplateColumns: `repeat(${draggedShape.shape[0].length}, 1fr)`,
              gridTemplateRows: `repeat(${draggedShape.shape.length}, 1fr)`,
              transformOrigin: `${(draggedShape.offsetX / (draggedShape.shape[0].length * cellSize + Math.max(0, draggedShape.shape[0].length - 1) * 4)) * 100}% ${(draggedShape.offsetY / (draggedShape.shape.length * cellSize + Math.max(0, draggedShape.shape.length - 1) * 4)) * 100}%`
            }}
          >
            {draggedShape.shape.map((row, r) => 
              row.map((cell, c) => (
                <div key={`drag-${r}-${c}`} className="w-full h-full">
                  {cell === 1 && (
                    <div className="w-full h-full bg-gradient-to-br from-[#ffb300] to-[#f57c00] rounded-sm shadow-[inset_0_2px_4px_rgba(255,255,255,0.5),inset_0_-2px_4px_rgba(0,0,0,0.5),0_10px_20px_rgba(0,0,0,0.6)] border border-[#e65100] relative overflow-hidden">
                       <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
                        backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.1), rgba(0,0,0,0.1) 2px, transparent 2px, transparent 4px)'
                      }} />
                    </div>
                  )}
                </div>
              ))
            )}
          </motion.div>
        </div>
      )}

      {/* Menus and Popups */}
      <AnimatePresence>
        {isMenuOpen && !confirmAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.8, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: 30, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
              style={{ willChange: 'transform, opacity' }}
              className="bg-stone-800 border-2 border-stone-700 rounded-3xl p-6 w-full max-w-sm shadow-2xl flex flex-col gap-4"
            >
              <h2 className="text-2xl font-black text-amber-500 text-center uppercase tracking-widest mb-4">Paused</h2>
              
              <button onClick={() => { playSound('click'); setIsMenuOpen(false); }} className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors">
                Resume
              </button>
              
              <div className="flex gap-4">
                <button onClick={() => { playSound('click'); toggleSound(); }} className={`flex-1 py-4 rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors flex items-center justify-center gap-2 ${soundEnabled ? 'bg-stone-700 text-amber-500' : 'bg-stone-900 text-stone-500'}`}>
                  Sound {soundEnabled ? 'On' : 'Off'}
                </button>
                <button onClick={() => { playSound('click'); toggleVibration(); }} className={`flex-1 py-4 rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors flex items-center justify-center gap-2 ${vibrationEnabled ? 'bg-stone-700 text-amber-500' : 'bg-stone-900 text-stone-500'}`}>
                  Vibes {vibrationEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <button onClick={() => { playSound('click'); setConfirmAction('restart'); }} className="w-full py-4 bg-stone-700 hover:bg-stone-600 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors flex items-center justify-center gap-2">
                <RotateCcw size={20} /> Restart Level
              </button>

              <button onClick={() => { playSound('click'); setConfirmAction('exit'); }} className="w-full py-4 bg-red-900/50 hover:bg-red-800/50 text-red-400 border border-red-900/50 rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors flex items-center justify-center gap-2 mt-4">
                <Home size={20} /> Exit to Home
              </button>
            </motion.div>
          </motion.div>
        )}

        {confirmAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.8, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: 30, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
              style={{ willChange: 'transform, opacity' }}
              className="bg-stone-800 border-2 border-stone-700 rounded-3xl p-6 w-full max-w-sm shadow-2xl flex flex-col items-center text-center"
            >
              <h2 className="text-2xl font-black text-amber-500 uppercase tracking-widest mb-2">Are you sure?</h2>
              <p className="text-stone-400 mb-8">
                {confirmAction === 'exit' ? 'Your current progress will be lost.' : 'This will restart the current level.'}
              </p>
              
              <div className="flex gap-4 w-full">
                <button onClick={() => { playSound('click'); setConfirmAction(null); }} className="flex-1 py-4 bg-stone-700 hover:bg-stone-600 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors">
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    playSound('click');
                    if (confirmAction === 'exit') onExit();
                    if (confirmAction === 'restart') handleRestart();
                  }} 
                  className="flex-1 py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors"
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {gameState === 'won' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.8, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: 30, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
              style={{ willChange: 'transform, opacity' }}
              className="bg-gradient-to-b from-amber-500 to-amber-700 border-4 border-amber-300 rounded-3xl p-8 w-full max-w-sm shadow-[0_0_50px_rgba(245,158,11,0.5)] flex flex-col items-center text-center relative overflow-hidden"
            >
              <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
                backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px)'
              }} />
              <h2 className="text-4xl font-black text-white uppercase tracking-widest mb-2 drop-shadow-lg z-10">Level Won!</h2>
              <p className="text-amber-100 mb-8 font-bold z-10">Score: {score}</p>
              
              <button 
                onClick={() => { playSound('click'); setGameState('level_transition'); }} 
                className="w-full py-4 bg-white text-amber-700 rounded-xl font-black uppercase tracking-wider shadow-xl hover:bg-amber-50 transition-colors z-10"
              >
                Next Level
              </button>
            </motion.div>
          </motion.div>
        )}

        {gameState === 'level_transition' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.8, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: 30, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
              style={{ willChange: 'transform, opacity' }}
              className="bg-gradient-to-b from-stone-800 to-stone-900 border-2 border-stone-700 rounded-3xl p-8 w-full max-w-sm shadow-2xl flex flex-col items-center text-center relative overflow-hidden"
            >
              <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
                backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px)'
              }} />
              <h2 className="text-4xl font-black text-amber-500 uppercase tracking-widest mb-2 z-10">Level {level + 1}</h2>
              <p className="text-stone-400 mb-2 font-bold z-10">Ready for the next challenge?</p>
              <div className="bg-stone-900/50 p-4 rounded-xl border border-stone-700 mb-8 z-10">
                <p className="text-amber-100/90 text-sm leading-relaxed">{getLevelDescription(level + 1, difficulty)}</p>
              </div>
              
              <button 
                onClick={() => { 
                  playSound('click'); 
                  onNextLevel(level + 1); 
                }} 
                className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors z-10"
              >
                Start
              </button>
            </motion.div>
          </motion.div>
        )}

        {gameState === 'lost' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.8, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: 30, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300, mass: 0.8 }}
              style={{ willChange: 'transform, opacity' }}
              className="bg-stone-800 border-2 border-stone-700 rounded-3xl p-8 w-full max-w-sm shadow-2xl flex flex-col items-center text-center"
            >
              <h2 className="text-4xl font-black text-stone-400 uppercase tracking-widest mb-2">Game Over</h2>
              <p className="text-stone-500 mb-4 font-bold">No more moves!</p>
              
              <div className="bg-stone-900/50 rounded-xl p-4 w-full mb-8 border border-stone-700">
                <p className="text-amber-100 text-lg font-bold">Current Score: {score}</p>
                {isNewHighScore && (
                  <motion.p 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-green-400 font-black uppercase tracking-wider mt-1"
                  >
                    New High Score!
                  </motion.p>
                )}
              </div>
              
              <div className="flex flex-col gap-4 w-full">
                <button 
                  onClick={handleRestart} 
                  className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors flex items-center justify-center gap-2"
                >
                  <RotateCcw size={20} /> Try Again
                </button>
                <button 
                  onClick={() => { playSound('click'); onExit(); }} 
                  className="w-full py-4 bg-stone-700 hover:bg-stone-600 text-white rounded-xl font-bold uppercase tracking-wider shadow-md transition-colors"
                >
                  Home
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
