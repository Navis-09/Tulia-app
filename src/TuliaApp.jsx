import React, { useState, useEffect, useRef } from "react";
import {
  HeartHandshake,
  Phone,
  MessageCircle,
  Wind,
  Eye,
  ShieldCheck,
  Send,
  AlertTriangle,
  X,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Info,
} from "lucide-react";

const CRISIS_HELPLINES = [
  {
    name: "Kenya Red Cross Toll-Free",
    number: "1199",
    tel: "tel:1199",
    desc: "24/7 free psychosocial & emergency support in Kenya",
  },
  {
    name: "Befrienders Kenya",
    number: "+254 722 178 177",
    tel: "tel:+254722178177",
    desc: "Confidential emotional & suicide prevention helpline",
  },
  {
    name: "Niskize Counselling Helpline",
    number: "0900 620 800",
    tel: "tel:0900620800",
    desc: "24-hour tele-counselling support",
  },
  {
    name: "Kenya Police / Ambulance Emergency",
    number: "999 / 112",
    tel: "tel:999",
    desc: "Immediate physical danger or medical emergency",
  },
];

const CRISIS_REGEX =
  /\b(suicide|suicidal|kill myself|end my life|end it all|self[- ]?harm|hurt myself|want to die|better off dead|no reason to live|kujiua|nataka kufa)\b/i;

