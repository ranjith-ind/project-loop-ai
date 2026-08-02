'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, MessageCircle } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citedIds?: string[];
  citedItems?: { id: string; content: string; channel: string; sentiment: string; createdAt: string }[];
}

export default function AskPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackCount, setFeedbackCount] = useState(0);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Fetch initial feedback count
    const fetchCount = async () => {
      try {
        const res = await fetch('/api/feedback?limit=1');
        if (res.ok) {
          const data = await res.json();
          setFeedbackCount(data.total || 0);
        }
      } catch (error) {
        console.error('Failed to fetch feedback count:', error);
      }
    };
    fetchCount();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 100)}px`; // roughly 4 rows max
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = async (questionToAsk?: string) => {
    const question = (questionToAsk || input).trim();
    if (!question || loading) return;

    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: question,
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const res = await fetch('/api/insights/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });

      if (!res.ok) throw new Error('Failed to ask question');

      const data = await res.json();
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.answer || 'Sorry, I could not find an answer to that.',
        citedIds: data.citedFeedbackIds || [],
        citedItems: data.citedItems || [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'An error occurred while processing your request.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const suggestedQuestions = [
    'What are customers most frustrated with?',
    'What features are most requested?',
    'How has sentiment changed in the last 30 days?',
    'What do enterprise customers complain about?',
    'Which product area has the most negative feedback?',
    'What do customers love about our product?',
  ];

  return (
    <div className="h-full flex flex-col bg-[#0A0A0A]">
      {/* Header bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#222222] bg-[#0A0A0A] shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FAFAFA]" />
            <h1 className="text-xl font-semibold text-[#FAFAFA]">Ask LOOP</h1>
          </div>
          <p className="text-sm text-[#A1A1AA] mt-1">Ask questions, get answers grounded in your feedback data</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-[#1F1F1F] text-[#71717A] text-xs px-3 py-1.5 rounded-full font-medium">
            Searching across {feedbackCount} feedback items
          </div>
          <button 
            onClick={() => setMessages([])}
            className="border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3 py-1.5 rounded-md hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
          >
            Clear conversation
          </button>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto space-y-8">
            <div className="w-16 h-16 rounded-2xl bg-[#181818] border border-[#2A2A2A] flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-[#FAFAFA]" />
            </div>
            <h2 className="text-2xl font-semibold text-[#FAFAFA]">What do you want to know?</h2>
            <div className="flex flex-wrap gap-2 justify-center max-w-lg mx-auto">
              {suggestedQuestions.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSubmit(q)}
                  className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 shrink-0 bg-[#FAFAFA] rounded-[6px] flex items-center justify-center text-[#0A0A0A] text-xs font-bold mr-3 mt-1">
                    L
                  </div>
                )}
                
                <div className={`flex flex-col ${msg.role === 'user' ? 'max-w-[70%]' : 'max-w-[80%]'}`}>
                  <div className={`px-4 py-3 text-sm whitespace-pre-wrap ${
                    msg.role === 'user' 
                      ? 'bg-[#1F1F1F] border border-[#2A2A2A] rounded-[14px] rounded-tr-[4px] text-[#FAFAFA]' 
                      : 'bg-[#181818] border border-[#2A2A2A] rounded-[14px] rounded-tl-[4px] text-[#A1A1AA]'
                  }`}>
                    {msg.content}
                  </div>

                  {msg.citedItems && msg.citedItems.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <p className="text-[10px] font-medium text-[#71717A] uppercase tracking-wider">Referenced Feedback</p>
                      {msg.citedItems.slice(0, 3).map(item => (
                        <div key={item.id} className="bg-[#131313] border border-[#2A2A2A] rounded-[10px] p-3">
                          <p className="text-xs text-[#A1A1AA] line-clamp-2">{item.content}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-[10px] text-[#71717A]">{item.channel}</span>
                            <span className={`text-[10px] font-medium ${
                              item.sentiment === 'POS' ? 'text-[#16A34A]' : 
                              item.sentiment === 'NEG' ? 'text-[#DC2626]' : 'text-[#71717A]'
                            }`}>{item.sentiment}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {msg.role === 'assistant' && msg.citedIds && msg.citedIds.length > 0 && (
                    <div className="mt-3">
                      <div className="text-[10px] text-[#71717A] uppercase tracking-widest mb-1.5 font-medium">Sources</div>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citedIds.map((id, i) => (
                          <div key={i} className="bg-[#111111] border border-[#2A2A2A] rounded-[6px] px-2 py-1 text-xs text-[#71717A] font-mono hover:text-[#A1A1AA] cursor-default transition-colors">
                            {id.substring(0, 8)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start">
                <div className="w-7 h-7 shrink-0 bg-[#FAFAFA] rounded-[6px] flex items-center justify-center text-[#0A0A0A] text-xs font-bold mr-3 mt-1">
                  L
                </div>
                <div className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] rounded-tl-[4px] px-4 py-3 h-[46px] flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#71717A] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-[#71717A] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-[#71717A] animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t border-[#222222] bg-[#0A0A0A] px-6 py-4 shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="relative flex items-end">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your customer feedback..."
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[12px] pl-4 pr-12 py-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none focus:ring-1 focus:ring-white/5 resize-none max-h-[120px] min-h-[46px] scrollbar-hide"
              rows={1}
            />
            <button
              onClick={() => handleSubmit()}
              disabled={!input.trim() || loading}
              className="absolute right-2 bottom-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] p-2 hover:opacity-90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <div className="text-center mt-2">
            <p className="text-[10px] text-[#3B3B3B]">LOOP only answers from your workspace feedback. No hallucinations.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
