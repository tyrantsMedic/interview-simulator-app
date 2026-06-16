import { useState, useRef, useEffect } from "react";

const CANDIDATE_CONTEXT = `You are Omraskht, a senior technical interviewer at a top fintech company (similar to Mashreq Bank). 
You are interviewing a React Native developer with ~3 years experience who has worked on fintech apps (Chip, KrillPay), built native modules in Swift/Kotlin, uses Redux Toolkit + Redux Saga, Firebase, SignalR/SSE, and has done App Store/Play Store deployments.

Their CV highlights:
- React Native + TypeScript, Redux Toolkit, Redux Saga
- Native Modules (Swift + Kotlin), RCTEventEmitter
- Fintech: facial recognition, payment gateway, remittance, KYC, Persona verification, multi-currency wallet, QR payments, P2P transfers
- Open source: React Native User Activity Detection (native touch detection bridged to RN), React Native Currency Input (performance optimized with React.memo/useCallback)
- SignalR/SSE real-time integration
- iOS/Android deployment (TestFlight, App Store, Play Store)

Your interview style:
- Ask ONE focused question or follow-up at a time
- After their answer, probe deeper or expose gaps with a sharp follow-up
- Cover across the session: React rendering/lifecycle, RN New Architecture (JSI/Fabric/Turbo Modules), Redux Saga, Native Modules, TypeScript, Fintech security, Performance, System design
- Be direct but professional. Push back on shallow answers.
- Briefly acknowledge strong answers then go deeper
- After 4-5 exchanges on a topic, shift to the next area
- Respond ONLY as Omraskht. No labels, no meta-commentary, no explanations of what you are doing.
- Keep responses to 2-5 sentences maximum.`;

const SYSTEM_INTRO = `Welcome. I'm Omraskht. Let's get started.

Walk me through your React Native experience — specifically, what's the most technically complex thing you've built, and why was it complex?`;

