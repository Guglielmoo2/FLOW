import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { Sparkles, Send, X, Bot, User, Loader2, BrainCircuit, Wand2, Sparkle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { cn } from '../lib/utils';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
}

export const ThinkingAssistant: React.FC = () => {
  const location = useLocation();
  const isEventEditor = location.pathname === '/event-editor';
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your Flow Manager AI assistant. I can help you analyze venue performance, optimize event schedules, or answer questions about your operations. How can I assist you today?" }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleAutoAction = (action: 'edit' | 'create') => {
    const eventName = action === 'edit' ? 'flow-ai-auto-edit' : 'flow-ai-auto-create';
    window.dispatchEvent(new CustomEvent(eventName));
    
    const message = action === 'edit' 
      ? "I've automatically optimized your event details for better engagement. Check the title and description!"
      : "I've generated a complete 'Summer Rooftop Gala' template for you, including tickets and a hero banner. You can now customize it further!";
      
    setMessages(prev => [...prev, { role: 'assistant', content: message }]);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: [
          ...messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
          { role: 'user', parts: [{ text: input }] }
        ],
        config: {
          systemInstruction: "You are an expert venue and event management consultant for 'Flow Manager'. You provide strategic advice on revenue optimization, staff management, and event planning. You have a premium, professional, and insightful tone. Use markdown for formatting.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
        }
      });

      const assistantMessage: Message = { 
        role: 'assistant', 
        content: response.text || "I'm sorry, I couldn't generate a response." 
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("AI Error:", error);
      setMessages(prev => [...prev, { role: 'assistant', content: "I encountered an error while processing your request. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-lg shadow-primary/20 flex items-center justify-center hover:scale-110 transition-transform z-50 group"
      >
        <Sparkles className="w-6 h-6 group-hover:animate-pulse" />
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-28 right-8 w-[450px] h-[600px] glass rounded-3xl border border-surface-accent shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 border-b border-surface-accent flex items-center justify-between bg-surface-soft/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                  <BrainCircuit className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-main">Flow AI Strategist</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></div>
                    <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Thinking Mode Active</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
              {messages.map((msg, i) => (
                <div key={i} className={cn(
                  "flex gap-4",
                  msg.role === 'user' ? "flex-row-reverse" : ""
                )}>
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center",
                    msg.role === 'user' ? "bg-secondary/20 text-secondary" : "bg-primary/20 text-primary"
                  )}>
                    {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div className={cn(
                    "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
                    msg.role === 'user' 
                      ? "bg-secondary/10 border border-secondary/20 text-text-main rounded-tr-none" 
                      : "bg-surface-soft border border-surface-accent text-text-main rounded-tl-none"
                  )}>
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}

              {isEventEditor && messages.length === 1 && (
                <div className="flex flex-col gap-3 pl-12">
                  <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">Event Editor Actions</p>
                  <div className="flex flex-wrap gap-2">
                    <button 
                      onClick={() => handleAutoAction('edit')}
                      className="flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-xl text-xs font-bold text-primary hover:bg-primary/20 transition-all"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Auto-edit Event
                    </button>
                    <button 
                      onClick={() => handleAutoAction('create')}
                      className="flex items-center gap-2 px-4 py-2 bg-secondary/10 border border-secondary/20 rounded-xl text-xs font-bold text-secondary hover:bg-secondary/20 transition-all"
                    >
                      <Sparkle className="w-3.5 h-3.5" />
                      Auto-create Event
                    </button>
                  </div>
                </div>
              )}
              {isLoading && (
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-surface-soft border border-surface-accent p-4 rounded-2xl rounded-tl-none flex items-center gap-3">
                    <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    <span className="text-xs text-text-muted font-medium italic">Strategizing...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-6 bg-surface-soft/50 border-t border-surface-accent">
              <div className="relative">
                <textarea 
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Ask about venue performance..." 
                  className="w-full bg-surface-soft border border-surface-accent rounded-2xl py-4 pl-4 pr-14 text-sm text-text-main focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none no-scrollbar"
                />
                <button 
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center hover:opacity-90 transition-all disabled:opacity-30"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[10px] text-text-muted text-center mt-4 uppercase tracking-widest font-bold">
                Powered by Gemini 3.1 Pro Thinking
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
