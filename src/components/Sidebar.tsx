import React, { useEffect, useState } from 'react';
import { History, FileText, Trash2, Plus, Search, AlertCircle } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { Document } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../lib/utils';
import { useAuthState } from 'react-firebase-hooks/auth';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
  onSelectDoc: (doc: Document) => void;
  onNewDoc: () => void;
  activeDocId?: string;
}

export const Sidebar = ({ onSelectDoc, onNewDoc, activeDocId }: SidebarProps) => {
  const [user] = useAuthState(auth);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    if (!user) {
      setDocuments([]);
      return;
    }

    const q = query(
      collection(db, 'documents'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Document));
      setDocuments(docs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'documents');
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this document?')) {
      try {
        await deleteDoc(doc(db, 'documents', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `documents/${id}`);
      }
    }
  };

  const handleClearAll = async () => {
    if (!user || documents.length === 0) return;
    
    setIsClearing(true);
    try {
      const batch = writeBatch(db);
      documents.forEach((d) => {
        if (d.id) {
          batch.delete(doc(db, 'documents', d.id));
        }
      });
      await batch.commit();
      setShowClearConfirm(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'documents/all');
    } finally {
      setIsClearing(false);
    }
  };

  const filteredDocs = documents.filter(doc => 
    doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <aside className="w-80 border-r border-stone-200 bg-stone-50/50 h-[calc(100vh-64px)] flex flex-col">
      <div className="p-4 border-b border-stone-200 bg-white">
        <button
          onClick={onNewDoc}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-stone-900 text-white rounded-xl hover:bg-stone-800 transition-all font-medium shadow-sm active:scale-95"
        >
          <Plus size={18} />
          <span>New Writing</span>
        </button>
        
        <div className="mt-4 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search history..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-stone-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-stone-200 transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold text-stone-400 uppercase tracking-wider">
          <History size={14} />
          <span>Recent History</span>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-3 text-stone-300">
              <FileText size={24} />
            </div>
            <p className="text-stone-400 text-sm">No documents found</p>
          </div>
        ) : (
          filteredDocs.map((doc) => (
            <div
              key={doc.id}
              onClick={() => onSelectDoc(doc)}
              className={cn(
                "group relative p-3 rounded-xl cursor-pointer transition-all border border-transparent",
                activeDocId === doc.id 
                  ? "bg-white border-stone-200 shadow-sm ring-1 ring-stone-900/5" 
                  : "hover:bg-white hover:border-stone-100"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-stone-900 truncate">
                    {doc.title || 'Untitled Writing'}
                  </h4>
                  <p className="text-xs text-stone-500 mt-1 line-clamp-1">
                    {doc.content}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="px-1.5 py-0.5 bg-stone-100 text-stone-500 rounded text-[10px] font-bold uppercase tracking-tight">
                      {doc.type}
                    </span>
                    {doc.similarityScore !== undefined && (
                      <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold", doc.similarityScore > 25 ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600")}>
                        {doc.similarityScore}% Sim
                      </span>
                    )}
                    {doc.aiScore !== undefined && (
                      <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold", doc.aiScore > 50 ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600")}>
                        {doc.aiScore}% AI
                      </span>
                    )}
                    <span className="text-[10px] text-stone-400">
                      {formatDistanceToNow(new Date(doc.createdAt))} ago
                    </span>
                  </div>
                </div>
                <button
                  onClick={(e) => handleDelete(e, doc.id!)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {documents.length > 0 && (
        <div className="p-4 border-t border-stone-200 bg-white">
          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full flex items-center justify-center gap-2 py-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all text-sm font-medium group"
          >
            <Trash2 size={14} className="group-hover:scale-110 transition-transform" />
            <span>Clear All History</span>
          </button>
        </div>
      )}

      <AnimatePresence>
        {showClearConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 overflow-hidden relative"
            >
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                <AlertCircle size={24} />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2">Clear All History?</h3>
              <p className="text-stone-500 text-sm mb-6 leading-relaxed">
                This will permanently delete all <span className="font-bold text-stone-900">{documents.length}</span> documents in your writing history. This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowClearConfirm(false)}
                  disabled={isClearing}
                  className="flex-1 py-2.5 bg-stone-100 text-stone-600 rounded-xl font-medium hover:bg-stone-200 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleClearAll}
                  disabled={isClearing}
                  className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-all shadow-lg shadow-red-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isClearing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Clearing...</span>
                    </>
                  ) : (
                    <span>Clear All</span>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
};