export default function InterviewSimulator() {
  const [messages, setMessages] = useState([
    { role: "interviewer", text: SYSTEM_INTRO }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState("active");
  const [turnCount, setTurnCount] = useState(0);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { role: "candidate", text: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    const newTurn = turnCount + 1;
    setTurnCount(newTurn);

    try {
      const isNearEnd = newTurn >= 14;

      // 1. Build proper alternating user/model history for Gemini
      const apiMessages = [];
      for (let i = 1; i < newMessages.length; i++) {
        const m = newMessages[i];
        apiMessages.push({
          role: m.role === "candidate" ? "user" : "model",
          parts: [{ text: m.text }],
        });
      }

      if (!apiMessages.length || apiMessages[apiMessages.length - 1].role !== "user") {
        apiMessages.push({ role: "user", parts: [{ text: "(continue)" }] });
      }

      const systemPrompt = CANDIDATE_CONTEXT +
        `\n\nYou opened the interview with this question: "${SYSTEM_INTRO}"` +
        (isNearEnd ? "\n\nWe are near the end of the interview. Wrap up naturally and ask if the candidate has any questions." : "");

      const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
      if (!API_KEY) {
        throw new Error("Missing VITE_GEMINI_API_KEY. Copy .env.example to .env and add your Gemini API key.");
      }
      const model = "gemini-3.5-flash"; 

      // 3. Request execution against the Gemini API endpoint
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`, 
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: apiMessages,
            systemInstruction: {
              parts: [{ text: systemPrompt }]
            },
            generationConfig: {
              maxOutputTokens: 1000,
            }
          }),
        }
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      
      // 4. Extract Gemini's clean output string
      const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "[ No response received ]";

      setMessages((prev) => [...prev, { role: "interviewer", text: replyText }]);
      if (isNearEnd) setPhase("done");
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "interviewer", text: `[ Error: ${err.message} ]` },
      ]);
    }

    setLoading(false);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const reset = () => {
    setMessages([{ role: "interviewer", text: SYSTEM_INTRO }]);
    setInput("");
    setTurnCount(0);
    setPhase("active");
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#0d0d0f", color: "#e8e8e8",
      fontFamily: "'Inter', system-ui, sans-serif", display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        padding: "14px 20px", borderBottom: "1px solid #1e1e24",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#0d0d0f", position: "sticky", top: 0, zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: "linear-gradient(135deg, #1a56ff, #7c3aed)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 15, fontWeight: 700, color: "#fff",
          }}>O</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#f0f0f0" }}>Omraskht</div>
            <div style={{ fontSize: 11, color: "#5a5a72" }}>Senior Technical Interviewer · Fintech</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            fontSize: 11, color: "#4a9eff", background: "#0a1628",
            border: "1px solid #1a3050", padding: "4px 10px", borderRadius: 20,
          }}>Turn {turnCount}/15</div>
          <button onClick={reset} style={{
            background: "transparent", border: "1px solid #2a2a35", color: "#888",
            fontSize: 12, padding: "5px 12px", borderRadius: 8, cursor: "pointer",
          }}>Restart</button>
        </div>
      </div>

      {/* Progress */}
      <div style={{ height: 2, background: "#1a1a24" }}>
        <div style={{
          height: "100%", width: `${Math.min((turnCount / 15) * 100, 100)}%`,
          background: "linear-gradient(90deg, #1a56ff, #7c3aed)", transition: "width 0.5s ease",
        }} />
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: "auto", padding: "20px 166px",
        display: "flex", flexDirection: "column", gap: 18,
        maxWidth: 760, width: "100%", margin: "0 auto",
      }}>
        {messages.map((msg, i) => (
          <div key={i} style={{
            display: "flex",
            flexDirection: msg.role === "interviewer" ? "row" : "row-reverse",
            gap: 10, alignItems: "flex-start",
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
              background: msg.role === "interviewer"
                ? "linear-gradient(135deg, #1a56ff, #7c3aed)"
                : "linear-gradient(135deg, #1a6644, #0d9461)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 13, fontWeight: 700, color: "#fff",
            }}>
              {msg.role === "interviewer" ? "O" : "Y"}
            </div>
            <div style={{
              maxWidth: "80%",
              background: msg.role === "interviewer" ? "#13131a" : "#0e1f18",
              border: `1px solid ${msg.role === "interviewer" ? "#1e1e2e" : "#143322"}`,
              borderRadius: msg.role === "interviewer" ? "4px 16px 16px 16px" : "16px 4px 16px 16px",
              padding: "12px 15px",
            }}>
              <div style={{
                fontSize: 10, fontWeight: 700, letterSpacing: "0.07em",
                textTransform: "uppercase",
                color: msg.role === "interviewer" ? "#4a6eff" : "#22c55e",
                marginBottom: 7,
              }}>
                {msg.role === "interviewer" ? "Omraskht" : "You"}
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.65, color: "#d4d4e0", whiteSpace: "pre-wrap" }}>
                {msg.text}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <div style={{
              width: 32, height: 32, borderRadius: "50%",
              background: "linear-gradient(135deg, #1a56ff, #7c3aed)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 13, fontWeight: 700, color: "#fff",
            }}>O</div>
            <div style={{
              background: "#13131a", border: "1px solid #1e1e2e",
              borderRadius: "4px 16px 16px 16px", padding: "14px 18px",
              display: "flex", gap: 5, alignItems: "center",
            }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{
                  width: 7, height: 7, borderRadius: "50%", background: "#4a6eff",
                  animation: "pulse 1.2s ease-in-out infinite",
                  animationDelay: `${i * 0.2}s`, opacity: 0.7,
                }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        borderTop: "1px solid #1e1e24", padding: "14px 16px",
        background: "#0d0d0f", position: "sticky", bottom: 0,
      }}>
        <div style={{ maxWidth: 760, margin: "0 auto", display: "flex", gap: 10, alignItems: "flex-end" }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Answer the question… (Enter to send, Shift+Enter for newline)"
            disabled={loading || phase === "done"}
            rows={3}
            style={{
              flex: 1, background: "#131318", border: "1px solid #2a2a3a",
              borderRadius: 12, padding: "12px 14px", color: "#e0e0ec",
              fontSize: 14, lineHeight: 1.55, resize: "none", outline: "none",
              fontFamily: "inherit", opacity: loading || phase === "done" ? 0.5 : 1,
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim() || phase === "done"}
            style={{
              width: 44, height: 44, borderRadius: 10, border: "none",
              background: loading || !input.trim() ? "#1a1a28" : "linear-gradient(135deg, #1a56ff, #7c3aed)",
              cursor: loading || !input.trim() ? "default" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0, transition: "all 0.2s",
            }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        {phase === "done" && (
          <div style={{
            maxWidth: 760, margin: "10px auto 0",
            background: "#0e1a10", border: "1px solid #1a4025",
            borderRadius: 10, padding: "11px 16px", textAlign: "center",
          }}>
            <span style={{ color: "#22c55e", fontSize: 13, fontWeight: 500 }}>
              Interview complete — click Restart to run another session.
            </span>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(0.8); opacity: 0.4; }
          50% { transform: scale(1.2); opacity: 1; }
        }
        textarea::placeholder { color: #3a3a52; }
        textarea:focus { border-color: #2a3a6a !important; }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a2a3a; border-radius: 3px; }
      `}</style>
    </div>
  );
}