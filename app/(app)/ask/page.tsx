'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Sparkles, Send, Bot, MessageCircle, ShieldAlert, Award, Copy, Check, RotateCcw, Trash2
} from 'lucide-react';

interface CitedItem {
  id: string;
  content: string;
  channel: string;
  sentiment: string;
  createdAt: string;
  similarityScore?: number;
  similarityPct?: number;
  groundingConfidence?: string;
  citationOrder?: number;
  highlightedText?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citedIds?: string[];
  citedItems?: CitedItem[];
  confidence?: number;
}

// Markdown parser helper for rendering lists, bold texts, and headings
const renderMarkdown = (content: string) => {
  if (!content) return null;
  const lines = content.split('\n');
  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        let cleanLine = line.trim();
        if (!cleanLine) return <div key={i} className="h-2" />;

        // Handle bold parsing **text**
        const boldRegex = /\*\*(.*?)\*\*/g;
        const lineParts = [];
        let lastIndex = 0;
        let match;
        while ((match = boldRegex.exec(cleanLine)) !== null) {
          if (match.index > lastIndex) {
            lineParts.push(cleanLine.substring(lastIndex, match.index));
          }
          lineParts.push(<strong key={match.index} className="text-[#FAFAFA] font-semibold">{match[1]}</strong>);
          lastIndex = boldRegex.lastIndex;
        }
        if (lastIndex < cleanLine.length) {
          lineParts.push(cleanLine.substring(lastIndex));
        }

        const formattedContent = lineParts.length > 0 ? lineParts : cleanLine;

        // Bullet lists
        if (cleanLine.startsWith('- ') || cleanLine.startsWith('* ')) {
          const listText = cleanLine.substring(2);
          return (
            <ul key={i} className="list-disc pl-5 space-y-1 my-1">
              <li className="text-sm text-[#A1A1AA] leading-relaxed">
                {listText.includes('**') ? formattedContent : listText}
              </li>
            </ul>
          );
        }

        // Headings
        if (cleanLine.startsWith('### ')) {
          return (
            <h4 key={i} className="text-sm font-semibold text-[#FAFAFA] mt-4 mb-1">
              {cleanLine.substring(4)}
            </h4>
          );
        }
        if (cleanLine.startsWith('## ')) {
          return (
            <h3 key={i} className="text-base font-semibold text-[#FAFAFA] mt-5 mb-2">
              {cleanLine.substring(3)}
            </h3>
          );
        }

        // Paragraph
        return (
          <p key={i} className="text-sm text-[#A1A1AA] leading-relaxed">
            {formattedContent}
          </p>
        );
      })}
    </div>
  );
};

