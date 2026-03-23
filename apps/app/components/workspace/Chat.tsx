"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRef, useEffect, useState, FormEvent } from "react";

interface ChatProps {
  onBlocksReceived?: (blocks: any) => void;
}

export default function Chat({ onBlocksReceived }: ChatProps) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
    }),
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const processedBlocksRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Check for blocks-json in messages
  useEffect(() => {
    if (!onBlocksReceived) return;
    
    // Check the latest assistant message for blocks
    const latestMessage = messages[messages.length - 1];
    if (latestMessage && latestMessage.role === 'assistant' && status !== 'streaming') {
      // Only process when streaming is complete to avoid duplicates
      latestMessage.parts.forEach((part) => {
        if (part.type === 'text' && part.text) {
          // Look for blocks-json code block
          const blocksMatch = part.text.match(/```blocks-json\n([\s\S]*?)```/);
          if (blocksMatch && blocksMatch[1]) {
            try {
              const blocksData = JSON.parse(blocksMatch[1]);
              // Create a unique identifier for this blocks data
              const blocksId = JSON.stringify(blocksData);
              
              // Only process if we haven't seen these blocks before
              if (!processedBlocksRef.current.has(blocksId)) {
                processedBlocksRef.current.add(blocksId);
                onBlocksReceived(blocksData);
              }
            } catch (error) {
              console.error("Error parsing blocks JSON:", error);
            }
          }
        }
      });
    }
  }, [messages, onBlocksReceived, status]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      sendMessage({ text: input });
      setInput("");
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200">
        <h3 className="text-sm font-medium text-gray-900">AI Assistant</h3>
      </div>
      
      {/* Chat Messages Area */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-4">
          {messages.length === 0 && (
            <div className="flex items-start space-x-2">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                AI
              </div>
              <div className="flex-1 bg-gray-100 rounded-lg p-3">
                <p className="text-sm text-gray-700">
                  {process.env.NEXT_PUBLIC_CHAT_WELCOME_TEXT}
                </p>
              </div>
            </div>
          )}
          
          {messages.map((message, messageIndex) => {
            // Check if this message contains blocks-json
            const containsBlocks = message.role === 'assistant' && 
              message.parts.some(part => 
                part.type === 'text' && 
                part.text && 
                part.text.includes('```blocks-json')
              );
            
            // Check if this is the last message and still streaming
            const isLastMessage = messageIndex === messages.length - 1;
            const isStreamingThisMessage = isLastMessage && status === 'streaming' && message.role === 'assistant';
            
            return (
              <div key={message.id} className="flex items-start space-x-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${
                    message.role === "user" ? "bg-green-500" : "bg-blue-500"
                  }`}
                >
                  {message.role === "user" ? "U" : "AI"}
                </div>
                <div
                  className={`flex-1 rounded-lg p-3 ${
                    message.role === "user"
                      ? "bg-green-50 text-gray-800"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  <div className="text-sm whitespace-pre-wrap">
                    {containsBlocks ? (
                      // Show loading or success based on streaming status
                      isStreamingThisMessage ? (
                        <div className="flex items-center space-x-2 text-gray-600">
                          <svg className="animate-spin h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>Thinking...</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2 text-green-600">
                          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>Successfully loaded blocks into your workspace.</span>
                        </div>
                      )
                    ) : (
                      // Show regular message text
                      message.parts.map((part, index) => {
                        if (part.type === 'text') {
                          return <span key={index}>{part.text}</span>;
                        }
                        return null;
                      })
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          
          {status === 'streaming' && messages.length > 0 && messages[messages.length - 1].role === 'assistant' && messages[messages.length - 1].parts.length === 0 && (
            <div className="flex items-start space-x-2">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                AI
              </div>
              <div className="flex-1 bg-gray-100 rounded-lg p-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>
      
      {/* Chat Input Area */}
      <form onSubmit={handleSubmit} className="border-t border-gray-200 p-4">
        <div className="flex space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={process.env.NEXT_PUBLIC_CHAT_PLACEHOLDER}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            disabled={status === 'streaming'}
          />
          <button
            type="submit"
            disabled={status === 'streaming' || !input.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}