import { useState, useEffect, useRef } from 'preact/hooks';
import DOMPurify from 'dompurify';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface WidgetConfig {
  theme: 'light' | 'dark';
  primaryColor: string;
  welcomeMessage: string;
}

export function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [config, setConfig] = useState<WidgetConfig>({
    theme: 'light',
    primaryColor: '#4f46e5',
    welcomeMessage: 'Hello! How can I help you today?',
  });
  const [tenantName, setTenantName] = useState('Assistant');
  const [token, setToken] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Parse URL Parameters
  const params = new URLSearchParams(window.location.search);
  const widgetId = params.get('widgetId');
  const apiUrl = params.get('apiUrl');

  // Retrieve or Create Session ID
  const getSessionId = () => {
    if (!widgetId) return 'temp-session';
    const key = `vektor_session_${widgetId}`;
    let sid = localStorage.getItem(key);
    if (!sid) {
      sid = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
      localStorage.setItem(key, sid);
    }
    return sid;
  };

  const sessionId = getSessionId();

  // 1. Initial Load: Fetch Visual Config & Setup Listeners
  useEffect(() => {
    if (!widgetId || !apiUrl) return;

    // Fetch tenant config
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ init: true, publicWidgetKey: widgetId }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) {
          if (data.name) setTenantName(data.name);
          if (data.config) {
            setConfig(data.config);
            // Pre-populate welcome message
            setMessages([
              {
                id: 'welcome',
                role: 'assistant',
                content: data.config.welcomeMessage,
                timestamp: new Date(),
              },
            ]);
          }
        }
      })
      .catch((err) => console.error('Error fetching widget config:', err));

    // Handle token handoff from parent site via postMessage
    const handlePostMessage = (event: MessageEvent) => {
      const data = event.data;
      if (data && data.type === 'VEKTOR_SET_TOKEN') {
        setToken(data.token);
      }
    };

    window.addEventListener('message', handlePostMessage);

    // Notify parent window widget is ready to accept token
    if (window.parent) {
      window.parent.postMessage({ type: 'VEKTOR_READY' }, '*');
    }

    return () => window.removeEventListener('message', handlePostMessage);
  }, [widgetId, apiUrl]);

  // 2. Toggle Window Sizing in Parent iframe
  useEffect(() => {
    if (window.parent) {
      window.parent.postMessage({ type: 'VEKTOR_TOGGLE', open: isOpen }, '*');
    }
  }, [isOpen]);

  // 3. Auto Scroll on Message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // 4. Send Message
  const handleSendMessage = async (e: Event) => {
    e.preventDefault();
    if (!inputValue.trim() || !apiUrl || !widgetId) return;

    const userMessageText = inputValue.trim();
    setInputValue('');

    const userMsg: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: userMessageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessageText,
          publicWidgetKey: widgetId,
          sessionId: sessionId,
          token: token,
        }),
      });

      const data = await res.json();
      
      const assistantMsg: Message = {
        id: Math.random().toString(),
        role: 'assistant',
        content: data.response || "Sorry, I encountered an issue processing that.",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorMsg: Message = {
        id: Math.random().toString(),
        role: 'assistant',
        content: "Could not connect to chatbot services. Please verify your connection.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  // Simple, Safe Markdown Parser (XSS Sanitized)
  const renderMessageContent = (text: string) => {
    // Escape standard HTML first
    let html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Markdown Bold: **text** -> <strong>text</strong>
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Markdown Italic: *text* -> <em>text</em>
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Markdown Code inline: `code` -> <code>code</code>
    html = html.replace(/`(.*?)`/g, '<code>$1</code>');

    // Markdown Link: [text](url) -> <a href="url" target="_blank" rel="noopener noreferrer">text</a>
    html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    // Newlines -> Break tags
    html = html.replace(/\n/g, '<br />');

    // Sanitize with DOMPurify to prevent XSS
    return DOMPurify.sanitize(html);
  };

  return (
    <div 
      style={{ '--primary-color': config.primaryColor }}
      className={`theme-${config.theme}`}
    >
      {/* Floating Toggle Button */}
      <button 
        className={`chat-trigger ${isOpen ? 'open' : ''}`} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open Chatbot"
      >
        {isOpen ? (
          <svg viewBox="0 0 24 24">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
          </svg>
        ) : (
          <svg viewBox="0 0 24 24">
            <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/>
          </svg>
        )}
      </button>

      {/* Chat Window */}
      <div className={`chat-container ${isOpen ? 'open' : ''}`}>
        {/* Header */}
        <div className="chat-header">
          <div className="header-info">
            <div className="avatar-wrapper">
              <div className="avatar">
                {tenantName.slice(0, 1).toUpperCase()}
              </div>
              <div className="status-indicator"></div>
            </div>
            <div className="tenant-details">
              <h3>{tenantName}</h3>
              <span className="status-text">We're online to help</span>
            </div>
          </div>
        </div>

        {/* Message Logs */}
        <div className="chat-messages">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`message-bubble message-${msg.role}`}
              dangerouslySetInnerHTML={{ __html: renderMessageContent(msg.content) }}
            />
          ))}

          {isTyping && (
            <div className="message-bubble message-assistant typing-indicator">
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input box */}
        <form className="chat-input-form" onSubmit={handleSendMessage}>
          <div className="input-container">
            <input
              type="text"
              className="chat-input"
              value={inputValue}
              onInput={(e) => setInputValue((e.target as HTMLInputElement).value)}
              placeholder="Ask a question..."
              disabled={isTyping}
            />
          </div>
          <button 
            type="submit" 
            className="send-button"
            disabled={!inputValue.trim() || isTyping}
            aria-label="Send message"
          >
            <svg viewBox="0 0 24 24">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </form>

        {/* Brand Watermark */}
        <div className="watermark">
          Powered by <a href="#" target="_blank" rel="noopener noreferrer">Vektor</a>
        </div>
      </div>
    </div>
  );
}
