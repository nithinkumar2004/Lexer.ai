import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Editor } from './components/Editor';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Document } from './types';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, loginWithGoogle } from './lib/firebase';
import { Button } from './components/ui/Button';
import { Sparkles, Wand2, RefreshCw, AlignLeft, CheckCircle, StickyNote, ShieldCheck, Search } from 'lucide-react';

export default function App() {
  const [user, loading] = useAuthState(auth);
  const [activeDoc, setActiveDoc] = useState<Document | undefined>();

  const handleSelectDoc = (doc: Document) => {
    setActiveDoc(doc);
  };

  const handleNewDoc = () => {
    setActiveDoc(undefined);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-stone-200 border-t-stone-900 rounded-full animate-spin" />
          <p className="text-stone-400 font-medium animate-pulse">Initializing lexer.ai...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-stone-50">
        <Navbar />
        
        <main className="flex-1 flex overflow-hidden">
          {user ? (
            <>
              <Sidebar 
                onSelectDoc={handleSelectDoc} 
                onNewDoc={handleNewDoc}
                activeDocId={activeDoc?.id}
              />
              <Editor activeDoc={activeDoc} />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <div className="max-w-4xl w-full">
                <div className="flex items-center justify-center gap-3 mb-8">
                  <div className="w-12 h-12 bg-stone-900 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-stone-200">
                    <ShieldCheck size={28} />
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-2xl font-black tracking-tighter text-stone-900 leading-none">lexer.ai</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-stone-400 mt-1">Academic Integrity Suite</span>
                  </div>
                </div>
                <h1 className="text-6xl font-black tracking-tight text-stone-900 mb-8 leading-[1.1]">
                  The Gold Standard for <br />
                  <span className="text-stone-300">Academic Integrity.</span>
                </h1>
                <p className="text-xl text-stone-500 mb-12 leading-relaxed max-w-2xl mx-auto">
                  The all-in-one forensic suite for students and educators. Detect AI content, check for plagiarism, and humanize text with unmatched precision.
                </p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
                  {[
                    { icon: Wand2, label: 'Humanizer', desc: 'Indistinguishable from human writing' },
                    { icon: ShieldCheck, label: 'AI Detector', desc: 'Identify AI-generated content' },
                    { icon: Search, label: 'Plagiarism', desc: 'Check content against the web' },
                    { icon: RefreshCw, label: 'Paraphraser', desc: 'Rewrite with perfect clarity' },
                    { icon: AlignLeft, label: 'Summarizer', desc: 'Condense long text instantly' },
                    { icon: CheckCircle, label: 'Grammar', desc: 'Flawless spelling & syntax' },
                    { icon: StickyNote, label: 'Notes', desc: 'Turn text into structured notes' },
                    { icon: Sparkles, label: 'Smart PDF', desc: 'Extract & process PDF files' },
                  ].map((feature, i) => (
                    <div key={i} className="p-6 bg-white border border-stone-200 rounded-2xl text-left hover:shadow-md transition-shadow">
                      <feature.icon className="text-stone-900 mb-3" size={24} />
                      <h3 className="font-bold text-stone-900 mb-1">{feature.label}</h3>
                      <p className="text-sm text-stone-500">{feature.desc}</p>
                    </div>
                  ))}
                </div>

                <Button size="lg" onClick={() => loginWithGoogle()} className="px-12 py-4 text-lg shadow-xl shadow-stone-200">
                  Get Started for Free
                </Button>
                
                <p className="mt-6 text-stone-400 text-sm">
                  Join thousands of writers using lexer.ai to perfect their content.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </ErrorBoundary>
  );
}
