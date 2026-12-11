import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  FileCheck2,
  FileText,
  Fingerprint,
  Flag,
  Gauge,
  History,
  Inbox,
  Landmark,
  Layers3,
  LifeBuoy,
  Menu,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TimerReset,
  UserRound,
  X,
  Zap,
} from "lucide-react";

type Role = "user" | "assistant";
type Feedback = "up" | "down" | null;
type CopilotState = "ready" | "working" | "streaming" | "cancelled" | "error" | "degraded";

type Source = {
  id: string;
  title: string;
  type: string;
  detail: string;
};

type Message = {
  id: string;
  role: Role;
  text: string;
  time: string;
  feedback?: Feedback;
  sources?: string[];
  confidence?: number;
  correlationId?: string;
};

type TimelineItem = {
  time: string;
  label: string;
  detail: string;
  tone: "moss" | "rust" | "ink" | "lavender";
};

const sources: Source[] = [
  { id: "PAY-48392", title: "Payment record", type: "Verified record", detail: "Captured 07 Nov 2024 · 09:41 UTC" },
  { id: "LEDGER-2024-11-07", title: "Settlement ledger", type: "Verified record", detail: "No customer debit posted" },
  { id: "WEBHOOK-7F3A", title: "Issuer webhook", type: "Verified record", detail: "Do not honor · retryable" },
];

const timeline: TimelineItem[] = [
  { time: "09:41:02", label: "Payment initiated", detail: "Checkout session created by Aster & Co.", tone: "ink" },
  { time: "09:41:04", label: "Authorization returned", detail: "Issuer approved the authorization hold.", tone: "moss" },
  { time: "09:41:11", label: "Capture requested", detail: "Capture webhook accepted by gateway.", tone: "ink" },
  { time: "09:41:14", label: "Settlement failed", detail: "Issuer response: do_not_honor · retryable.", tone: "rust" },
  { time: "09:46:30", label: "Reconciliation checkpoint", detail: "Waiting for controlled retry window.", tone: "lavender" },
];

const initialMessages: Message[] = [
  {
    id: "assistant-intro",
    role: "assistant",
    text: "I’ve opened the failed settlement for **Aster & Co.** Ask me to trace the payment, explain the failure, or prepare a safe next step. I’ll keep verified records separate from suggestions.",
    time: "10:02",
    sources: ["PAY-48392", "LEDGER-2024-11-07"],
    confidence: 0.87,
    correlationId: "fc-demo-7c91",
  },
];

const suggestedQuestions = [
  "Why did this settlement fail?",
  "Check for a duplicate debit",
  "What is the safest next step?",
];

const wait = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = window.setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    window.clearTimeout(timer);
    reject(new DOMException("Cancelled", "AbortError"));
  }, { once: true });
});

