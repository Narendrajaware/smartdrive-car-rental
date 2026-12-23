import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { chatWithAI, type AIRecommendedCar } from "../services/api";
import { CarPhoto } from "./CarPhoto";
import { money } from "./common";

type ChatMessage = {
  id: number;
  role: "assistant" | "user";
  content: string;
  recommendations?: AIRecommendedCar[];
};

function formatVehicleType(value: string | null) {
  return value ? value.replace("-", " ") : "Type not listed";
}

export function AIChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 0,
      role: "assistant",
      content:
        "Hi! Tell me your budget per day, how many people are travelling, the kind of vehicle you prefer, and what your trip looks like.",
    },
  ]);
  const messageId = useRef(0);
  const latestMessage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    latestMessage.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, sending, open]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = input.trim();
    if (!message || sending) return;

    const history = messages
      .filter((item) => item.role === "user")
      .map((item) => item.content)
      .slice(-6);
    const userMessage: ChatMessage = {
      id: ++messageId.current,
      role: "user",
      content: message,
    };
    setInput("");
    setError("");
    setSending(true);
    setMessages((items) => [...items, userMessage]);

    try {
      const response = await chatWithAI(message, history);
      const assistantMessage: ChatMessage = {
        id: ++messageId.current,
        role: "assistant",
        content: response.reply,
        recommendations: response.recommendations,
      };
      setMessages((items) => [
        ...items,
        assistantMessage,
      ]);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "The AI assistant could not respond.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {open && (
        <section className="ai-chat-panel" role="dialog" aria-modal="false" aria-label="SmartDrive AI car assistant">
          <header className="ai-chat-header">
            <span className="ai-chat-avatar"><Bot size={19} /></span>
            <div><strong>SmartDrive AI</strong><small>Vehicle recommendations</small></div>
            <button type="button" className="ai-chat-close" onClick={() => setOpen(false)} aria-label="Close chat"><X size={19} /></button>
          </header>

          <div className="ai-chat-messages" aria-live="polite">
            {messages.map((message) => (
              <article className={`ai-chat-message ${message.role}`} key={message.id}>
                <p>{message.content}</p>
                {message.recommendations?.map((car) => (
                  <div className="ai-car-result" key={car.id}>
                    <div className="ai-car-image"><CarPhoto car={car} /></div>
                    <div className="ai-car-details">
                      <strong>{car.brand} {car.model}</strong>
                      <span>
                        {car.seating_capacity
                          ? `${car.seating_capacity} seats`
                          : "Seating not listed"}{" "}
                        · {formatVehicleType(car.vehicle_type)}
                      </span>
                      <span className="ai-car-price">{money(car.price_per_day)} / day</span>
                      <span className="ai-car-availability">Marked available</span>
                    </div>
                  </div>
                ))}
              </article>
            ))}
            {sending && <p className="ai-chat-typing" role="status">Checking the current fleet…</p>}
            <div ref={latestMessage} />
          </div>

          {error && <p className="ai-chat-error" role="alert">{error}</p>}
          <form className="ai-chat-form" onSubmit={(event) => void submit(event)}>
            <label className="sr-only" htmlFor="ai-chat-input">Describe your trip</label>
            <input
              id="ai-chat-input"
              maxLength={1000}
              placeholder="e.g. 6 people, under ₹4,000/day..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={sending}
            />
            <button type="submit" disabled={sending || !input.trim()} aria-label="Send message"><Send size={17} /></button>
          </form>
          <p className="ai-chat-footnote"><Sparkles size={12} /> Recommendations use current fleet records</p>
        </section>
      )}
      <button
        className={`ai-chat-launcher${open ? " is-open" : ""}`}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close AI car assistant" : "Open AI car assistant"}
        aria-expanded={open}
      >
        {open ? <X size={21} /> : <><MessageCircle size={20} /><span>Ask SmartDrive AI</span></>}
      </button>
    </>
  );
}
