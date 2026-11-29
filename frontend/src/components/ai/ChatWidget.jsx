import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { getAiStatus, sendChat } from '../../api/aiApi';
import { getErrorMessage } from '../../api/axiosClient';

const MAX_LENGTH = 1000;
const MAX_HISTORY = 10; // only the latest turns are sent to the server
const SUGGESTIONS = [
  'Is there a room for 2 next weekend?',
  'Which vegetarian dishes do you serve?',
  'What is the cancellation policy?',
  'How do I order food to my room?',
];
const WELCOME = {
  role: 'assistant',
  content: 'Hello! I can answer questions about our rooms, menu, facilities, and policies, and check room availability for your dates.',
};

/**
 * The hotel assistant: a chat button in the corner of every customer page.
 * Messages are shown as plain text (never as HTML), so a reply cannot inject code into the page.
 */
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [configured, setConfigured] = useState(null); // null = not checked yet
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const buttonRef = useRef(null);

  // Allow other parts of the site to open the assistant.
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('open-hotel-assistant', handler);
    return () => window.removeEventListener('open-hotel-assistant', handler);
  }, []);

  // Check once whether the AI is set up, the first time the panel opens.
  useEffect(() => {
    if (open && configured === null) {
      getAiStatus().then((s) => setConfigured(s.configured)).catch(() => setConfigured(false));
    }
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open, configured]);

  // Keep the newest message in view.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  async function send(text) {
    const content = text.trim();
    if (!content || sending) return;
    if (content.length > MAX_LENGTH) {
      setNotice(`Please keep your message under ${MAX_LENGTH} characters.`);
      return;
    }
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setNotice('');
    setSending(true);
    try {
      // The welcome message is only for display; the conversation sent must start with the guest.
      const history = next.filter((m) => m !== WELCOME).slice(-MAX_HISTORY);
      const result = await sendChat(history);
      setMessages((current) => [...current, { role: 'assistant', content: result.reply, checked: result.checkedAvailability }]);
    } catch (error) {
      setNotice(getErrorMessage(error));
      if (error.response?.data?.code === 'AI_NOT_CONFIGURED') setConfigured(false);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-ink/30 hover:bg-ink-soft"
        >
          <MessageCircle className="h-5 w-5 text-marigold" aria-hidden="true" />
          Ask the hotel
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Hotel assistant"
          onKeyDown={(e) => e.key === 'Escape' && close()}
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[80vh] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-2xl shadow-ink/30 sm:inset-x-auto sm:right-5 sm:w-96"
        >
          <header className="flex items-center justify-between bg-ink px-4 py-3 text-white">
            <div>
              <h2 className="text-lg">Hotel assistant</h2>
              <p className="text-xs text-white/70">AI answers can be wrong. Bookings and orders are made only on the website.</p>
            </div>
            <button type="button" onClick={close} className="rounded-full p-1 hover:bg-white/10" aria-label="Close assistant">
              <X className="h-5 w-5" />
            </button>
          </header>

          <ol ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((m, i) => (
              <li key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] whitespace-pre-line rounded-lg px-3 py-2 text-sm ${m.role === 'user' ? 'bg-ink text-white' : 'bg-mist text-ink'}`}>
                  <span className="sr-only">{m.role === 'user' ? 'You said: ' : 'Assistant said: '}</span>
                  {m.content}
                  {m.checked && <span className="mt-1 block text-[11px] text-muted">Checked live availability. Rooms are held only when you book.</span>}
                </div>
              </li>
            ))}
            {sending && (
              <li className="flex justify-start" aria-label="The assistant is typing">
                <div className="flex gap-1 rounded-lg bg-mist px-3 py-3">
                  {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d * 150}ms` }} />)}
                </div>
              </li>
            )}
          </ol>

          {configured === false && (
            <p className="mx-4 mb-2 rounded-md bg-marigold/10 p-3 text-xs">
              The AI assistant is switched off at the moment. You can still browse rooms and the menu, or call the front desk.
            </p>
          )}
          {notice && <p role="alert" className="mx-4 mb-2 rounded-md bg-chili/5 p-3 text-xs text-chili">{notice}</p>}

          {messages.length === 1 && configured !== false && (
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-ink">{s}</button>
              ))}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2 border-t border-line p-3">
            <label htmlFor="chat-input" className="sr-only">Your question</label>
            <textarea
              id="chat-input"
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={MAX_LENGTH}
              disabled={configured === false}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
              placeholder={configured === false ? 'Assistant unavailable' : 'Ask about rooms, food, or policies'}
              className="field max-h-32 resize-none"
            />
            <button type="submit" disabled={sending || !input.trim() || configured === false} className="btn btn-dark shrink-0 px-3" aria-label="Send">
              <Send className="h-4 w-4" />
            </button>
          </form>
          {input.length > MAX_LENGTH - 100 && <p className="px-3 pb-2 text-right text-[11px] text-muted">{input.length}/{MAX_LENGTH}</p>}
        </section>
      )}
    </>
  );
}
