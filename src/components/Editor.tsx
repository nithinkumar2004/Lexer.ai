import React, { useState, useRef, useEffect } from 'react';
import { Upload, Copy, Download, Trash2, FileUp, Loader2, Sparkles, Wand2, ShieldCheck, Search } from 'lucide-react';
import { Button } from './ui/Button';
import { ToolType, Document } from '../types';
import { ToolSelector } from './ToolSelector';
import { extractTextFromPDF } from '../utils/pdf';
import { processText, humanizePipeline } from '../services/gemini';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { addDoc, collection, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import ReactMarkdown from 'react-markdown';
import { useAuthState } from 'react-firebase-hooks/auth';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface EditorProps {
  activeDoc?: Document;
  onSave?: (doc: Document) => void;
}

export const Editor = ({ activeDoc }: EditorProps) => {
  const [user] = useAuthState(auth);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [tool, setTool] = useState<ToolType>('humanize');
  const [tone, setTone] = useState('natural');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentScore, setCurrentScore] = useState<number | undefined>();
  const [currentPerplexity, setCurrentPerplexity] = useState<number | undefined>();
  const [currentBurstiness, setCurrentBurstiness] = useState<number | undefined>();
  const [currentSourcesCount, setCurrentSourcesCount] = useState<number | undefined>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeDoc) {
      setInput(activeDoc.content);
      setTool(activeDoc.type);
      setOutput(''); // Clear output when switching docs
      setCurrentScore(undefined);
      setCurrentPerplexity(activeDoc.perplexity);
      setCurrentBurstiness(activeDoc.burstiness);
      setCurrentSourcesCount(activeDoc.sourcesCount);
    } else {
      setInput('');
      setOutput('');
      setCurrentScore(undefined);
      setCurrentPerplexity(undefined);
      setCurrentBurstiness(undefined);
      setCurrentSourcesCount(undefined);
    }
  }, [activeDoc]);

  const handleProcess = async () => {
    if (!input.trim()) return;
    setIsLoading(true);
    setCurrentScore(undefined);
    setCurrentPerplexity(undefined);
    setCurrentBurstiness(undefined);
    setCurrentSourcesCount(undefined);
    try {
      let result: { text: string; score?: number; perplexity?: number; burstiness?: number; sourcesCount?: number } = { text: '' };
      if (tool === 'humanize') {
        result = await humanizePipeline(input, tone);
      } else {
        result = await processText(input, tool, tone);
      }
      setOutput(result.text);
      if (result.score !== undefined) {
        setCurrentScore(result.score);
      }
      if (result.perplexity !== undefined) {
        setCurrentPerplexity(result.perplexity);
      }
      if (result.burstiness !== undefined) {
        setCurrentBurstiness(result.burstiness);
      }
      if (result.sourcesCount !== undefined) {
        setCurrentSourcesCount(result.sourcesCount);
      }

      // Save to history if user is logged in
      if (user) {
        const docData: any = {
          userId: user.uid,
          title: input.slice(0, 50) + (input.length > 50 ? '...' : ''),
          content: input,
          type: tool,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        if (tool === 'plagiarism' && result.score !== undefined) {
          docData.similarityScore = result.score;
          docData.sourcesCount = result.sourcesCount;
        }
        if (tool === 'detect' && result.score !== undefined) {
          docData.aiScore = result.score;
          docData.perplexity = result.perplexity;
          docData.burstiness = result.burstiness;
        }

        await addDoc(collection(db, 'documents'), docData);
      }
    } catch (error) {
      console.error(error);
      alert('Failed to process text. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    try {
      const text = await extractTextFromPDF(file, (progress) => {
        setUploadProgress(progress);
      });
      setInput(text);
    } catch (error) {
      console.error(error);
      alert('Failed to extract text from PDF.');
    } finally {
      setIsUploading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const downloadText = (text: string, filename: string) => {
    const element = document.createElement('a');
    const file = new Blob([text], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${filename}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const getScoreColor = (score: number) => {
    if (score < 15) return 'text-emerald-500';
    if (score < 40) return 'text-yellow-500';
    if (score < 70) return 'text-orange-500';
    return 'text-red-500';
  };

  const getScoreBg = (score: number) => {
    if (score < 15) return 'bg-emerald-50';
    if (score < 40) return 'bg-yellow-50';
    if (score < 70) return 'bg-orange-50';
    return 'bg-red-50';
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-stone-50">
      {/* Tool Header */}
      <ToolSelector 
        activeTool={tool} 
        onSelect={setTool} 
        isLoading={isLoading} 
        tone={tone}
        onToneChange={setTone}
      />
      
      <div className="bg-white border-b border-stone-200 p-4 flex items-center justify-end">
        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf"
            className="hidden"
          />
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} isLoading={isUploading} className="gap-2">
            <FileUp size={16} />
            <span className="hidden sm:inline">Upload PDF</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleProcess} isLoading={isLoading} className="gap-2 bg-stone-900">
            <Sparkles size={16} />
            <span>Run Analysis</span>
          </Button>
        </div>
      </div>

      {/* Editor Panels */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden p-4 gap-4">
        {/* Input Panel */}
        <div className="flex-1 flex flex-col bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden relative">
          <AnimatePresence>
            {isUploading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-10 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6"
              >
                <div className="relative">
                  <div className="p-6 bg-stone-100 rounded-full">
                    <Loader2 size={40} className="text-stone-900 animate-spin" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-stone-900 text-white text-[10px] font-black px-2 py-1 rounded-md shadow-lg">
                    {uploadProgress}%
                  </div>
                </div>
                
                <div className="w-64 space-y-3">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-stone-400">
                    <span>Extracting Text</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-stone-900"
                      initial={{ width: 0 }}
                      animate={{ width: `${uploadProgress}%` }}
                      transition={{ type: "spring", bounce: 0, duration: 0.5 }}
                    />
                  </div>
                  <p className="text-[10px] text-center text-stone-400 font-medium">
                    Reading PDF content and analyzing structure...
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="px-4 py-2 border-b border-stone-100 bg-stone-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Original Submission</span>
            <span className="text-xs text-stone-400">{input.length} characters</span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste your text here or upload a PDF..."
            className="flex-1 p-6 resize-none outline-none text-stone-800 leading-relaxed placeholder:text-stone-300 font-serif text-lg"
          />
          <div className="p-2 border-t border-stone-100 flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => setInput('')} className="text-stone-400 hover:text-red-500">
              <Trash2 size={16} />
            </Button>
          </div>
        </div>

        {/* Output Panel */}
        <div className="flex-1 flex flex-col bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden relative">
          <div className="px-4 py-2 border-b border-stone-100 bg-stone-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Integrity Report</span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(output)} disabled={!output} className="h-7 w-7 p-0">
                <Copy size={14} />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => downloadText(output, `lexer-ai-${tool}`)} disabled={!output} className="h-7 w-7 p-0">
                <Download size={14} />
              </Button>
            </div>
          </div>
          
          <div className="flex-1 p-8 overflow-y-auto prose prose-stone max-w-none">
            {isLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-stone-400 gap-6">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="p-4 bg-stone-100 rounded-full"
                >
                  <ShieldCheck size={48} className="text-stone-900" />
                </motion.div>
                <div className="text-center">
                  <p className="text-lg font-bold text-stone-900">Generating Forensic Report</p>
                  <p className="text-sm text-stone-400">Analyzing perplexity, burstiness, and web matches...</p>
                </div>
              </div>
            ) : output ? (
              <div className="space-y-10">
                {(currentScore !== undefined || (activeDoc && (activeDoc.similarityScore !== undefined || activeDoc.aiScore !== undefined))) && (
                  <div className="grid grid-cols-2 gap-6">
                    {(currentScore !== undefined && tool === 'plagiarism') || (activeDoc && activeDoc.similarityScore !== undefined) ? (
                      <div className="flex flex-col gap-4">
                        <div className={cn("p-6 rounded-2xl border-2 flex flex-col items-center justify-center text-center transition-all", getScoreBg(currentScore ?? activeDoc?.similarityScore ?? 0), getScoreColor(currentScore ?? activeDoc?.similarityScore ?? 0).replace('text-', 'border-'))}>
                          <span className="text-4xl font-black tracking-tighter">{currentScore ?? activeDoc?.similarityScore}%</span>
                          <span className="text-[10px] uppercase font-black tracking-[0.2em] mt-2 opacity-60">Similarity Index</span>
                        </div>
                        
                        {(currentSourcesCount !== undefined || (activeDoc && activeDoc.sourcesCount !== undefined)) && (
                          <div className="grid grid-cols-1 gap-2">
                            <div className="bg-stone-50 p-3 rounded-xl border border-stone-100 flex flex-col items-center">
                              <span className="text-lg font-bold text-stone-900">{currentSourcesCount ?? activeDoc?.sourcesCount}</span>
                              <span className="text-[8px] uppercase font-bold tracking-wider text-stone-400">Sources Found</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null}
                    {(currentScore !== undefined && tool === 'detect') || (activeDoc && activeDoc.aiScore !== undefined) ? (
                      <div className="flex flex-col gap-4">
                        <div className={cn("p-6 rounded-2xl border-2 flex flex-col items-center justify-center text-center transition-all", getScoreBg(currentScore ?? activeDoc?.aiScore ?? 0), getScoreColor(currentScore ?? activeDoc?.aiScore ?? 0).replace('text-', 'border-'))}>
                          <span className="text-4xl font-black tracking-tighter">{currentScore ?? activeDoc?.aiScore}%</span>
                          <span className="text-[10px] uppercase font-black tracking-[0.2em] mt-2 opacity-60">AI Writing Score</span>
                        </div>
                        
                        {(currentPerplexity !== undefined || currentBurstiness !== undefined) && (
                          <div className="grid grid-cols-2 gap-2">
                            {currentPerplexity !== undefined && (
                              <div className="bg-stone-50 p-3 rounded-xl border border-stone-100 flex flex-col items-center">
                                <span className="text-lg font-bold text-stone-900">{currentPerplexity}%</span>
                                <span className="text-[8px] uppercase font-bold tracking-wider text-stone-400">Perplexity</span>
                              </div>
                            )}
                            {currentBurstiness !== undefined && (
                              <div className="bg-stone-50 p-3 rounded-xl border border-stone-100 flex flex-col items-center">
                                <span className="text-lg font-bold text-stone-900">{currentBurstiness}%</span>
                                <span className="text-[8px] uppercase font-bold tracking-wider text-stone-400">Burstiness</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
                <div className="font-serif leading-relaxed text-stone-800">
                  <ReactMarkdown>{output}</ReactMarkdown>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-stone-300 text-center px-12">
                <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mb-6">
                  <ShieldCheck size={40} className="opacity-20" />
                </div>
                <h3 className="text-lg font-bold text-stone-900 mb-2">No Analysis Performed</h3>
                <p className="text-sm max-w-xs">Run a forensic analysis to generate a detailed integrity report for your submission.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
