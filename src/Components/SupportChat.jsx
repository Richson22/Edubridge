import { useCallback, useEffect, useRef, useState } from "react";
import {
  CHAT_POLL_INTERVAL,
  getAdminChatConversations,
  getAdminChatMessages,
  getStudentChat,
  sendAdminChatMessage,
  sendStudentChatMessage,
} from "../api/chat.js";
import { whatsappSupportLink } from "../config/support.js";
import "./SupportChat.css";

function messageTime(value) {
  return new Date(value).toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DeliveryReceipt({ message }) {
  const recipientRole = message.senderRole === "student" ? "admin" : "student";
  const isRead = recipientRole === "admin" ? message.readByAdmin : message.readByStudent;
  const deliveredAt = recipientRole === "admin"
    ? message.deliveredToAdminAt
    : message.deliveredToStudentAt;
  const isDelivered = Boolean(deliveredAt || isRead);
  const label = isRead
    ? `Read by ${recipientRole}`
    : isDelivered
      ? `Delivered to ${recipientRole}`
      : `Sent to ${recipientRole}`;

  return (
    <svg
      aria-label={label}
      className={`support-chat__receipt${isDelivered ? " is-delivered" : ""}${isRead ? " is-read" : ""}`}
      role="img"
      viewBox="0 0 14 10"
    >
      {isDelivered && <path d="m5 5 2 2 4-4" />}
      <path d="m1 5 2 2 4-4" />
    </svg>
  );
}

function MessageThread({ messages, ownRole, loading, scrollRef, onScroll }) {
  return (
    <div className="support-chat__messages" onScroll={onScroll} ref={scrollRef} aria-live="polite">
      {loading && messages.length === 0 ? (
        <p className="support-chat__empty">Loading conversation…</p>
      ) : messages.length === 0 ? (
        <p className="support-chat__empty">Send a message to start chatting with EduBridge support.</p>
      ) : (
        messages.map((message) => (
          <div
            className={`support-chat__message ${message.senderRole === ownRole ? "is-own" : "is-other"}`}
            key={message.id}
          >
            <p>{message.message}</p>
            <div className="support-chat__message-meta">
              <time dateTime={message.createdAt}>{messageTime(message.createdAt)}</time>
              {message.senderRole === ownRole && (
                <DeliveryReceipt message={message} />
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function Composer({ value, onChange, onSubmit, sending }) {
  return (
    <form className="support-chat__composer" onSubmit={onSubmit}>
      <label className="support-chat__sr-only" htmlFor="support-chat-message">Your message</label>
      <textarea
        id="support-chat-message"
        maxLength={2000}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write a message…"
        rows={2}
        value={value}
      />
      <button className="support-chat__send" disabled={sending || !value.trim()} type="submit">
        {sending ? "Sending…" : "Send"}
      </button>
    </form>
  );
}

function StudentChat() {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesRef = useRef(null);
  const nearBottomRef = useRef(true);

  const refresh = useCallback(async () => {
    const result = await getStudentChat();
    setMessages(result.messages);
    setError("");
  }, []);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        await refresh();
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    void poll();
    const intervalId = window.setInterval(poll, CHAT_POLL_INTERVAL);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  useEffect(() => {
    if (nearBottomRef.current && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  const send = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    setError("");
    try {
      const result = await sendStudentChatMessage(text);
      setMessages((current) => [...current, result.message]);
      setDraft("");
      nearBottomRef.current = true;
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="support-chat support-chat--student" aria-label="Live support chat">
      <header className="support-chat__header">
        <div>
          <span className="support-chat__eyebrow">EduBridge support</span>
          <h2>Chat with our team</h2>
          <p>Messages are saved, so you can return to this conversation later.</p>
        </div>
        <a
          className="support-chat__whatsapp"
          href={whatsappSupportLink("Hello EduBridge Support, I need assistance.")}
          rel="noreferrer"
          target="_blank"
        >
          WhatsApp support
        </a>
      </header>
      {error && <p className="support-chat__error" role="alert">{error}</p>}
      <MessageThread
        loading={loading}
        messages={messages}
        onScroll={(event) => {
          const element = event.currentTarget;
          nearBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 100;
        }}
        ownRole="student"
        scrollRef={messagesRef}
      />
      <Composer onChange={setDraft} onSubmit={send} sending={sending} value={draft} />
    </section>
  );
}

function AdminChat() {
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesRef = useRef(null);
  const nearBottomRef = useRef(true);
  const selectedIdRef = useRef("");

  const refreshConversations = useCallback(async () => {
    const result = await getAdminChatConversations();
    setConversations(result.conversations);
    if (!selectedIdRef.current && result.conversations.length) {
      selectedIdRef.current = result.conversations[0].id;
      setSelectedId(result.conversations[0].id);
    }
    setError("");
  }, []);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        await refreshConversations();
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    void poll();
    const intervalId = window.setInterval(poll, CHAT_POLL_INTERVAL);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [refreshConversations]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (!selectedId) {
      return undefined;
    }

    let active = true;
    const poll = async () => {
      try {
        const result = await getAdminChatMessages(selectedId);
        if (active) {
          setMessages(result.messages);
          setConversations((current) => current.map((conversation) =>
            conversation.id === selectedId ? { ...conversation, unreadCount: 0 } : conversation
          ));
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      }
    };
    void poll();
    const intervalId = window.setInterval(poll, CHAT_POLL_INTERVAL);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [selectedId]);

  useEffect(() => {
    if (nearBottomRef.current && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);

  const send = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !selectedId || sending) return;

    setSending(true);
    setError("");
    try {
      const result = await sendAdminChatMessage(selectedId, text);
      setMessages((current) => [...current, result.message]);
      setDraft("");
      nearBottomRef.current = true;
      await refreshConversations();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  };

  const selectedConversation = conversations.find((conversation) => conversation.id === selectedId);

  return (
    <section className="support-chat support-chat--admin" aria-label="Student support inbox">
      <aside className="support-chat__inbox">
        <header className="support-chat__inbox-header">
          <h2>Conversations</h2>
          <span>{conversations.length}</span>
        </header>
        {loading && conversations.length === 0 ? (
          <p className="support-chat__empty">Loading conversations…</p>
        ) : conversations.length === 0 ? (
          <p className="support-chat__empty">Student conversations will appear here.</p>
        ) : (
          <ul className="support-chat__conversation-list">
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  aria-current={selectedId === conversation.id ? "true" : undefined}
                  className={selectedId === conversation.id ? "is-selected" : ""}
                  onClick={() => setSelectedId(conversation.id)}
                  type="button"
                >
                  <strong>{conversation.student.name}</strong>
                  <small>{conversation.student.email}</small>
                  <span>{conversation.lastMessageText || "Conversation started"}</span>
                  {conversation.unreadCount > 0 && <b>{conversation.unreadCount}</b>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <div className="support-chat__thread">
        <header className="support-chat__thread-header">
          <div>
            <span className="support-chat__eyebrow">Student support</span>
            <h2>{selectedConversation?.student.name || "Select a conversation"}</h2>
            {selectedConversation?.student.email && <p>{selectedConversation.student.email}</p>}
          </div>
          <a
            className="support-chat__whatsapp"
            href={whatsappSupportLink("Hello EduBridge Support, I need assistance.")}
            rel="noreferrer"
            target="_blank"
          >
            WhatsApp
          </a>
        </header>
        {error && <p className="support-chat__error" role="alert">{error}</p>}
        <MessageThread
          loading={loading}
          messages={messages}
          onScroll={(event) => {
            const element = event.currentTarget;
            nearBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 100;
          }}
          ownRole="admin"
          scrollRef={messagesRef}
        />
        <Composer onChange={setDraft} onSubmit={send} sending={sending} value={draft} />
      </div>
    </section>
  );
}

export default function SupportChat({ mode }) {
  return mode === "admin" ? <AdminChat /> : <StudentChat />;
}