function formatText(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith("**") ? <strong key={index}>{part.slice(2, -2)}</strong> : part);
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [copilotState, setCopilotState] = useState<CopilotState>("ready");
  const [stage, setStage] = useState("Ready when you are");
  const [selectedSource, setSelectedSource] = useState<Source | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approved, setApproved] = useState(false);
  const [activity, setActivity] = useState("Last reviewed 4 minutes ago");
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correction, setCorrection] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const lastAssistant = useMemo(() => [...messages].reverse().find((message) => message.role === "assistant"), [messages]);
  const totalRisk = approved ? "Contained" : "Review required";

  const askCopilot = async (submittedQuestion?: string) => {
    const trimmed = (submittedQuestion ?? question).trim();
    if (!trimmed || copilotState === "working" || copilotState === "streaming") return;

    const controller = new AbortController();
    abortRef.current = controller;
    const userMessage: Message = { id: `user-${Date.now()}`, role: "user", text: trimmed, time: "Now" };
    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    setCopilotState("working");
    setStage("Checking access scope");

    try {
      await wait(620, controller.signal);
      setStage("Retrieving 3 authorized records");
      await wait(760, controller.signal);

      let content: string;
      let responseSources = ["PAY-48392", "LEDGER-2024-11-07", "WEBHOOK-7F3A"];
      let confidence = 0.87;
      let correlationId = `fc-local-${Date.now().toString(36)}`;

      if (degraded) {
        content = "AI is in graceful-degradation mode. The verified payment record is still available: no customer debit was posted, the issuer returned a retryable decline, and the record remains safe to review. Re-enable the provider when you want a generated explanation.";
        confidence = 1;
        responseSources = ["PAY-48392", "LEDGER-2024-11-07"];
        correlationId = "fc-degraded-safe-mode";
      } else {
        const response = await fetch("/api/ai/investigate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: trimmed, context: "FinCore payment PAY-48392 for Aster & Co.; tenant APAC-07; role payments-reviewer" }),
          signal: controller.signal,
        });
        const data = await response.json() as { content?: string; sources?: string[]; confidence?: number; correlationId?: string };
        if (!response.ok || !data.content) throw new Error("The investigation service returned no answer.");
        content = data.content;
        responseSources = data.sources || responseSources;
        confidence = data.confidence || confidence;
        correlationId = data.correlationId || correlationId;
      }

      setStage("Writing an evidence-aware response");
      setCopilotState("streaming");
      const assistantId = `assistant-${Date.now()}`;
      setMessages((current) => [...current, { id: assistantId, role: "assistant", text: "", time: "Now", sources: responseSources, confidence, correlationId }]);
      const words = content.split(" ");
      let streamed = "";
      for (const [index, word] of words.entries()) {
        await wait(index < 8 ? 22 : 15, controller.signal);
        streamed += `${index === 0 ? "" : " "}${word}`;
        setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, text: streamed } : message));
      }
      setCopilotState(degraded ? "degraded" : "ready");
      setStage(degraded ? "Verified records available · AI paused" : "Grounded response ready");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setCopilotState("cancelled");
        setStage("Response cancelled · your records are unchanged");
      } else {
        setCopilotState("error");
        setStage("Could not complete the response · retry when ready");
        setMessages((current) => [...current, { id: `error-${Date.now()}`, role: "assistant", text: "I couldn’t complete that investigation. The payment record and evidence ledger are still available; retry the same question when the provider is healthy.", time: "Now", sources: ["PAY-48392"], confidence: 1, correlationId: `fc-error-${Date.now().toString(36)}` }]);
      }
    } finally {
      abortRef.current = null;
    }
  };

  const cancelResponse = () => abortRef.current?.abort();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void askCopilot();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void askCopilot();
    }
  };

  const submitCorrection = () => {
    if (!correction.trim()) return;
    setCorrectionOpen(false);
    setCorrection("");
    setActivity("Correction captured just now · queued for review");
  };

  const approveAction = () => {
    setApproved(true);
    setApprovalOpen(false);
    setActivity("Reconciliation retry approved by S. Khare just now");
  };

  const stateLabel = {
    ready: "AI online",
    working: "Working",
    streaming: "Streaming",
    cancelled: "Cancelled",
    error: "Needs retry",
    degraded: "Degraded mode",
  }[copilotState];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "is-open" : "is-collapsed"}`}>
        <div className="brand-row">
          <div className="brand-stamp">FC</div>
          {sidebarOpen && <div className="brand-lockup"><span>FinCore</span><small>OPS CONSOLE</small></div>}
          <button className="icon-button sidebar-toggle" aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"} onClick={() => setSidebarOpen((open) => !open)}>
            {sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
          </button>
        </div>

        {sidebarOpen && <div className="workspace-switcher"><div><span className="micro-label">Workspace</span><strong>APAC settlement desk</strong></div><ChevronDown size={15} /></div>}

        <nav className="primary-nav" aria-label="Primary navigation">
          <span className="nav-label">Operations</span>
          <button className="nav-item active"><Activity size={17} /><span>Overview</span><em>4</em></button>
          <button className="nav-item"><Inbox size={17} /><span>Payment queue</span><em>12</em></button>
          <button className="nav-item"><Flag size={17} /><span>Risk signals</span></button>
          <button className="nav-item"><Landmark size={17} /><span>Reconciliation</span></button>
          <span className="nav-label nav-label-spaced">Intelligence</span>
          <button className="nav-item"><Bot size={17} /><span>AI investigations</span><em className="nav-live">LIVE</em></button>
          <button className="nav-item"><FileCheck2 size={17} /><span>Evidence library</span></button>
          <button className="nav-item"><History size={17} /><span>Audit history</span></button>
        </nav>

        {sidebarOpen && <div className="sidebar-bottom"><div className="support-card"><div className="support-icon"><LifeBuoy size={17} /></div><div><strong>Need a second pair of eyes?</strong><p>Open a review thread with Risk Ops.</p></div><ChevronRight size={15} /></div><div className="operator-row"><div className="avatar small-avatar">SK</div><div><strong>Shobhit Khare</strong><small>Payments reviewer</small></div><MoreHorizontal size={17} /></div></div>}
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={18} /></button><div><span className="eyebrow">Operations / Investigation</span><h1>Payment operations</h1></div></div>
          <div className="topbar-right"><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><span className="notification-dot" /></button><div className="topbar-divider" /><div className="avatar">SK</div><div className="operator-name"><strong>Shobhit Khare</strong><span>Review role · APAC-07</span></div><ChevronDown size={15} className="muted-icon" /></div>
        </header>

        <div className="page-content">
          <section className="page-intro"><div><p className="eyebrow rust-text">Thursday, 07 November 2024 <span className="status-dot moss" /> All systems nominal</p><h2>Trace the payment, then decide.</h2><p className="intro-copy">A focused view of what changed, what is verified, and what needs your approval.</p></div><div className="intro-actions"><button className="secondary-button"><Plus size={15} /> New investigation</button><button className="icon-button bordered"><MoreHorizontal size={18} /></button></div></section>

          <section className="metrics-grid" aria-label="Operations metrics">
            <article className="metric-card"><div className="metric-head"><span>Success rate</span><span className="metric-icon moss-bg"><ArrowUpRight size={15} /></span></div><strong>98.6<span>%</span></strong><p><span className="positive">+1.8%</span> vs. previous 24h</p><div className="sparkline moss-line"><i /><i /><i /><i /><i /><i /><i /><i /></div></article>
            <article className="metric-card"><div className="metric-head"><span>Flagged today</span><span className="metric-icon rust-bg"><Flag size={14} /></span></div><strong>12</strong><p><span className="negative">+3 cases</span> need review</p><div className="metric-progress"><span style={{ width: "38%" }} /></div><small>38% of daily review limit</small></article>
            <article className="metric-card"><div className="metric-head"><span>Avg. response time</span><span className="metric-icon lavender-bg"><Clock3 size={14} /></span></div><strong>42<span>s</span></strong><p><span className="positive">−8s</span> from last week</p><div className="sparkline lavender-line"><i /><i /><i /><i /><i /><i /><i /><i /></div></article>
            <article className="metric-card"><div className="metric-head"><span>AI groundedness</span><span className="metric-icon ink-bg"><ShieldCheck size={14} /></span></div><strong>0.87</strong><p><span className="ink-text">High confidence</span> · 3 sources</p><div className="confidence-bar"><span style={{ width: "87%" }} /></div><small>Evidence coverage this session</small></article>
          </section>

          <section className="workspace-grid">
            <div className="investigation-column">
              <article className="panel payment-panel">
                <div className="panel-header"><div><span className="eyebrow">Active investigation</span><h3>Settlement failed</h3></div><span className="review-badge"><span className="status-dot rust" /> Review required</span></div>
                <div className="payment-hero"><div className="merchant-mark">A<span>&</span></div><div className="merchant-details"><strong>Aster & Co.</strong><span>PAY-48392 · Checkout capture</span></div><div className="amount-block"><strong>$2,480.00</strong><span>USD · 07 Nov, 09:41 UTC</span></div></div>
                <div className="payment-meta"><div><span>Customer</span><strong>Northstar Design LLC</strong></div><div><span>Payment method</span><strong>Visa ···· 0428</strong></div><div><span>Settlement window</span><strong>09:41 — 09:51 UTC</strong></div><div><span>Tenant scope</span><strong>APAC-07 · payments-reviewer</strong></div></div>
                <div className="panel-subhead"><div><span className="eyebrow">Event timeline</span><h4>What happened</h4></div><button className="text-button">View raw events <ChevronRight size={14} /></button></div>
                <div className="timeline">{timeline.map((item) => <div className="timeline-row" key={item.time}><span className={`timeline-dot ${item.tone}`} /><span className="timeline-time">{item.time}</span><div className="timeline-copy"><strong>{item.label}</strong><span>{item.detail}</span></div><ChevronRight size={14} className="timeline-chevron" /></div>)}</div>
              </article>

              <article className="panel evidence-panel">
                <div className="panel-header compact"><div><span className="eyebrow">Grounding ledger</span><h3>Evidence attached to this case</h3></div><span className="verified-pill"><ShieldCheck size={14} /> 3 verified records</span></div>
                <div className="source-list">{sources.map((source) => <button className={`source-row ${selectedSource?.id === source.id ? "selected" : ""}`} key={source.id} onClick={() => setSelectedSource(source)}><span className="source-file"><FileText size={16} /></span><span className="source-copy"><strong>{source.title}</strong><small>{source.id} · {source.detail}</small></span><span className="source-kind">{source.type}</span><ChevronRight size={15} /></button>)}</div>
                {selectedSource && <div className="evidence-detail"><div><span className="micro-label">Selected evidence</span><strong>{selectedSource.id}</strong><p>{selectedSource.detail}. Access is scoped to tenant APAC-07 and role payments-reviewer.</p></div><button className="icon-button" aria-label="Close evidence detail" onClick={() => setSelectedSource(null)}><X size={15} /></button></div>}
              </article>

              <div className="bottom-grid"><article className="mini-panel"><div className="mini-panel-head"><span className="eyebrow">Queue health</span><Gauge size={17} className="muted-icon" /></div><strong>14 <small>open reviews</small></strong><div className="queue-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div><p>4 assigned to you · next SLA in 18m</p></article><article className="mini-panel"><div className="mini-panel-head"><span className="eyebrow">Audit posture</span><Fingerprint size={17} className="muted-icon" /></div><strong>Clean <small>0 policy gaps</small></strong><div className="audit-status"><span><Check size={12} /> tenant isolation</span><span><Check size={12} /> approvals logged</span></div><p>Last policy scan · 10:00 UTC</p></article></div>
            </div>

            <aside className="copilot-panel">
              <div className="copilot-header"><div className="copilot-title"><div className="copilot-mark"><Sparkles size={17} /></div><div><div className="copilot-name"><h3>FinCore copilot</h3><button className={`ai-status ${degraded ? "degraded" : ""}`} onClick={() => setDegraded((value) => !value)}><span className="status-dot" /> {degraded ? "Degraded mode" : "AI online"}</button></div><span>Evidence-aware · v0.9.4 · Prompt 12</span></div></div><button className="icon-button"><MoreHorizontal size={18} /></button></div>
              <div className="copilot-case"><span className="micro-label">Investigating</span><div><strong>PAY-48392</strong><span>Aster & Co. · $2,480.00</span></div><span className="case-state"><span className="status-dot rust" /> Failed</span></div>
              <div className="conversation" aria-live="polite">
                {messages.map((message) => <div className={`message ${message.role === "user" ? "user-message" : "assistant-message"}`} key={message.id}>{message.role === "assistant" && <div className="message-avatar"><Bot size={14} /></div>}<div className="message-body"><div className="message-meta"><span>{message.role === "assistant" ? "FinCore copilot" : "You"}</span><time>{message.time}</time></div><p>{formatText(message.text)}{message.id === lastAssistant?.id && copilotState === "streaming" && <span className="stream-caret" />}</p>{message.role === "assistant" && message.text && <><div className="generated-label"><Sparkles size={11} /> AI suggestion · not a verified fact</div>{message.sources && <div className="message-sources"><span className="micro-label">Sources</span>{message.sources.map((sourceId) => <button key={sourceId} onClick={() => setSelectedSource(sources.find((source) => source.id === sourceId) || null)}>{sourceId}</button>)}</div>}<div className="message-footer"><span className="confidence"><span className="confidence-dot" /> {Math.round((message.confidence || 0) * 100)}% grounded</span><span className="correlation"><Copy size={11} /> {message.correlationId}</span>{message.id === lastAssistant?.id && <div className="feedback-actions"><button className={message.feedback === "up" ? "selected" : ""} aria-label="Helpful response" onClick={() => setMessages((current) => current.map((item) => item.id === message.id ? { ...item, feedback: "up" } : item))}><ThumbsUp size={13} /></button><button className={message.feedback === "down" ? "selected" : ""} aria-label="Needs correction" onClick={() => { setCorrectionOpen(true); setMessages((current) => current.map((item) => item.id === message.id ? { ...item, feedback: "down" } : item)); }}><ThumbsDown size={13} /></button></div>}</div></>}</div></div>)}
                {copilotState === "working" && <div className="working-state"><div className="message-avatar"><Bot size={14} /></div><div className="working-card"><div className="thinking-dots"><i /><i /><i /></div><strong>{stage}</strong><span>Checking only records you are authorized to see</span></div></div>}
              </div>

              <div className="copilot-bottom">
                {copilotState === "error" && <div className="copilot-alert error-alert"><AlertCircle size={15} /><span>{stage}</span><button className="text-button" onClick={() => void askCopilot(messages.filter((message) => message.role === "user").at(-1)?.text)}>Retry</button></div>}
                {copilotState === "cancelled" && <div className="copilot-alert cancelled-alert"><Pause size={14} /><span>{stage}</span><button className="text-button" onClick={() => void askCopilot(messages.filter((message) => message.role === "user").at(-1)?.text)}>Resume</button></div>}
                {correctionOpen && <div className="correction-box"><div className="correction-head"><strong>What should we correct?</strong><button className="icon-button" onClick={() => setCorrectionOpen(false)}><X size={14} /></button></div><textarea value={correction} onChange={(event) => setCorrection(event.target.value)} placeholder="Point to the missing or incorrect detail…" rows={3} /><button className="primary-button small" onClick={submitCorrection}>Send correction <Send size={13} /></button></div>}
                <div className="prompt-chips">{suggestedQuestions.map((item) => <button key={item} onClick={() => void askCopilot(item)} disabled={copilotState === "working" || copilotState === "streaming"}>{item}</button>)}</div>
                <form className="composer" onSubmit={handleSubmit}><textarea value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={handleKeyDown} placeholder={degraded ? "AI paused — ask to search verified records…" : "Ask about this payment…"} rows={2} disabled={copilotState === "working" || copilotState === "streaming"} /><div className="composer-actions"><span><span className="shortcut">↵</span> to send · <span className="shortcut">⇧ ↵</span> new line</span>{copilotState === "working" || copilotState === "streaming" ? <button type="button" className="cancel-button" onClick={cancelResponse}><X size={14} /> Cancel</button> : <button type="submit" className="send-button" disabled={!question.trim()}><Send size={15} /></button>}</div></form>
                <div className="copilot-status"><span><span className={`status-dot ${copilotState === "error" ? "rust" : degraded ? "amber" : "moss"}`} /> {stage}</span><span><ShieldCheck size={12} /> PII redaction on</span></div>
              </div>
            </aside>
          </section>

          <section className="approval-section"><div className="approval-copy"><div className="approval-icon"><Zap size={17} /></div><div><span className="eyebrow">Suggested next step · approval required</span><h3>{approved ? "Retry action approved and logged" : "Retry settlement once issuer window clears"}</h3><p>{approved ? "The proposal is now in the controlled retry queue. No duplicate debit or compensating reversal was created." : "The evidence indicates a retry is safer than a reversal. This action is idempotent and will not create a second debit."}</p></div></div><div className="approval-actions">{approved ? <span className="approved-pill"><Check size={14} /> Approved by S. Khare</span> : <><button className="secondary-button" onClick={() => setApprovalOpen((open) => !open)}><FileCheck2 size={15} /> Review action</button><span className="approval-note"><ShieldCheck size={12} /> Audit event will be recorded</span></>}</div>{approvalOpen && !approved && <div className="approval-review"><div><span className="micro-label">Proposed action</span><strong>Retry settlement for PAY-48392</strong><p>One retry · idempotency key <code>pay-48392-settle-1</code> · no account debit</p></div><div className="approval-review-actions"><button className="text-button" onClick={() => setApprovalOpen(false)}>Not now</button><button className="primary-button" onClick={approveAction}><Check size={14} /> Approve retry</button></div></div>}</section>

          <footer className="page-footer"><span><span className="status-dot moss" /> {totalRisk} · {activity}</span><span>Correlation: <strong>fc-demo-7c91</strong> · <button className="text-button">Open audit log <ChevronRight size={13} /></button></span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