// Words-based highlighter to highlight key user query words in citation card content
const highlightText = (text: string, query: string) => {
  if (!query || !query.trim()) return <span>{text}</span>;
  const words = query.trim().split(/\s+/).filter(w => w.length > 2);
  if (words.length === 0) return <span>{text}</span>;
  
  const escapedWords = words.map(w => w.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'));
  const regex = new RegExp(`(${escapedWords.join('|')})`, 'gi');
  
  const parts = text.split(regex);
  return (
    <span>
      {parts.map((part, i) => 
        regex.test(part) ? (
          <mark key={i} className="bg-[#D97706]/20 text-[#D97706] px-0.5 rounded font-medium">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  );
};

export default function AskPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [activeQuery, setActiveQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load chat history from localStorage on load
  useEffect(() => {
    const saved = localStorage.getItem('loop_ask_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setMessages(parsed);
        // Find last user query to keep highlighting active
        const userMsgs = parsed.filter((m: Message) => m.role === 'user');
        if (userMsgs.length > 0) {
          setActiveQuery(userMsgs[userMsgs.length - 1].content);
        }
      } catch (e) {
        console.error(e);
      }
    }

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

  const saveHistory = (msgs: Message[]) => {
    setMessages(msgs);
    localStorage.setItem('loop_ask_history', JSON.stringify(msgs));
  };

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
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 100)}px`;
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
    setActiveQuery(question);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: question,
    };

    const nextMessages = [...messages, userMessage];
    saveHistory(nextMessages);
    setLoading(true);

    const assistantId = (Date.now() + 1).toString();
    const withPlaceholder = [...nextMessages, { id: assistantId, role: 'assistant', content: '' } as Message];
    setMessages(withPlaceholder);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });

      if (!res.ok) throw new Error('Failed to ask question');

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No reader on response body');

      const decoder = new TextDecoder();
      let done = false;
      let textBuffer = '';
      let currentContent = '';
      let finalMetadata: any = null;

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          textBuffer += chunk;

          const lines = textBuffer.split('\n');
          textBuffer = lines.pop() || ''; // keep incomplete line

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const parsed = JSON.parse(line);
              if (parsed.type === 'token') {
                currentContent += parsed.token;
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantId ? { ...msg, content: currentContent } : msg
                  )
                );
              } else if (parsed.type === 'metadata') {
                finalMetadata = parsed;
              }
            } catch (e) {
              // Parse anomalies ignore
            }
          }
        }
      }

      // Finalize message object with full RAG metadata
      const updatedMessages = withPlaceholder.map((msg) => {
        if (msg.id === assistantId) {
          return {
            ...msg,
            content: finalMetadata?.answer || currentContent || 'Not enough evidence found in your workspace.',
            citedIds: finalMetadata?.citedFeedbackIds || [],
            citedItems: finalMetadata?.citedItems || [],
            confidence: finalMetadata?.confidence,
          };
        }
        return msg;
      });
      saveHistory(updatedMessages);
    } catch (error) {
      console.error(error);
      const updatedMessages = withPlaceholder.map((msg) => {
        if (msg.id === assistantId) {
          return {
            ...msg,
            content: 'An error occurred while processing your request.',
          };
        }
        return msg;
      });
      saveHistory(updatedMessages);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRegenerate = () => {
    if (messages.length < 2) return;
    // Find last user message
    const userMsgs = messages.filter(m => m.role === 'user');
    if (userMsgs.length === 0) return;
    const lastUserMsg = userMsgs[userMsgs.length - 1];

    // Remove last assistant message
    const cleanMessages = messages.filter(m => m.id !== messages[messages.length - 1].id);
    setMessages(cleanMessages);
    handleSubmit(lastUserMsg.content);
  };

  const clearConversation = () => {
    setMessages([]);
    localStorage.removeItem('loop_ask_history');
  };

  const suggestedQuestions = [
    'What are customers most frustrated with?',
    'What features are most requested?',
    'What do enterprise customers complain about?',
    'Which product area has the most negative feedback?',
    'What do customers love about our product?',
  ];

  return (
    <div className="h-full flex flex-col bg-[#0A0A0A]">
      {/* Header bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#222222] bg-[#0A0A0A] shrink-0 print:hidden">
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
          {messages.length > 0 && (
            <button 
              onClick={clearConversation}
              className="flex items-center gap-1.5 border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3 py-1.5 rounded-md hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear conversation
            </button>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center max-w-2xl mx-auto space-y-8">
            <div className="w-16 h-16 rounded-2xl bg-[#181818] border border-[#2A2A2A] flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-[#FAFAFA]" />
            </div>
            <h2 className="text-2xl font-semibold text-[#FAFAFA] text-center">What do you want to know about VoC signals?</h2>
            <div className="flex flex-wrap gap-2 justify-center max-w-lg mx-auto">
              {suggestedQuestions.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSubmit(q)}
                  className="border border-[#2A2A2A] text-[#A1A1AA] text-xs px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg, i) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 shrink-0 bg-[#FAFAFA] rounded-[6px] flex items-center justify-center text-[#0A0A0A] text-xs font-bold mr-3 mt-1">
                    L
                  </div>
                )}
                
                <div className={`flex flex-col ${msg.role === 'user' ? 'max-w-[70%]' : 'max-w-[85%]'} group`}>
                  <div className={`px-4 py-3 rounded-[14px] border ${
                    msg.role === 'user' 
                      ? 'bg-[#1F1F1F] border-[#2A2A2A] rounded-tr-[4px] text-[#FAFAFA]' 
                      : 'bg-[#181818] border-[#2A2A2A] rounded-tl-[4px] text-[#A1A1AA]'
                  }`}>
                    {msg.role === 'user' ? msg.content : renderMarkdown(msg.content)}

                    {/* Loader Skeleton block */}
                    {msg.role === 'assistant' && loading && i === messages.length - 1 && !msg.content && (
                      <div className="space-y-2.5 py-1 animate-pulse min-w-[280px]">
                        <div className="h-4 bg-[#222222] rounded w-3/4" />
                        <div className="h-4 bg-[#222222] rounded w-5/6" />
                        <div className="h-4 bg-[#222222] rounded w-2/3" />
                      </div>
                    )}
                  </div>

                  {/* Assistant Controls: Confidence, Copy, Regenerate */}
                  {msg.role === 'assistant' && msg.content && (
                    <div className="flex items-center gap-3 mt-2 px-1 text-[10px] text-[#71717A] print:hidden">
                      {typeof msg.confidence === 'number' && (
                        <div className="flex items-center gap-1 text-[#16A34A] bg-[#16A34A]/10 px-2 py-0.5 rounded-full border border-[#16A34A]/20 font-semibold">
                          <Award className="w-3 h-3" />
                          {msg.confidence}% Grounded
                        </div>
                      )}
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="flex items-center gap-1 hover:text-[#FAFAFA] transition-colors"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#16A34A]" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                      {i === messages.length - 1 && (
                        <button
                          onClick={handleRegenerate}
                          disabled={loading}
                          className="flex items-center gap-1 hover:text-[#FAFAFA] transition-colors disabled:opacity-40"
                        >
                          <RotateCcw className="w-3 h-3" /> Regenerate
                        </button>
                      )}
                    </div>
                  )}

                  {/* Citation Cards (Source Highlighting & Similarity Metrics) */}
                  {msg.role === 'assistant' && msg.content && (
                    <div className="mt-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-semibold text-[#71717A] uppercase tracking-wider">
                          Referenced Evidence ({msg.citedItems?.length || 0} Citations)
                        </p>
                        {(!msg.citedItems || msg.citedItems.length === 0) && (
                          <span className="text-[11px] text-[#DC2626] font-medium bg-[#DC2626]/10 px-2 py-0.5 rounded-full border border-[#DC2626]/20">
                            No supporting evidence found
                          </span>
                        )}
                      </div>

                      {msg.citedItems && msg.citedItems.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {msg.citedItems.map((item, index) => (
                            <div key={item.id} className="bg-[#131313] border border-[#2A2A2A] rounded-[12px] p-3 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center justify-between text-[10px] mb-2 pb-1.5 border-b border-[#222222]">
                                  <span className="font-semibold text-[#FAFAFA] bg-[#2A2A2A] px-1.5 py-0.5 rounded">
                                    #{item.citationOrder || index + 1}
                                  </span>
                                  <span className="text-[#16A34A] font-semibold bg-[#16A34A]/10 px-2 py-0.5 rounded-full border border-[#16A34A]/20">
                                    {item.similarityPct ?? 85}% Match • {item.groundingConfidence || 'High'}
                                  </span>
                                </div>
                                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                                  {highlightText(item.highlightedText || item.content, activeQuery)}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 mt-2.5 pt-2 border-t border-[#222222] text-[10px] text-[#71717A]">
                                <span className="bg-[#1F1F1F] px-1.5 py-0.5 rounded text-[#A1A1AA]">{item.channel}</span>
                                <span className={`font-semibold ${
                                  item.sentiment === 'POS' ? 'text-[#16A34A]' : 
                                  item.sentiment === 'NEG' ? 'text-[#DC2626]' : 'text-[#71717A]'
                                }`}>{item.sentiment}</span>
                                <span className="text-[#71717A] ml-auto">
                                  {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="bg-[#131313] border border-[#2A2A2A] rounded-[12px] p-4 text-xs text-[#71717A] text-center">
                          No supporting evidence found in workspace feedback.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input prompt area */}
      <div className="border-t border-[#222222] bg-[#0A0A0A] px-6 py-4 shrink-0 print:hidden">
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
            <p className="text-[10px] text-[#3B3B3B]">Grounded Ask LOOP Engine. Sources are verified against actual customer feedback.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
