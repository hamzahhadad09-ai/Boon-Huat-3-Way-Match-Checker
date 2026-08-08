import React, { useState, useRef, useEffect } from 'react';
import { Bot, Sparkles, X, Send, Loader2, RotateCcw, Edit3, Check, CheckCircle2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { GoodsReceivedNote, HistoryItem, MatchResult } from '../types';

interface PendingEditProposal {
  invoiceId: string;
  invoiceNumber: string;
  supplierName: string;
  fieldKey: string;
  fieldLabel: string;
  currentValue: any;
  newValue: any;
  valueType?: 'number' | 'string';
  status?: 'pending' | 'confirmed' | 'canceled';
  matchResultStatus?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  pendingEdit?: PendingEditProposal | null;
}

interface ChatbotProps {
  grns: GoodsReceivedNote[];
  history?: HistoryItem[];
  onApplyChatbotEdit?: (
    invoiceId: string,
    fieldKey: string,
    newValue: any,
    fieldLabel: string
  ) => MatchResult | null;
}

const SUGGESTED_QUESTIONS = [
  'Summarize 3-Way Match Results',
  'Fix quantity on invoice WSIS-2026-207 to 120',
  'Show Price & Quantity Discrepancies',
  'List Damaged / Shorted Goods (GRNs)',
  'Why was an invoice marked "No PO"?',
  'Check for Duplicate Invoices'
];

export function Chatbot({ grns, history = [], onApplyChatbotEdit }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleReset = () => {
    setMessages([]);
    setInput('');
  };

  const detectEditProposal = (userMsg: string, historyItems: HistoryItem[]): PendingEditProposal | null => {
    if (!historyItems || historyItems.length === 0) return null;

    const lowerMsg = userMsg.toLowerCase();
    const editKeywords = ['fix', 'change', 'correct', 'update', 'set', 'should be', 'edit', 'modify'];
    const hasEditKeyword = editKeywords.some(k => lowerMsg.includes(k));
    if (!hasEditKeyword) return null;

    let matchedItem: HistoryItem | null = null;
    for (const item of historyItems) {
      const invNum = item.invoiceNumber.replace(/^#/, '').toLowerCase();
      if (lowerMsg.includes(invNum) || lowerMsg.includes(item.invoiceNumber.toLowerCase())) {
        matchedItem = item;
        break;
      }
    }

    if (!matchedItem) return null;

    let fieldKey = '';
    let fieldLabel = '';
    let currentValue: any = '';
    let newValue: any = null;

    if (lowerMsg.includes('due date')) {
      fieldKey = 'dueDate';
      fieldLabel = 'Due Date';
      currentValue = matchedItem.invoiceData?.dueDate || 'N/A';
      const dateMatch = userMsg.match(/\b\d{4}-\d{2}-\d{2}\b/);
      if (dateMatch) newValue = dateMatch[0];
    } else if (lowerMsg.includes('quantity') || lowerMsg.includes('qty')) {
      fieldKey = 'lineItems.0.quantity';
      fieldLabel = 'Quantity (Line Item 1)';
      currentValue = matchedItem.invoiceData?.lineItems?.[0]?.quantity ?? 0;
      const numMatch = userMsg.match(/(?:to|should be|is|=|set|quantity|qty)\s*(\d+(?:\.\d+)?)/i);
      if (numMatch) newValue = parseFloat(numMatch[1]);
    } else if (lowerMsg.includes('price') || lowerMsg.includes('unit price')) {
      fieldKey = 'lineItems.0.unitPrice';
      fieldLabel = 'Unit Price (Line Item 1)';
      currentValue = matchedItem.invoiceData?.lineItems?.[0]?.unitPrice ?? 0;
      const numMatch = userMsg.match(/(?:to|\$|should be|=|set)\s*(\d+(?:\.\d+)?)/i);
      if (numMatch) newValue = parseFloat(numMatch[1]);
    } else if (lowerMsg.includes('total') || lowerMsg.includes('amount')) {
      fieldKey = 'totalDue';
      fieldLabel = 'Total Due';
      currentValue = matchedItem.invoiceData?.totalDue ?? 0;
      const numMatch = userMsg.match(/(?:to|\$|should be|=|set)\s*(\d+(?:\.\d+)?)/i);
      if (numMatch) newValue = parseFloat(numMatch[1]);
    } else if (lowerMsg.includes('supplier')) {
      fieldKey = 'supplierName';
      fieldLabel = 'Supplier Name';
      currentValue = matchedItem.invoiceData?.supplierName || matchedItem.supplier;
      const toMatch = userMsg.match(/(?:to|should be|=)\s*["']?([^"']+)["']?/i);
      if (toMatch) newValue = toMatch[1].trim();
    } else if (lowerMsg.includes('po') || lowerMsg.includes('po reference')) {
      fieldKey = 'poReference';
      fieldLabel = 'PO Reference';
      currentValue = matchedItem.invoiceData?.poReference || matchedItem.poReference;
      const toMatch = userMsg.match(/(?:to|should be|=)\s*["']?([^"']+)["']?/i);
      if (toMatch) newValue = toMatch[1].trim();
    }

    if (fieldKey && newValue !== null) {
      return {
        invoiceId: matchedItem.id,
        invoiceNumber: matchedItem.invoiceNumber,
        supplierName: matchedItem.supplier,
        fieldKey,
        fieldLabel,
        currentValue,
        newValue,
        valueType: typeof newValue === 'number' ? 'number' : 'string',
        status: 'pending'
      };
    }

    return null;
  };

  const handleSend = async (messageOverride?: string) => {
    const textToSend = messageOverride || input;
    if (!textToSend.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend.trim(),
      timestamp: getCurrentTime()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const truncatedGrns = grns.slice(0, 50);
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage.content, 
          grnsContext: truncatedGrns,
          historyContext: history 
        })
      });
      
      let data;
      try {
        data = await res.json();
      } catch (err) {
        throw new Error('Invalid response from server.');
      }
      
      if (res.ok) {
        let pendingProposal: PendingEditProposal | null = data.pendingEdit || null;
        
        if (pendingProposal) {
          pendingProposal.status = 'pending';
        } else {
          // Client-side fallback detection if server returned plain text proposal
          const clientDetected = detectEditProposal(userMessage.content, history);
          if (clientDetected) {
            pendingProposal = clientDetected;
          }
        }

        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.reply,
          timestamp: getCurrentTime(),
          pendingEdit: pendingProposal
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'Sorry, I encountered an error: ' + (data.error || 'Unknown error'),
          timestamp: getCurrentTime()
        }]);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: err.message || 'Sorry, I am unable to connect to the server right now.',
        timestamp: getCurrentTime()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmEdit = (messageId: string, edit: PendingEditProposal) => {
    if (!onApplyChatbotEdit) return;

    const result = onApplyChatbotEdit(edit.invoiceId, edit.fieldKey, edit.newValue, edit.fieldLabel);
    
    setMessages(prev => prev.map(m => {
      if (m.id === messageId && m.pendingEdit) {
        return {
          ...m,
          pendingEdit: {
            ...m.pendingEdit,
            status: 'confirmed',
            matchResultStatus: result?.status || 'updated'
          }
        };
      }
      return m;
    }));

    const statusLabel = result ? result.status.replace(/_/g, ' ') : 'updated';
    const confirmationMsg: ChatMessage = {
      id: (Date.now() + 10).toString(),
      role: 'assistant',
      content: `✓ **Edit Confirmed & Applied!**\n\n- **Invoice:** #${edit.invoiceNumber} (${edit.supplierName})\n- **Field Updated:** ${edit.fieldLabel}\n- **New Value:** ${edit.newValue}\n- **Indicator Tag:** Marked as *"Edited by user (via Chatbot)"*\n- **3-Way Match Status:** Automatically re-run -> **${statusLabel}**.`,
      timestamp: getCurrentTime()
    };
    setMessages(prev => [...prev, confirmationMsg]);
  };

  const handleCancelEdit = (messageId: string) => {
    setMessages(prev => prev.map(m => {
      if (m.id === messageId && m.pendingEdit) {
        return {
          ...m,
          pendingEdit: {
            ...m.pendingEdit,
            status: 'canceled'
          }
        };
      }
      return m;
    }));
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 right-5 h-12 bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-300 hover:to-yellow-400 dark:from-purple-500 dark:to-purple-600 dark:hover:from-purple-400 dark:hover:to-purple-500 text-slate-900 dark:text-white font-bold rounded-full shadow-lg shadow-yellow-500/20 dark:shadow-purple-500/20 hover:-translate-y-0.5 transition-all duration-300 z-50 flex items-center justify-start group cursor-pointer overflow-hidden max-w-[48px] hover:max-w-[200px] px-3.5"
        >
          <div className="shrink-0 flex items-center justify-center">
            <Bot className="w-5 h-5 text-slate-900 dark:text-white group-hover:rotate-12 transition-transform" />
          </div>
          <span className="text-xs font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 ml-2.5">
            AP Assistant
          </span>
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-6 right-6 w-[380px] sm:w-[420px] h-[580px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl flex flex-col z-50 overflow-hidden transition-all duration-300">
          
          {/* Header */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center shrink-0 shadow-xs">
                <Bot className="w-6 h-6 text-amber-700 dark:text-amber-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Boon Huat AP Assistant</h3>
                  <span className="px-2 py-0.5 text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                    AI Online
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">3-Way Match Q&A and Invoice Record Editing</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button 
                onClick={handleReset}
                title="Reset conversation"
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Suggested Questions Horizontal Carousel */}
          <div className="bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800/80 px-3 py-2 flex items-center gap-2 shrink-0">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="flex gap-2 overflow-x-auto no-scrollbar scrollbar-none py-1 scroll-smooth text-xs">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(q)}
                  disabled={isLoading}
                  className="whitespace-nowrap px-3 py-1.5 bg-white dark:bg-slate-800/90 hover:bg-amber-100 dark:hover:bg-amber-500/20 hover:border-amber-300 dark:hover:border-amber-500/40 text-slate-700 dark:text-slate-300 hover:text-amber-900 dark:hover:text-amber-300 border border-slate-200 dark:border-slate-700/70 rounded-full text-[11px] font-semibold transition-all shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-slate-50 dark:bg-slate-950">
            {messages.length === 0 && (
              <div className="flex items-start gap-3 my-1">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                </div>
                <div className="max-w-[85%] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-2xl rounded-tl-sm p-4 text-xs leading-relaxed shadow-xs break-words [word-break:break-word]">
                  <p className="font-medium text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words [word-break:break-word]">
                    Hello! I am your Boon Huat AP Assistant. Ask me anything about your 3-way match results, or ask me to update/fix fields on any invoice (e.g. "fix quantity on WSIS-2026-207 to 120").
                  </p>
                  <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-2 block">
                    {getCurrentTime()}
                  </span>
                </div>
              </div>
            )}

            {messages.map(msg => (
              <div key={msg.id} className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  </div>
                )}

                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed break-words [word-break:break-word] ${
                  msg.role === 'user' 
                    ? 'bg-yellow-400 text-slate-950 dark:bg-purple-600 dark:text-white font-medium rounded-tr-sm shadow-sm' 
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-sm shadow-xs'
                }`}>
                  {msg.role === 'assistant' ? (
                    <div className="break-words [word-break:break-word]">
                      <Markdown
                        components={{
                          strong: ({ children }) => <strong className="font-bold text-amber-900 dark:text-amber-300">{children}</strong>,
                          p: ({ children }) => <p className="mb-1.5 last:mb-0 leading-relaxed">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc list-inside my-1.5 space-y-1">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal list-inside my-1.5 space-y-1">{children}</ol>,
                          li: ({ children }) => <li className="text-slate-800 dark:text-slate-200">{children}</li>,
                          code: ({ children }) => <code className="bg-slate-100 dark:bg-slate-950 text-amber-900 dark:text-amber-300 px-1.5 py-0.5 rounded text-[11px] font-mono border border-slate-200 dark:border-slate-800">{children}</code>
                        }}
                      >
                        {msg.content}
                      </Markdown>

                      {msg.pendingEdit && (
                        <div className="mt-3 p-3 bg-amber-500/10 dark:bg-purple-900/20 border border-amber-500/30 dark:border-purple-500/40 rounded-xl space-y-2.5">
                          <div className="flex items-center gap-1.5 text-amber-800 dark:text-purple-300 font-bold text-[11px]">
                            <Edit3 className="w-3.5 h-3.5 text-amber-600 dark:text-purple-400" />
                            <span>Proposed Invoice Edit</span>
                          </div>
                          
                          <div className="text-[11px] text-slate-700 dark:text-slate-300 space-y-1 bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                            <div className="flex justify-between">
                              <span className="text-slate-500 font-medium">Invoice:</span>
                              <span className="font-bold">#{msg.pendingEdit.invoiceNumber} ({msg.pendingEdit.supplierName})</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500 font-medium">Field:</span>
                              <span className="font-semibold text-purple-700 dark:text-purple-300">{msg.pendingEdit.fieldLabel}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500 font-medium">Current Value:</span>
                              <span className="line-through text-slate-400 font-mono">{String(msg.pendingEdit.currentValue)}</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-1 mt-1">
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold">New Value:</span>
                              <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono">{String(msg.pendingEdit.newValue)}</span>
                            </div>
                          </div>

                          {msg.pendingEdit.status === 'pending' && (
                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => handleConfirmEdit(msg.id, msg.pendingEdit!)}
                                className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] shadow-xs flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-[0.98]"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Confirm & Apply Edit
                              </button>
                              <button
                                onClick={() => handleCancelEdit(msg.id)}
                                className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}

                          {msg.pendingEdit.status === 'confirmed' && (
                            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold text-[11px] bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
                              <Check className="w-3.5 h-3.5" />
                              <span>Edit Applied & 3-Way Match Re-run!</span>
                            </div>
                          )}

                          {msg.pendingEdit.status === 'canceled' && (
                            <div className="text-slate-500 dark:text-slate-400 italic text-[10px] px-1">
                              Edit canceled.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words [word-break:break-word]">{msg.content}</p>
                  )}
                  <span className={`text-[9px] font-mono mt-1.5 block ${
                    msg.role === 'user' ? 'text-slate-900/70 dark:text-white/70 text-right' : 'text-slate-400 dark:text-slate-500'
                  }`}>
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-amber-700 dark:text-amber-400 animate-pulse" />
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2 shadow-xs">
                  <Loader2 className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-spin shrink-0" />
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium break-words">Analyzing records & generating response...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <div className="relative flex items-end">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask questions or say 'Fix quantity on WSIS-2026-207 to 120'..."
                rows={1}
                style={{ minHeight: '40px' }}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-purple-500/30 rounded-2xl pl-4 pr-11 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 dark:focus:border-purple-400 focus:ring-1 focus:ring-amber-500 dark:focus:ring-purple-400 transition-all resize-none max-h-24 overflow-y-auto leading-relaxed whitespace-pre-wrap break-words [word-break:break-word]"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isLoading}
                className="absolute right-2 bottom-2 p-2 bg-yellow-400 hover:bg-yellow-500 text-slate-950 dark:bg-purple-600 dark:hover:bg-purple-500 dark:text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-1 text-[10px] text-slate-400 dark:text-slate-500 text-right px-1">
              Press Enter to send, Shift+Enter for newline
            </div>
          </div>
        </div>
      )}
    </>
  );
}