export default function TuliaApp() {
  const [activeTab, setActiveTab] = useState("chat");
  const [showHelpModal, setShowHelpModal] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: "bot",
      text: "Hi, I’m Tulia. I’m an AI wellness companion here to help you slow down, breathe, and work through stress one gentle step at a time. How are you feeling right now?",
      crisis: false,
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Box Breathing state
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState("Ready");
  const [breathSeconds, setBreathSeconds] = useState(4);
  const [breathCycles, setBreathCycles] = useState(0);

  // 5-4-3-2-1 Grounding state
  const [groundingStep, setGroundingStep] = useState(0);
  const [groundingInputs, setGroundingInputs] = useState(["", "", "", "", ""]);

  // Personal Safety Plan state (saved in browser localStorage)
  const [safetyPlan, setSafetyPlan] = useState(() => {
    try {
      const saved = localStorage.getItem("tulia_safety_plan");
      return saved
        ? JSON.parse(saved)
        : {
            warningSigns: "",
            copingStrategies: "",
            trustedContacts: "",
            safeEnvironment: "",
            reasonsToKeepGoing: "",
          };
    } catch {
      return {
        warningSigns: "",
        copingStrategies: "",
        trustedContacts: "",
        safeEnvironment: "",
        reasonsToKeepGoing: "",
      };
    }
  });
  const [planSavedNotice, setPlanSavedNotice] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Box breathing timer effect
  useEffect(() => {
    if (!breathingActive) {
      setBreathPhase("Ready");
      setBreathSeconds(4);
      return;
    }

    const phases = ["Inhale", "Hold", "Exhale", "Hold"];
    let phaseIdx = 0;
    let sec = 4;
    setBreathPhase(phases[0]);
    setBreathSeconds(4);

    const interval = setInterval(() => {
      sec -= 1;
      if (sec <= 0) {
        phaseIdx = (phaseIdx + 1) % 4;
        if (phaseIdx === 0) {
          setBreathCycles((c) => c + 1);
        }
        sec = 4;
        setBreathPhase(phases[phaseIdx]);
      }
      setBreathSeconds(sec);
    }, 1000);

    return () => clearInterval(interval);
  }, [breathingActive]);

  const handleSendMessage = async (customText) => {
    const textToSend = (customText ?? inputText).trim();
    if (!textToSend || isLoading) return;

    const userMsg = {
      id: Date.now(),
      sender: "user",
      text: textToSend,
      crisis: false,
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInputText("");

    // Layer 1: Immediate client-side crisis detection
    if (CRISIS_REGEX.test(textToSend)) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: "bot",
          crisis: true,
          text: "I hear how much pain you are carrying right now, and you don't have to face this alone. Because I am an AI, I want to make sure you connect with a real person who can support you safely right now.",
        },
      ]);
      return;
    }

    // Layer 2: Call secure backend /api/chat
    setIsLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedHistory,
          latestMessage: textToSend,
        }),
      });

      const data = await response.json();

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          sender: "bot",
          crisis: Boolean(data.crisisDetected),
          text:
            data.reply ||
            "I'm here with you. Take a gentle breath—would you like to try a quick grounding exercise together?",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          sender: "bot",
          crisis: false,
          text: "I'm having trouble connecting to the server right now, but I'm still here. Try opening the Breathe or Grounding tabs above, or tap 'Get Immediate Help' anytime you need human support.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSafetyPlan = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem("tulia_safety_plan", JSON.stringify(safetyPlan));
      setPlanSavedNotice(true);
      setTimeout(() => setPlanSavedNotice(false), 2500);
    } catch {
      // Ignore storage quota issues
    }
  };

  const groundingPrompts = [
    { count: 5, label: "5 things you can SEE around you right now" },
    { count: 4, label: "4 things you can physically TOUCH or feel" },
    { count: 3, label: "3 things you can HEAR in this moment" },
    { count: 2, label: "2 things you can SMELL (or like the smell of)" },
    { count: 1, label: "1 good thing about yourself or 1 slow breath" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#2D3632]">
      {/* Persistent Top Safety Header */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur border-b border-[#E5E0D8] px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#4A7C6F] text-white flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-semibold text-base leading-tight">Tulia</h1>
              <p className="text-[11px] text-[#5C6B64]">
                AI Wellness Companion • Not a medical substitute
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowHelpModal(true)}
            className="flex items-center gap-1.5 bg-[#C85A32] hover:bg-[#B24D28] text-white text-xs sm:text-sm font-medium px-3.5 py-2 rounded-full shadow-sm transition"
          >
            <Phone className="w-4 h-4" />
            <span>Get Immediate Help</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="max-w-3xl mx-auto mt-3 grid grid-cols-4 gap-1.5 bg-[#EFECE6] p-1 rounded-xl">
          {[
            { id: "chat", label: "Talk", icon: MessageCircle },
            { id: "breathe", label: "Breathe", icon: Wind },
            { id: "ground", label: "5-4-3-2-1", icon: Eye },
            { id: "plan", label: "Safety Plan", icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-sm font-medium transition ${
                  active
                    ? "bg-white text-[#2D3632] shadow-sm"
                    : "text-[#5C6B64] hover:text-[#2D3632]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-4 flex flex-col">
        {activeTab === "chat" && (
          <div className="flex-1 flex flex-col">
            {/* Quick Starter Prompts */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {[
                "I'm feeling overwhelmed right now",
                "Help me calm my racing thoughts",
                "Guide me through a quick reset",
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => handleSendMessage(prompt)}
                  className="text-xs bg-[#EFECE6] hover:bg-[#E4DFD6] text-[#3E4C46] px-3 py-1.5 rounded-full transition"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chat Feed */}
            <div className="flex-1 space-y-3 overflow-y-auto pb-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-[#4A7C6F] text-white rounded-br-sm"
                        : msg.crisis
                        ? "bg-[#FDF2EE] border-2 border-[#C85A32] text-[#2D3632] rounded-bl-sm"
                        : "bg-white border border-[#E5E0D8] text-[#2D3632] rounded-bl-sm shadow-sm"
                    }`}
                  >
                    {msg.crisis && (
                      <div className="flex items-center gap-2 text-[#C85A32] font-semibold mb-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Immediate Human Support Available</span>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{msg.text}</p>

                    {msg.crisis && (
                      <div className="mt-3 pt-3 border-t border-[#F0D5CC] space-y-2">
                        {CRISIS_HELPLINES.slice(0, 3).map((line) => (
                          <a
                            key={line.name}
                            href={line.tel}
                            className="flex items-center justify-between bg-white border border-[#E7C2B5] px-3 py-2 rounded-xl hover:bg-[#FFF9F7]"
                          >
                            <div>
                              <div className="font-medium text-xs text-[#2D3632]">
                                {line.name}
                              </div>
                              <div className="text-[11px] text-[#5C6B64]">
                                {line.desc}
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-[#C85A32] ml-2">
                              Call {line.number}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-[#E5E0D8] rounded-2xl px-4 py-3 text-xs text-[#5C6B64]">
                    Tulia is thinking gently...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="mt-2 flex items-center gap-2 bg-white border border-[#DCD6CC] rounded-2xl p-2 shadow-sm"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Share what's on your mind..."
                className="flex-1 bg-transparent px-2 py-1.5 text-sm focus:outline-none"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className="bg-[#4A7C6F] disabled:opacity-40 hover:bg-[#3D685D] text-white p-2.5 rounded-xl transition"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {activeTab === "breathe" && (
          <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 text-center shadow-sm my-auto">
            <h2 className="text-lg font-semibold mb-1">4-4-4-4 Box Breathing</h2>
            <p className="text-xs text-[#5C6B64] mb-6">
              Slow rhythmic breathing signals your nervous system that you are safe.
            </p>

            <div className="relative w-48 h-48 mx-auto flex items-center justify-center mb-6">
              <div
                className={`absolute inset-0 rounded-full bg-[#4A7C6F]/15 transition-transform duration-1000 ${
                  breathingActive && breathPhase === "Inhale"
                    ? "scale-110"
                    : breathingActive && breathPhase === "Exhale"
                    ? "scale-75"
                    : "scale-95"
                }`}
              />
              <div className="relative z-10 w-36 h-36 rounded-full bg-[#4A7C6F] text-white flex flex-col items-center justify-center shadow">
                <span className="text-base font-medium">{breathPhase}</span>
                {breathingActive && (
                  <span className="text-2xl font-bold mt-1">{breathSeconds}s</span>
                )}
              </div>
            </div>

            <p className="text-xs text-[#5C6B64] mb-4">
              Completed cycles: <span className="font-semibold">{breathCycles}</span>
            </p>

            <div className="flex justify-center gap-3">
              <button
                onClick={() => setBreathingActive((prev) => !prev)}
                className="bg-[#4A7C6F] hover:bg-[#3D685D] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition"
              >
                {breathingActive ? "Pause" : "Start Breathing"}
              </button>
              <button
                onClick={() => {
                  setBreathingActive(false);
                  setBreathCycles(0);
                }}
                className="bg-[#EFECE6] hover:bg-[#E4DFD6] text-[#2D3632] text-sm font-medium px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "ground" && (
          <div className="bg-white border border-[#E5E0D8] rounded-2xl p-6 shadow-sm my-auto">
            <div className="flex items-center gap-2 text-[#4A7C6F] mb-1">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Sensory Reset
              </span>
            </div>
            <h2 className="text-lg font-semibold mb-1">5-4-3-2-1 Grounding</h2>
            <p className="text-xs text-[#5C6B64] mb-5">
              Bring your focus gently back to the room around you, one step at a time.
            </p>

            <div className="bg-[#FAF8F5] border border-[#E5E0D8] rounded-xl p-4 mb-4">
              <div className="text-xs font-medium text-[#4A7C6F] mb-1">
                Step {groundingStep + 1} of 5
              </div>
              <div className="font-semibold text-sm mb-3">
                {groundingPrompts[groundingStep].label}
              </div>
              <textarea
                rows={3}
                value={groundingInputs[groundingStep]}
                onChange={(e) => {
                  const copy = [...groundingInputs];
                  copy[groundingStep] = e.target.value;
                  setGroundingInputs(copy);
                }}
                placeholder="Type them here or simply notice them quietly..."
                className="w-full bg-white border border-[#DCD6CC] rounded-xl p-3 text-sm focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => setGroundingStep((s) => Math.max(0, s - 1))}
                disabled={groundingStep === 0}
                className="text-xs font-medium px-4 py-2 rounded-xl bg-[#EFECE6] disabled:opacity-40"
              >
                Previous
              </button>

              {groundingStep < 4 ? (
                <button
                  onClick={() => setGroundingStep((s) => s + 1)}
                  className="text-xs font-medium px-5 py-2.5 rounded-xl bg-[#4A7C6F] text-white"
                >
                  Next Step
                </button>
              ) : (
                <button
                  onClick={() => {
                    setGroundingStep(0);
                    setGroundingInputs(["", "", "", "", ""]);
                  }}
                  className="text-xs font-medium px-5 py-2.5 rounded-xl bg-[#4A7C6F] text-white flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finish & Reset</span>
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === "plan" && (
          <form
            onSubmit={handleSaveSafetyPlan}
            className="bg-white border border-[#E5E0D8] rounded-2xl p-5 shadow-sm space-y-4"
          >
            <div>
              <h2 className="text-lg font-semibold">My Personal Safety Plan</h2>
              <p className="text-xs text-[#5C6B64]">
                Saved privately on this device so you can read it whenever things feel heavy.
              </p>
            </div>

            {[
              {
                key: "warningSigns",
                label: "1. My early warning signs (thoughts, moods, body signals)",
                placeholder: "e.g., Feeling numb, isolating in my room, not sleeping...",
              },
              {
                key: "copingStrategies",
                label: "2. Things I can do on my own to calm down",
                placeholder: "e.g., Box breathing, cold water on face, listening to music...",
              },
              {
                key: "trustedContacts",
                label: "3. People I trust and can call or text",
                placeholder: "e.g., Friend, sibling, mentor, or family member + phone number",
              },
              {
                key: "safeEnvironment",
                label: "4. Ways to keep my space safe right now",
                placeholder: "e.g., Move to a shared living space, remove anything unsafe...",
              },
              {
                key: "reasonsToKeepGoing",
                label: "5. Anchors & reasons that matter to me",
                placeholder: "e.g., People I care about, future projects, small daily moments...",
              },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold mb-1">
                  {field.label}
                </label>
                <textarea
                  rows={2}
                  value={safetyPlan[field.key]}
                  onChange={(e) =>
                    setSafetyPlan({ ...safetyPlan, [field.key]: e.target.value })
                  }
                  placeholder={field.placeholder}
                  className="w-full bg-[#FAF8F5] border border-[#DCD6CC] rounded-xl p-2.5 text-sm focus:outline-none"
                />
              </div>
            ))}

            <div className="flex items-center justify-between pt-2">
              <button
                type="submit"
                className="bg-[#4A7C6F] hover:bg-[#3D685D] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition"
              >
                Save Plan on Device
              </button>
              {planSavedNotice && (
                <span className="text-xs text-[#4A7C6F] font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Saved privately
                </span>
              )}
            </div>
          </form>
        )}
      </main>

      {/* Crisis Helpline Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-[#E5E0D8]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-[#C85A32]">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-semibold text-base">Immediate Crisis Support</h3>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="p-1 rounded-lg hover:bg-[#EFECE6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#5C6B64] mb-4">
              If you are in immediate danger or thinking about ending your life, please call one of these free, confidential lines right now:
            </p>

            <div className="space-y-2.5 mb-4">
              {CRISIS_HELPLINES.map((line) => (
                <a
                  key={line.name}
                  href={line.tel}
                  className="block p-3 rounded-xl border border-[#E5E0D8] hover:border-[#C85A32] bg-[#FAF8F5] transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{line.name}</span>
                    <span className="text-xs font-bold text-[#C85A32]">
                      {line.number}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C6B64] mt-0.5">{line.desc}</p>
                </a>
              ))}
            </div>

            <div className="flex items-start gap-2 bg-[#EFECE6] p-3 rounded-xl text-[11px] text-[#3E4C46]">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Outside Kenya? Visit{" "}
                <a
                  href="https://findahelpline.com"
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold"
                >
                  findahelpline.com
                </a>{" "}
                for free, confidential 24/7 support in your country.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
