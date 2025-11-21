import React, { useState } from 'react';
import { WorksheetData } from './types';
import { generateWorksheet } from './services/geminiService';
import WorksheetDisplay from './components/WorksheetDisplay';
import { BookOpen, Sparkles, AlertCircle, Loader2, Sigma, Pencil, Library, FileEdit } from 'lucide-react';

const App: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [worksheetData, setWorksheetData] = useState<WorksheetData | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const data = await generateWorksheet(topic, instructions);
      setWorksheetData(data);
    } catch (err) {
      setError('We encountered an issue creating your materials. Please try a different topic description.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async (newInstructions?: string) => {
    if (!topic.trim()) return;
    
    // If new instructions are provided (even empty string), update state and use them.
    // Otherwise use the existing instructions state.
    const instructionsToUse = typeof newInstructions === 'string' ? newInstructions : instructions;
    
    if (typeof newInstructions === 'string') {
      setInstructions(newInstructions);
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await generateWorksheet(topic, instructionsToUse);
      setWorksheetData(data);
    } catch (err) {
      setError('Unable to refresh questions at this time.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setWorksheetData(null);
    setTopic('');
    setInstructions('');
    setError(null);
  };

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f0f4f8] flex flex-col justify-center items-center p-4">
        <div className="bg-white p-10 rounded-2xl shadow-xl shadow-slate-200 flex flex-col items-center max-w-sm w-full text-center border border-slate-100">
          <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mb-6">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          </div>
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Preparing Lesson Materials</h2>
          <p className="text-slate-500">Creating a custom worksheet for "{topic}"...</p>
        </div>
      </div>
    );
  }

  // Worksheet View
  if (worksheetData) {
    return (
      <div className="min-h-screen bg-[#eaeff5] print:bg-white">
        <WorksheetDisplay 
          data={worksheetData} 
          currentInstructions={instructions}
          onReset={handleReset} 
          onRegenerate={handleRegenerate}
        />
      </div>
    );
  }

  // Landing / Input View
  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 print:hidden">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div className="bg-teal-600 p-2 rounded-lg">
            <Sigma className="w-6 h-6 text-white" />
          </div>
          <span className="font-semibold text-xl tracking-tight text-slate-800">BIL Math Press</span>
        </div>
      </nav>

      <main className="flex-1 flex flex-col justify-center items-center p-4 sm:p-8">
        <div className="w-full max-w-2xl space-y-8">
          
          {/* Hero Section */}
          <div className="text-center space-y-4 mb-8">
            <h1 className="text-4xl sm:text-5xl font-semibold text-slate-900 tracking-tight font-[Newsreader]">
              What are you teaching today?
            </h1>
            <p className="text-lg text-slate-600 max-w-lg mx-auto">
              Instantly create professional, leveled math worksheets with answer keys and step-by-step guides.
            </p>
          </div>

          {/* Input Card */}
          <div className="bg-white rounded-2xl shadow-xl shadow-slate-200 border border-slate-100 overflow-hidden">
            <div className="p-1 bg-gradient-to-r from-teal-500 via-cyan-500 to-blue-500"></div>
            <div className="p-8 sm:p-10">
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* Topic Input */}
                <div className="space-y-2">
                  <label htmlFor="topic" className="block text-sm font-medium text-slate-600 ml-1">
                    Enter Math Topic
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      id="topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="e.g. Linear Equations, Pythagorean Theorem, Limits..."
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl text-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                      autoFocus
                    />
                    <Pencil className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Instructions Input */}
                <div className="space-y-2">
                  <label htmlFor="instructions" className="flex items-center gap-2 text-sm font-medium text-slate-600 ml-1">
                    Additional Instructions <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <textarea
                      id="instructions"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="e.g. Use only positive integers, focus on sine and cosine only, avoid word problems..."
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all resize-y min-h-[100px]"
                    />
                    <FileEdit className="w-5 h-5 text-slate-400 absolute left-4 top-4" />
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-700 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <p>{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !topic}
                  className={`
                    w-full flex items-center justify-center gap-3 py-4 rounded-xl text-lg font-medium text-white shadow-md transition-all
                    ${loading || !topic
                      ? 'bg-slate-300 cursor-not-allowed shadow-none'
                      : 'bg-teal-600 hover:bg-teal-700 hover:-translate-y-0.5 active:translate-y-0'
                    }
                  `}
                >
                  {loading ? (
                    <span>Processing...</span>
                  ) : (
                    <>
                      <Library className="w-5 h-5" />
                      <span>Create Worksheet</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
          
          {/* Features / Trust */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center text-sm text-slate-500 pt-8">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
                <span className="font-bold text-teal-600">1</span>
              </div>
              <span>Differentiated Levels</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
                <span className="font-bold text-teal-600">2</span>
              </div>
              <span>Instant Answer Key</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
                <span className="font-bold text-teal-600">3</span>
              </div>
              <span>Print-Ready Format</span>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;