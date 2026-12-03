import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";
import "./assistant.css";

const starterSuggestions = [
  "Recommend something for me",
  "What can I get under ₹300?",
  "Help me choose a meal",
];

const createMessageId = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

const Assistant = () => {
  const { url, cartItems, addToCart } = useContext(StoreContext);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: createMessageId(),
      role: "assistant",
      content:
        "Hi! I can help you explore the menu and build your cart. What sounds good?",
      suggestions: [],
    },
  ]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const sendMessage = async (value = draft) => {
    const content = value.trim();
    if (!content || sending) return;

    const userMessage = {
      id: createMessageId(),
      role: "user",
      content,
      suggestions: [],
    };
    const conversation = [...messages, userMessage];
    setMessages(conversation);
    setDraft("");
    setSending(true);

    try {
      const response = await fetch(`${url}/api/assistant/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          history: messages
            .filter((entry) => ["user", "assistant"].includes(entry.role))
            .slice(-8)
            .map(({ role, content: messageContent }) => ({
              role,
              content: messageContent,
            })),
          // cart: Object.entries(cartItems || {}).map(([foodId, quantity]) => ({
          //   foodId,
          //   quantity,
          // })),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          response.status === 404
            ? "The assistant API is not available on this backend yet. Deploy the updated backend or point VITE_BACKEND_URL to your local backend."
            : data?.message || "The assistant is temporarily unavailable.";
        throw new Error(message);
      }
      if (!data?.success || typeof data.reply !== "string") {
        throw new Error(
          data?.message || "The assistant returned an invalid response.",
        );
      }
      setMessages((current) => [
        ...current,
        {
          id: createMessageId(),
          role: "assistant",
          content: data.reply,
          suggestions: Array.isArray(data.suggestions)
            ? data.suggestions.map((suggestion) => ({
                ...suggestion,
                added: false,
              }))
            : [],
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: createMessageId(),
          role: "assistant",
          content:
            error.message ||
            "I couldn't reach the assistant. Please try again.",
          suggestions: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const addSuggestion = async (messageId, suggestionIndex, suggestion) => {
    const added = await addToCart(suggestion.foodId, suggestion.quantity);
    if (!added) return;
    setMessages((current) =>
      current.map((message) =>
        message.id === messageId
          ? {
              ...message,
              suggestions: (message.suggestions || []).map((item, index) =>
                index === suggestionIndex ? { ...item, added: true } : item,
              ),
            }
          : message,
      ),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage();
  };

  return (
    <div className="assistant-widget">
      {isOpen && (
        <section
          className="assistant-panel"
          role="dialog"
          aria-label="HungerPoint AI assistant"
        >
          <header className="assistant-header">
            <div>
              <span className="assistant-eyebrow">HUNGERPOINT AI</span>
              <h2>Your food buddy</h2>
              <p>Menu suggestions, made for you</p>
            </div>
            <button
              className="assistant-close"
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close assistant"
            >
              ×
            </button>
          </header>

          <div className="assistant-messages" aria-live="polite">
            {messages.map((message) => {
              const suggestions = Array.isArray(message.suggestions)
                ? message.suggestions
                : [];
              return (
                <article
                  className={`assistant-message ${message.role}`}
                  key={message.id}
                >
                  <p>{message.content}</p>
                  {suggestions.length > 0 && (
                    <div className="assistant-suggestions">
                      {suggestions.map((suggestion, index) => (
                        <div
                          className="assistant-food-card"
                          key={`${message.id}-${suggestion.foodId}`}
                        >
                          <div>
                            <strong>{suggestion.name}</strong>
                            <span>
                              ₹{suggestion.price}
                              {suggestion.quantity > 1
                                ? ` · Qty ${suggestion.quantity}`
                                : ""}
                            </span>
                            {suggestion.description && (
                              <small>{suggestion.description}</small>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={suggestion.added}
                            onClick={() =>
                              addSuggestion(message.id, index, suggestion)
                            }
                          >
                            {suggestion.added ? "Added" : "Add to cart"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
            {messages.length === 1 && !sending && (
              <div className="assistant-quick-prompts">
                {starterSuggestions.map((suggestion) => (
                  <button
                    type="button"
                    key={suggestion}
                    onClick={() => sendMessage(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {sending && (
              <p className="assistant-typing">Finding a tasty answer…</p>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="assistant-footer">
            <form className="assistant-input" onSubmit={handleSubmit}>
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                maxLength={500}
                placeholder="Ask about the menu…"
                aria-label="Message the assistant"
                rows={1}
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
              >
                Send
              </button>
            </form>
            <div className="assistant-checkout">
              <span>Review your order before checkout.</span>
              <Link to="/cart" onClick={() => setIsOpen(false)}>
                Go to cart
              </Link>
            </div>
          </div>
        </section>
      )}
      <button
        className={`assistant-launcher ${isOpen ? "open" : ""}`}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-label={
          isOpen ? "Close HungerPoint assistant" : "Open HungerPoint assistant"
        }
      >
        <span aria-hidden="true">✦</span>
        {isOpen ? "Close" : "Ask AI"}
      </button>
    </div>
  );
};

export default Assistant;
