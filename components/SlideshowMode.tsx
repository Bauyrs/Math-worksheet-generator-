import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { WorksheetData } from '../types';
import MathRenderer from './MathRenderer';
import { X, ChevronLeft, ChevronRight, Sigma, ListOrdered, Minimize2, ArrowRight, Grid, Square, Filter, ChevronDown } from 'lucide-react';

interface SlideshowModeProps {
  data: WorksheetData;
  onClose: () => void;
}

interface SlideItem {
  id: number;
  levelTitle: string;
  question: string;
  answer: string;
  steps: string[];
  originalIndex: number;
}

type ViewMode = 'single' | 'split';
type LevelFilter = 'All' | 'Level 1' | 'Level 2' | 'Level 3';

const SlideshowMode: React.FC<SlideshowModeProps> = ({ data, onClose }) => {
  // View State
  const [viewMode, setViewMode] = useState<ViewMode>('single');
  
  // Independent Filter States
  const [leftFilter, setLeftFilter] = useState<LevelFilter>('All');
  const [rightFilter, setRightFilter] = useState<LevelFilter>('Level 2'); 

  // Independent Navigation States
  const [leftIndex, setLeftIndex] = useState(0);
  const [rightIndex, setRightIndex] = useState(0);

  // Solution Visibility State
  const [showSingleSolution, setShowSingleSolution] = useState(false);
  const [showLeftSolution, setShowLeftSolution] = useState(false);
  const [showRightSolution, setShowRightSolution] = useState(false);

  // --- Data Processing ---

  const allSlides: SlideItem[] = useMemo(() => {
    const items: SlideItem[] = [];
    data.levels.forEach((level) => {
      level.problems.forEach((problem) => {
        items.push({
          id: problem.id,
          levelTitle: level.title,
          question: problem.question,
          answer: problem.answer,
          steps: problem.steps,
          originalIndex: problem.id
        });
      });
    });
    return items;
  }, [data]);

  const getSlides = useCallback((filter: LevelFilter) => {
    if (filter === 'All') return allSlides;
    return allSlides.filter(s => s.levelTitle.includes(filter));
  }, [allSlides]);

  // --- Logic for Split View Distribution ---

  // Calculate the actual arrays of slides available for each side
  const splitLeftSlides = useMemo(() => {
    const slides = getSlides(leftFilter);
    if (viewMode === 'split' && leftFilter === rightFilter) {
      // If same level, take EVENS (0, 2, 4...)
      return slides.filter((_, i) => i % 2 === 0);
    }
    return slides;
  }, [getSlides, leftFilter, rightFilter, viewMode]);

  const splitRightSlides = useMemo(() => {
    const slides = getSlides(rightFilter);
    if (viewMode === 'split' && leftFilter === rightFilter) {
      // If same level, take ODDS (1, 3, 5...)
      return slides.filter((_, i) => i % 2 !== 0);
    }
    return slides;
  }, [getSlides, rightFilter, leftFilter, viewMode]);

  // Single view just uses the left filter logic without splitting odds/evens
  const singleSlides = useMemo(() => getSlides(leftFilter), [getSlides, leftFilter]);

  // Current Slide Resolution
  const currentSlideLeft = viewMode === 'single' ? singleSlides[leftIndex] : splitLeftSlides[leftIndex];
  const currentSlideRight = splitRightSlides[rightIndex];

  // Max Steps (for disabling buttons)
  const maxLeft = viewMode === 'single' ? singleSlides.length : splitLeftSlides.length;
  const maxRight = splitRightSlides.length;

  // --- Reset Logic ---

  useEffect(() => {
    setLeftIndex(0);
    setRightIndex(0);
    setShowSingleSolution(false);
    setShowLeftSolution(false);
    setShowRightSolution(false);
  }, [leftFilter, rightFilter, viewMode]);

  // --- Navigation Handlers ---

  const handleLeftNext = () => {
    if (leftIndex < maxLeft - 1) {
      setLeftIndex(prev => prev + 1);
      if (viewMode === 'single') setShowSingleSolution(false);
      else setShowLeftSolution(false);
    }
  };

  const handleLeftPrev = () => {
    if (leftIndex > 0) {
      setLeftIndex(prev => prev - 1);
      if (viewMode === 'single') setShowSingleSolution(false);
      else setShowLeftSolution(false);
    }
  };

  const handleRightNext = () => {
    if (rightIndex < maxRight - 1) {
      setRightIndex(prev => prev + 1);
      setShowRightSolution(false);
    }
  };

  const handleRightPrev = () => {
    if (rightIndex > 0) {
      setRightIndex(prev => prev - 1);
      setShowRightSolution(false);
    }
  };

  // Keyboard support (Only works for the "Active" / Left side in single, or Left side in split if focused? 
  // For simplicity, Arrow keys control Left side in single mode. In split mode, maybe disable or just control left?)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewMode === 'single') {
        if (e.key === 'ArrowRight') handleLeftNext();
        if (e.key === 'ArrowLeft') handleLeftPrev();
      }
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, leftIndex, maxLeft]); // Dependencies for closure capture

  // --- Render Helpers ---

  const FilterSelect = ({ value, onChange, label }: { value: LevelFilter, onChange: (v: LevelFilter) => void, label?: string }) => (
    <div className="flex items-center bg-slate-800 rounded-lg border border-slate-700 px-3 py-1.5">
      {label && <span className="text-slate-400 text-xs font-bold uppercase mr-2 tracking-wider">{label}:</span>}
      <div className="relative">
        <select 
          value={value} 
          onChange={(e) => onChange(e.target.value as LevelFilter)}
          className="appearance-none bg-transparent text-white font-medium text-sm pr-6 focus:outline-none cursor-pointer"
        >
          <option value="All" className="text-slate-900">All Levels</option>
          <option value="Level 1" className="text-slate-900">Level 1</option>
          <option value="Level 2" className="text-slate-900">Level 2</option>
          <option value="Level 3" className="text-slate-900">Level 3</option>
        </select>
        <ChevronDown className="w-3 h-3 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </div>
  );

  const renderSplitCard = (
    slide: SlideItem | undefined, 
    showSol: boolean, 
    toggleSol: () => void, 
    sideLabel: string,
    currentIndex: number,
    totalCount: number,
    onPrev: () => void,
    onNext: () => void,
    side: 'Left' | 'Right'
  ) => {
    if (!slide) return (
      <div className="flex-1 bg-slate-50 flex items-center justify-center text-slate-300 border-r last:border-r-0 border-slate-200">
        <div className="text-center">
          <Filter className="w-12 h-12 mx-auto mb-2 opacity-20" />
          <div className="text-xl font-serif italic">End of Section</div>
        </div>
      </div>
    );

    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden border-r last:border-r-0 border-slate-200 relative">
        {/* Header / Tag */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
          <span className="bg-slate-900 text-white text-xs font-bold px-2 py-1 rounded uppercase">{side}</span>
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider bg-white/50 backdrop-blur-sm px-2 py-1 rounded-md border border-slate-100">
            {sideLabel} • #{slide.id}
          </span>
        </div>

        {/* Question Area */}
        <div className={`bg-white p-8 flex flex-col items-center justify-center transition-all duration-500 ${showSol ? 'h-1/3 min-h-[200px] shadow-lg z-10' : 'h-full'}`}>
          <MathRenderer 
            content={slide.question} 
            className={`text-slate-800 transition-all duration-300 ${showSol ? 'text-3xl' : 'text-5xl'}`} 
          />
        </div>

        {/* SEPARATE CONTROL BAR FOR SPLIT VIEW */}
        <div className="bg-slate-100 border-y border-slate-200 p-3 flex justify-between items-center shrink-0 gap-4">
          <button
            onClick={onPrev}
            disabled={currentIndex === 0}
            className="flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-slate-600 transition-all text-sm font-bold shadow-sm"
            title={`Previous ${side} Question`}
          >
             <ChevronLeft className="w-4 h-4" />
             <span>Prev</span>
          </button>

          <div className="flex items-center gap-3">
             <span className="text-xs font-bold text-slate-400 font-mono w-12 text-center">
               {currentIndex + 1} / {totalCount}
             </span>
             <button
                onClick={toggleSol}
                className={`
                  flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all
                  ${showSol 
                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300' 
                    : 'bg-teal-600 text-white hover:bg-teal-700 shadow-md shadow-teal-100'
                  }
                `}
              >
                {showSol ? <Minimize2 className="w-3 h-3" /> : <ListOrdered className="w-3 h-3" />}
                <span className="hidden xl:inline">{showSol ? 'Hide' : 'Solution'}</span>
              </button>
          </div>

          <button
            onClick={onNext}
            disabled={currentIndex >= totalCount - 1}
            className="flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800 text-white border border-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 transition-all text-sm font-bold shadow-sm"
            title={`Next ${side} Question`}
          >
             <span>Next</span>
             <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Solution Area */}
        {showSol && (
          <div className="flex-1 overflow-y-auto bg-slate-50 p-8 animate-in slide-in-from-top-4 fade-in duration-300">
             <div className="max-w-xl mx-auto space-y-6">
                {slide.steps.map((step, idx) => (
                  <div key={idx} className="flex gap-3 text-slate-700">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xs font-bold mt-1">
                      {idx + 1}
                    </span>
                    <MathRenderer content={step} className="text-xl" />
                  </div>
                ))}
                <div className="mt-8 p-4 bg-white rounded-lg border border-teal-100 shadow-sm">
                  <div className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-1">Answer</div>
                  <MathRenderer content={slide.answer} className="text-2xl font-bold" />
                </div>
             </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col animate-in fade-in duration-300">
      
      {/* HEADER */}
      <div className="bg-slate-900 text-white p-3 flex items-center justify-between shadow-md shrink-0 z-20">
        
        {/* Left: Branding */}
        <div className="flex items-center gap-4 w-1/5 min-w-[200px]">
          <div className="bg-teal-600 p-1.5 rounded-lg">
            <Sigma className="w-5 h-5 text-white" />
          </div>
          <div className="overflow-hidden hidden sm:block">
            <h2 className="font-bold text-sm truncate leading-none tracking-tight">{data.topic}</h2>
            <p className="text-slate-400 text-[10px] mt-0.5 uppercase tracking-wider font-medium">Slycho Mode</p>
          </div>
        </div>
        
        {/* Center: Filters & View Toggle */}
        <div className="flex items-center justify-center gap-4 flex-1">
          
          {/* Filters: Adapts to View Mode */}
          {viewMode === 'single' ? (
             <FilterSelect value={leftFilter} onChange={setLeftFilter} />
          ) : (
            <div className="flex items-center gap-2">
               <FilterSelect value={leftFilter} onChange={setLeftFilter} label="L" />
               <div className="w-px h-4 bg-slate-700"></div>
               <FilterSelect value={rightFilter} onChange={setRightFilter} label="R" />
            </div>
          )}

          <div className="w-px h-6 bg-slate-700 mx-2"></div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
            <button 
              onClick={() => setViewMode('single')}
              className={`p-1.5 rounded-lg transition-all ${viewMode === 'single' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Single View"
            >
              <Square className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('split')}
              className={`p-1.5 rounded-lg transition-all ${viewMode === 'split' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Split View (2 Questions)"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>

        </div>
        
        {/* Right: Controls */}
        <div className="flex items-center justify-end gap-4 w-1/5 min-w-[140px]">
           <div className="text-xs font-mono text-slate-400 hidden sm:block">
              {viewMode === 'single' && <span>{leftIndex + 1} / {maxLeft}</span>}
           </div>
           <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 relative overflow-hidden bg-slate-100">
        
        {/* SINGLE VIEW */}
        {viewMode === 'single' && (
           <div className="flex h-full w-full">
            {!currentSlideLeft ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                <Filter className="w-16 h-16 mb-4 opacity-20" />
                <p className="text-lg font-medium">No questions found for {leftFilter}</p>
              </div>
            ) : (
              <>
                 <div className={`
                     relative flex flex-col items-center justify-center bg-white shadow-xl z-10 transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] overflow-y-auto
                     ${showSingleSolution ? 'w-1/2' : 'w-full'}
                 `}>
                    {/* Minimal Info Label */}
                    <div className="absolute top-6 left-6 z-20">
                      <span className="text-slate-400 text-sm font-bold uppercase tracking-wider bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-100">
                        {currentSlideLeft.levelTitle} • Problem {currentSlideLeft.id}
                      </span>
                    </div>

                    <button
                       onClick={() => setShowSingleSolution(!showSingleSolution)}
                       className={`
                         absolute top-6 right-6 flex items-center gap-2 px-4 py-2.5 rounded-full font-medium transition-all z-20 border shadow-sm
                         ${showSingleSolution 
                           ? 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200' 
                           : 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100 hover:border-teal-300'
                         }
                       `}
                    >
                       {showSingleSolution ? <Minimize2 className="w-4 h-4" /> : <ListOrdered className="w-4 h-4" />}
                       <span>{showSingleSolution ? 'Hide Steps' : 'Show Solution'}</span>
                    </button>

                    <div className="w-full max-w-4xl px-8 py-20 flex flex-col items-center text-center">
                       <MathRenderer 
                         content={currentSlideLeft.question} 
                         className={`font-medium text-slate-800 transition-all duration-500 ${showSingleSolution ? 'text-4xl' : 'text-6xl'}`} 
                       />
                    </div>
                 </div>

                 {/* Single View Solution Panel */}
                 <div className={`
                   bg-[#f8fafc] border-l border-slate-200 h-full overflow-y-auto
                   transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]
                   ${showSingleSolution ? 'w-1/2 opacity-100' : 'w-0 opacity-0 pointer-events-none'}
                 `}>
                    <div className="min-w-[400px] p-12 max-w-3xl mx-auto">
                       <h3 className="text-2xl font-bold text-slate-800 mb-8 border-b pb-4">Step-by-Step Solution</h3>
                       <div className="space-y-8">
                           {currentSlideLeft.steps.map((step, idx) => (
                             <div key={idx} className="pl-6 border-l-2 border-teal-200">
                               <div className="text-xs font-bold uppercase text-teal-600 mb-1">Step {idx + 1}</div>
                               <MathRenderer content={step} className="text-xl" />
                             </div>
                           ))}
                           <div className="p-6 bg-teal-50 rounded-xl border border-teal-100 mt-8">
                             <div className="text-xs font-bold text-teal-800 uppercase mb-2">Final Answer</div>
                             <MathRenderer content={currentSlideLeft.answer} className="text-3xl font-bold text-slate-900" />
                           </div>
                       </div>
                    </div>
                 </div>
              </>
            )}
           </div>
        )}

        {/* SPLIT VIEW */}
        {viewMode === 'split' && (
          <div className="flex h-full w-full">
            {renderSplitCard(
              currentSlideLeft, 
              showLeftSolution, 
              () => setShowLeftSolution(!showLeftSolution),
              leftFilter === 'All' ? currentSlideLeft?.levelTitle || 'Mix' : leftFilter,
              leftIndex,
              maxLeft,
              handleLeftPrev,
              handleLeftNext,
              'Left'
            )}
            
            {renderSplitCard(
              currentSlideRight, 
              showRightSolution, 
              () => setShowRightSolution(!showRightSolution),
               rightFilter === 'All' ? currentSlideRight?.levelTitle || 'Mix' : rightFilter,
               rightIndex,
               maxRight,
               handleRightPrev,
               handleRightNext,
               'Right'
            )}
          </div>
        )}
      </div>

      {/* SINGLE MODE FOOTER (Only visible in single mode) */}
      {viewMode === 'single' && (
        <div className="bg-white border-t border-slate-200 p-4 flex items-center justify-center gap-6 shrink-0 z-20">
          <button
            onClick={handleLeftPrev}
            disabled={leftIndex === 0}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Previous</span>
          </button>

          <button
            onClick={handleLeftNext}
            disabled={leftIndex >= maxLeft - 1}
            className="group flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
          >
            <span>Next</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      )}

    </div>
  );
};

export default SlideshowMode;