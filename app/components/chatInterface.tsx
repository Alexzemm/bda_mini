"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, FileText, AlertCircle } from 'lucide-react';
import './chat_style.css';
import { formatAnswer } from '../utils/formatAnswer';

type Source = {
  metadata?: {
    title?: string;
    filename?: string;
  };
};

type Message = {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  sources?: Source[];
};


export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Hello! Ask me anything!',
      timestamp: new Date(),
      sources: [],
    }
  ]);
  // For cycling through top results
  const [results, setResults] = useState<string[]>([]);
  const [resultIndex, setResultIndex] = useState(0);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const [hasMounted, setHasMounted] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
    setHasMounted(true);
  }, []);

  const handleSubmit = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: userMessage.content }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      // Support top results array from backend
      let answers = [];
      if (Array.isArray(data.answers)) {
        answers = data.answers;
      } else if (data.answer) {
        answers = [data.answer];
      }
      setResults(answers);
      setResultIndex(0);

      // Show first result as assistant message
      const assistantMessage: Message = {
        role: 'assistant',
        content: answers[0] || '',
        sources: data.sources,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      setError('Failed to get response. Please try again.');
      console.error('Query error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Next Result button handler
  const handleNextResult = () => {
    if (results.length > 1) {
      const nextIdx = (resultIndex + 1) % results.length;
      setResultIndex(nextIdx);
      // Replace last assistant message with next result
      setMessages(prev => {
        const lastUserIdx = prev.map(m => m.role).lastIndexOf('user');
        const newMessages = prev.slice(0, lastUserIdx + 1);
        newMessages.push({
          role: 'assistant',
          content: results[nextIdx],
          sources: prev[prev.length - 1].sources,
          timestamp: new Date(),
        });
        return newMessages;
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
  <div className="flex flex-col min-h-[82.6vh] w-full bg-[#18181b] rounded-none shadow-none overflow-hidden border-none text-base">
      {/* Header */}
  <div className="bg-[#18181b] text-white p-4 flex items-center gap-3 border-b border-gray-800 text-lg">
        <FileText className="w-6 h-6" />
        <div>
          <h2 className="text-xl font-semibold">WigoAI Assistant</h2>
          <p className="text-base text-blue-100">Ask questions</p>
        </div>
      </div>

      {/* Messages Container */}
  <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-[#23232a] text-base">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-3 text-base ${
                message.role === 'user'
                  ? 'bg-[#18181b] text-white border border-gray-800'
                  : 'bg-[#23232a] text-gray-200 border border-gray-800'
              }`}
            >
              {message.role === 'assistant' ? (
                <div
                  className="search-answer"
                  dangerouslySetInnerHTML={{ __html: formatAnswer(message.content) }}
                />
              ) : (
                <div className="whitespace-pre-wrap break-words">
                  {message.content}
                </div>
              )}
              {/* Show sources if available */}
              {message.sources && message.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-700">
                  <p className="text-sm font-semibold text-gray-400 mb-2">
                    Sources:
                  </p>
                  <div className="space-y-1">
                    {message.sources.slice(0, 3).map((source: Source, idx: number) => (
                      <div
                        key={idx}
                        className="text-sm text-gray-400 flex items-center gap-2"
                      >
                        <FileText className="w-3 h-3" />
                        <span className="truncate">
                          {source.metadata?.title || source.metadata?.filename || `Document ${idx + 1}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {hasMounted && (
                <div className="text-sm mt-2 opacity-70">
                  {message.timestamp.toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#23232a] text-gray-200 rounded-lg p-3 border border-gray-800 flex items-center gap-3 text-base">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="flex justify-center">
            <div className="bg-red-900 text-red-200 rounded-lg p-3 border border-red-800 flex items-center gap-3 max-w-md text-base">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
  <div className="p-2 bg-[#18181b] border-t border-gray-800 text-base">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type your question here... (Press Enter to send)"
            className="flex-1 resize-none rounded-lg border border-gray-800 bg-[#23232a] text-gray-200 p-2 focus:outline-none focus:ring-2 focus:ring-gray-700 focus:border-transparent text-base"
            rows={1}
            disabled={loading}
            maxLength={500}
          />
          <button
            onClick={handleSubmit}
            disabled={loading || !input.trim()}
            className="px-3 py-2 bg-[#18181b] text-white rounded-lg hover:bg-gray-800 disabled:bg-gray-700 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 self-end border border-gray-800 text-base"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span className="hidden sm:inline">Send</span>
              </>
            )}
          </button>
          {/* Next Result Button */}
          <button
            onClick={handleNextResult}
            disabled={results.length <= 1 || loading}
            className="px-3 py-2 bg-[#18181b] text-white rounded-lg hover:bg-gray-800 disabled:bg-gray-700 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 self-end border border-gray-800 text-base"
          >
            <span className="hidden sm:inline">Next Result</span>
          </button>
        </div>
        
        {/* Tips and character count */}
  <div className="mt-2 text-base text-gray-400 flex justify-between items-center">
          <span>💡 Tip: Be specific with your questions for better answers</span>
          <span>{input.length}/500</span>
        </div>
      </div>
    </div>
  );
}