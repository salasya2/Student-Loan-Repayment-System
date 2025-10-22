import React, { useState, useRef, useEffect } from "react";
import { chat as chatApi } from "../api/client.js";

/**
 * Process markdown formatting in text
 */
function processMarkdown(text) {
  if (!text) return text;
  
  try {
    let processed = text;
  
    // First, escape HTML characters to prevent XSS
    processed = processed
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
    
    // Process headers first (before line breaks) - more specific patterns
    processed = processed.replace(/^#{3}\s+(.+)$/gm, '<h3 class="text-lg font-semibold mt-3 mb-2 text-gray-800">$1</h3>');
    processed = processed.replace(/^#{2}\s+(.+)$/gm, '<h2 class="text-xl font-semibold mt-4 mb-2 text-gray-800">$1</h2>');
    processed = processed.replace(/^#{1}\s+(.+)$/gm, '<h1 class="text-2xl font-bold mt-4 mb-3 text-gray-800">$1</h1>');
    
    // Convert line breaks to <br> tags (but not for headers)
    processed = processed.replace(/\n/g, '<br>');
    
    // Convert **text** to <strong>text</strong> (bold) - more robust pattern
    processed = processed.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
    
    // Convert *text* to <em>text</em> (italic) - but not if it's part of **text**
    processed = processed.replace(/(?<!\*)\*([^*\n]+?)\*(?!\*)/g, '<em>$1</em>');
    
    // Convert `text` to <code>text</code> (inline code)
    processed = processed.replace(/`([^`\n]+?)`/g, '<code class="bg-gray-200 px-1 py-0.5 rounded text-sm font-mono">$1</code>');
    
    // Convert numbered lists (1. item, 2. item, etc.) - more specific
    processed = processed.replace(/^(\d+)\.\s+(.+)$/gm, '<div class="flex items-start gap-2 my-1"><span class="font-semibold text-blue-600">$1.</span><span>$2</span></div>');
    
    // Convert bullet points (- item, * item) - more specific
    processed = processed.replace(/^[-*]\s+(.+)$/gm, '<div class="flex items-start gap-2 my-1"><span class="text-blue-600">•</span><span>$1</span></div>');
    
    // Convert blockquotes (> quote)
    processed = processed.replace(/^>\s*(.+)$/gm, '<blockquote class="border-l-4 border-blue-200 pl-4 py-2 my-2 bg-blue-50 italic">$1</blockquote>');
    
    // Convert URLs to links
    processed = processed.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 underline">$1</a>');
    
    return processed;
    
  } catch (error) {
    console.error('Error processing markdown:', error);
    // Return original text with basic HTML escaping if processing fails
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');
  }
}

/**
 * Fallback markdown processing for when the main function fails
 */
function processMarkdownFallback(text) {
  if (!text) return text;
  
  // Basic cleanup - remove raw markdown syntax
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*\*/g, '')  // Remove triple asterisks
    .replace(/\*\*/g, '')    // Remove double asterisks
    .replace(/#{2,}/g, '')   // Remove multiple # characters
    .replace(/#\s*/g, '')    // Remove # with spaces
    .replace(/\n/g, '<br>');
}

/**
 * Get current time in 12-hour format
 */
function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  });
}

/**
 * Chatbot component with new design
 */
export default function Chatbot({ loanAmount, annualContribution, employerMatch }){
  const [messages, setMessages] = useState([
    { 
      role: "assistant", 
      text: loanAmount > 0 
        ? "Hi! I'm your student loan savings assistant. I can help you understand your short-term and long-term savings with our employer matching program. What would you like to know?"
        : "Hi! I'm your savings assistant. I can help you understand financial wellness and savings strategies. What would you like to know?",
      timestamp: getCurrentTime()
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (messageText) => {
    if (!messageText.trim()) return;
    
    const userMessage = { 
      role: "user", 
      text: messageText.trim(), 
      timestamp: getCurrentTime() 
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await chatApi([...messages, userMessage], annualContribution, employerMatch, loanAmount);
      const assistantMessage = { 
        role: "assistant", 
        text: res.response || res.reply || "I'm here to help!", 
        timestamp: getCurrentTime() 
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      console.error(err);
      const errorMessage = { 
        role: "assistant", 
        text: "Sorry, I had trouble responding. Please try again.", 
        timestamp: getCurrentTime() 
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = () => {
    sendMessage(input);
  };

  const handleQuickAction = (action) => {
    sendMessage(action);
  };

  const quickActions = loanAmount > 0 
    ? ["Short-term savings?", "Long-term savings?", "How it works?"]
    : ["Budgeting tips?", "Investment basics?", "Savings strategies?"];

  return (
    <div className="chatbot-container">
      {/* Chat Header */}
      <div className="chat-header">
        <div className="chat-icon">💬</div>
        <div className="chat-title-section">
          <h3>Savings Assistant</h3>
          <p>Ask questions about your savings and benefits</p>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="quick-actions">
        {quickActions.map((action, index) => (
          <button
            key={index}
            className="quick-action-button"
            onClick={() => handleQuickAction(action)}
          >
            {action}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="chat-messages">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            <div className="message-bubble">
              <div className="message-content">
                <div 
                  className="message-text"
                  dangerouslySetInnerHTML={{ 
                    __html: processMarkdown(message.text) || processMarkdownFallback(message.text) 
                  }} 
                />
              </div>
              <div className="message-timestamp">{message.timestamp}</div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="message assistant">
            <div className="message-bubble">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input */}
      <div className="chat-input-container">
        <input
          className="chat-input"
          placeholder="Ask about your savings..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          disabled={isLoading}
        />
        <button 
          className="send-button"
          onClick={handleSend}
          disabled={!input.trim() || isLoading}
        >
          <span className="send-icon">✈</span>
        </button>
      </div>
    </div>
  );
}
