import React, { useState, useRef, useEffect } from 'react';
import { WorksheetData } from '../types';
import MathRenderer from './MathRenderer';
import SlideshowMode from './SlideshowMode';
import { Download, RefreshCw, FileText, CheckSquare, Book, ChevronLeft, Loader2, Presentation, Settings2, X } from 'lucide-react';

interface WorksheetDisplayProps {
  data: WorksheetData;
  currentInstructions: string;
  onReset: () => void;
  onRegenerate: (newInstructions?: string) => void;
}

type Tab = 'worksheet' | 'answers' | 'steps';

const WorksheetDisplay: React.FC<WorksheetDisplayProps> = ({ data, currentInstructions, onReset, onRegenerate }) => {
  const [activeTab, setActiveTab] = useState<Tab>('worksheet');
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [isRefineOpen, setIsRefineOpen] = useState(false);
  const [refineText, setRefineText] = useState(currentInstructions);
  const contentRef = useRef<HTMLDivElement>(null);

  // Sync refine text if prop changes
  useEffect(() => {
    setRefineText(currentInstructions);
  }, [currentInstructions]);

  const handleDownloadPDF = async () => {
    if (!contentRef.current) return;
    
    setIsPdfGenerating(true);

    // Small timeout to allow React to render the full view (all tabs visible)
    setTimeout(async () => {
      const element = contentRef.current;
      const opt = {
        margin:       [0.2, 0.3], // Tighter margins
        filename:     `${data.title.replace(/\s+/g, '_').toLowerCase()}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, logging: false },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' },
        pagebreak:    { mode: ['css', 'legacy'] }
      };

      try {
        // @ts-ignore - html2pdf is loaded via CDN
        if (window.html2pdf) {
          // @ts-ignore
          await window.html2pdf().set(opt).from(element).save();
        } else {
          alert("PDF Generator library not loaded. Please refresh.");
        }
      } catch (err) {
        console.error("PDF Generation failed", err);
      } finally {
        setIsPdfGenerating(false);
      }
    }, 200);
  };

  const handleRefineSubmit = () => {
    setIsRefineOpen(false);
    onRegenerate(refineText);
  };

  // Reusable Header for PDF Pages
  const PdfHeader = () => (
    <div className="mb-6 border-b-2 border-slate-900 pb-2">
      <div className="flex items-end justify-between">
        <div className="flex items-center gap-4">
          {/* Logo Placeholder - Assumes logo.png is in public folder */}
          <img 
            src="logo.png" 
            alt="Logo" 
            className="h-16 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              // Fallback text if image missing
              e.currentTarget.parentElement?.classList.add('fallback-logo');
            }}
          />
          <div className="hidden fallback-logo:block text-2xl font-bold text-slate-900 tracking-tight">
             BILIM-INNOVATION
          </div>
          <div>
             <h1 className="text-xl font-bold text-slate-900 uppercase tracking-wide leading-none">{data.topic}</h1>
          </div>
        </div>

        <div className="flex flex-col gap-2 min-w-[220px]">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-bold text-slate-700">Name:</span>
            <div className="border-b border-slate-800 flex-1 ml-2 h-4"></div>
          </div>
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-bold text-slate-700">Date:</span>
            <div className="border-b border-slate-800 flex-1 ml-2 h-4"></div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-8 pb-20 relative">
      
      {/* Refine Modal */}
      {isRefineOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="bg-teal-100 p-1.5 rounded-md">
                  <Settings2 className="w-4 h-4 text-teal-700" />
                </div>
                <h3 className="font-semibold text-slate-800">Refine Request</h3>
              </div>
              <button onClick={() => setIsRefineOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Current Topic</label>
                <div className="text-slate-800 font-medium p-3 bg-slate-50 rounded-lg border border-slate-100">
                  {data.topic}
                </div>
              </div>
              <div>
                <label htmlFor="refineInstructions" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Additional Instructions</label>
                <textarea
                  id="refineInstructions"
                  value={refineText}
                  onChange={(e) => setRefineText(e.target.value)}
                  placeholder="Add specific constraints, e.g. 'Use only whole numbers', 'Include more word problems'..."
                  className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none min-h-[120px] text-slate-700 resize-y"
                  autoFocus
                />
              </div>
              <div className="flex gap-3 pt-2">
                 <button 
                   onClick={() => setIsRefineOpen(false)}
                   className="flex-1 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={handleRefineSubmit}
                   className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition-colors shadow-sm shadow-teal-100"
                 >
                   Update & Regenerate
                 </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isSlideshowOpen && (
        <SlideshowMode 
          data={data} 
          onClose={() => setIsSlideshowOpen(false)} 
        />
      )}

      {/* Top Navigation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <button 
          onClick={onReset}
          disabled={isPdfGenerating}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="font-medium">Back to Topic Selection</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsSlideshowOpen(true)}
            disabled={isPdfGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white border border-teal-600 rounded-lg hover:bg-teal-700 hover:border-teal-700 transition-all text-sm font-medium shadow-sm shadow-teal-100 disabled:opacity-50"
          >
            <Presentation className="w-4 h-4" />
            <span>Start Slideshow</span>
          </button>

          <div className="w-px h-6 bg-slate-300 mx-1 hidden sm:block"></div>
          
          <button
            onClick={() => setIsRefineOpen(true)}
            disabled={isPdfGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-all text-sm font-medium shadow-sm disabled:opacity-50"
            title="Edit Instructions"
          >
            <Settings2 className="w-4 h-4" />
            <span className="hidden sm:inline">Refine</span>
          </button>

          <button
            onClick={() => onRegenerate()}
            disabled={isPdfGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-all text-sm font-medium shadow-sm disabled:opacity-50"
            title="Regenerate with same settings"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline">Regenerate</span>
          </button>
          
          <button
            onClick={handleDownloadPDF}
            disabled={isPdfGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all text-sm font-medium shadow-sm disabled:bg-slate-600"
          >
            {isPdfGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{isPdfGenerating ? 'Generating PDF...' : 'Save as PDF'}</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation (Hidden while generating PDF to avoid clutter) */}
      {!isPdfGenerating && (
        <div className="flex items-center p-1 bg-white rounded-xl border border-slate-200 shadow-sm mb-8 w-full md:w-auto md:inline-flex">
          <button
            onClick={() => setActiveTab('worksheet')}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'worksheet' 
                ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Worksheet</span>
          </button>
          <button
            onClick={() => setActiveTab('answers')}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'answers' 
                ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Answer Key</span>
          </button>
          <button
            onClick={() => setActiveTab('steps')}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'steps' 
                ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Book className="w-4 h-4" />
            <span>Step-by-Step</span>
          </button>
        </div>
      )}

      {/* Main Document Container - This is what gets turned into a PDF */}
      <div ref={contentRef} className="bg-white rounded-xl shadow-sm border border-slate-200 min-h-[800px] p-8 sm:p-12">
        
        {/* Header - Only visible in Web View. PDF uses per-page headers. */}
        {!isPdfGenerating && (
          <div className="border-b border-slate-100 text-center pb-8 mb-8">
            <h1 className="text-3xl sm:text-4xl font-serif text-slate-900 mb-3">{data.title}</h1>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-sm font-medium text-slate-600">
              <span>{data.topic}</span>
              <span>•</span>
              <span>{data.difficulty}</span>
            </div>
          </div>
        )}

        {/* WORKSHEET VIEW */}
        {(activeTab === 'worksheet' || isPdfGenerating) && (
          <div className="mb-12">
            {data.levels.map((level, index) => (
              <div key={index}>
                {/* The Page Content for this Level */}
                <div className="min-h-[900px] flex flex-col">
                  
                  {/* PDF Header (Repeats for each level/page) */}
                  {isPdfGenerating && <PdfHeader />}

                  {/* Level Badge - Simplified & Beautiful */}
                  <div className="flex items-center justify-center mb-8">
                      <div 
                        className="relative bg-slate-900 text-white px-10 py-2.5 rounded-full shadow-lg overflow-hidden"
                      >
                        {/* Pattern Overlay */}
                        <div 
                          className="absolute inset-0 opacity-30 mix-blend-overlay"
                          style={{ 
                            backgroundImage: 'url(pattern.png)', 
                            backgroundSize: '100px 100px',
                            backgroundRepeat: 'repeat'
                          }}
                        ></div>
                        <span className="relative z-10 font-serif text-xl font-bold italic tracking-wider">
                          Level {index + 1}
                        </span>
                      </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-8 flex-1">
                    {level.problems.map((problem) => (
                      <div key={problem.id} className="break-inside-avoid w-full min-w-0">
                        {/* Wrapper with h-auto to allow expansion */}
                        <div className="flex gap-4 flex-col h-auto">
                          <div className="flex gap-4 w-full">
                             <span className="font-bold text-slate-400 pt-3 text-lg w-8 shrink-0">{problem.id}.</span>
                             {/* Card: Strict CSS constraints for text wrapping with overflow-hidden */}
                             <div 
                              className="flex-1 min-w-0 w-full bg-slate-50 rounded-xl p-6 sm:p-8 border border-slate-100 h-auto min-h-[150px] flex flex-col overflow-hidden"
                             >
                               <div className="w-full max-w-full flex-1">
                                 <MathRenderer content={problem.question} />
                               </div>
                             </div>
                          </div>
                          {/* Workspace lines for PDF */}
                          {isPdfGenerating && (
                            <div className="flex-1 mt-2 min-h-[100px] border-b border-slate-200 border-dashed relative w-full">
                              <span className="absolute bottom-1 right-1 text-[9px] text-slate-300 uppercase tracking-widest">Workspace</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Force Page Break After Each Level for PDF */}
                {isPdfGenerating && index < data.levels.length - 1 && (
                  <div className="html2pdf__page-break"></div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Page Break before Answer Key */}
        {isPdfGenerating && <div className="html2pdf__page-break"></div>}

        {/* ANSWER KEY VIEW */}
        {(activeTab === 'answers' || isPdfGenerating) && (
          <div className="mb-12">
             {isPdfGenerating && <PdfHeader />}
             
             <div className={`flex items-center gap-2 text-teal-700 bg-teal-50 p-4 rounded-lg mb-6 ${isPdfGenerating ? 'hidden' : ''}`}>
                <CheckSquare className="w-5 h-5" />
                <span className="font-medium">Teachers Only: Answer Key</span>
             </div>
             
             {isPdfGenerating && (
                <div className="text-center mb-8">
                  <h2 className="text-xl font-bold uppercase tracking-widest border-b-2 border-double border-slate-200 inline-block pb-1">Answer Key</h2>
                </div>
             )}

             <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {data.levels.flatMap(l => l.problems).map((problem) => (
                  <div key={problem.id} className="p-4 border border-slate-200 rounded-lg break-inside-avoid w-full h-auto flex flex-col overflow-hidden">
                    <div className="text-xs font-bold text-slate-400 uppercase mb-2">Problem {problem.id}</div>
                    <div className="w-full max-w-full flex-1 min-w-0">
                       <MathRenderer content={problem.answer} className="text-lg w-full" />
                    </div>
                  </div>
                ))}
             </div>
          </div>
        )}

        {/* Page Break before Steps */}
        {isPdfGenerating && <div className="html2pdf__page-break"></div>}

        {/* STEP BY STEP VIEW */}
        {(activeTab === 'steps' || isPdfGenerating) && (
          <div>
             {isPdfGenerating && <PdfHeader />}
             
              {isPdfGenerating && (
                <div className="text-center mb-8">
                  <h2 className="text-xl font-bold uppercase tracking-widest border-b-2 border-double border-slate-200 inline-block pb-1">Detailed Solutions</h2>
                </div>
             )}
             
             <div className="space-y-12">
                {data.levels.map((level, idx) => (
                  <div key={idx}>
                    <h3 className="text-lg font-bold text-slate-900 bg-slate-100 p-3 rounded-lg mb-6">
                       Level {idx + 1}
                    </h3>
                    <div className="space-y-8">
                      {level.problems.map((problem) => (
                        <div key={problem.id} className="break-inside-avoid border-l-4 border-slate-100 pl-6 py-2 w-full overflow-hidden">
                          <div className="flex items-center gap-3 mb-4">
                            <span className="bg-slate-900 text-white text-xs font-bold px-2 py-1 rounded">#{problem.id}</span>
                            <div className="text-slate-500 text-sm shrink-0">Original Equation:</div>
                            <MathRenderer content={problem.question} className="text-sm flex-1 min-w-0" />
                          </div>
                          
                          <div className="space-y-4">
                            {problem.steps.map((step, sIdx) => (
                              <div key={sIdx} className="flex gap-4 text-slate-700 w-full">
                                <div className="w-6 h-6 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 border border-teal-100">
                                  {sIdx + 1}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <MathRenderer content={step} className="w-full" />
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <div className="mt-6 flex items-center gap-3 bg-green-50 p-3 rounded-lg border border-green-100 w-fit max-w-full overflow-hidden">
                            <span className="text-green-700 font-bold text-sm uppercase tracking-wider shrink-0">Answer:</span>
                            <div className="flex-1 min-w-0">
                               <MathRenderer content={problem.answer} className="text-lg font-bold text-slate-900" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
             </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default WorksheetDisplay;