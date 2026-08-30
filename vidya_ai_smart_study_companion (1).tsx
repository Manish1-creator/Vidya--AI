import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  BookOpen, BrainCircuit, Target, LineChart as LineChartIcon, 
  MessageSquare, User, CheckCircle, XCircle, AlertCircle, 
  ChevronRight, PlayCircle, Loader2, ArrowRight, Zap, 
  ShieldCheck, Smartphone, Settings, LogOut, BookMarked,
  Microphone
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

// --- MOCK DATA & CONSTANTS FOR DEMO MODE ---
const DEMO_USER = {
  name: "Arjun",
  level: "Class 12",
  exam: "JEE Mains",
  subjects: ["Physics", "Chemistry", "Maths"],
  examDate: "2027-01-15",
  studyHours: 4,
};

const INITIAL_MASTERY = {
  "Physics": 55,
  "Chemistry": 62,
  "Maths": 48,
  topics: {
    "Electrostatics": 38,
    "Current Electricity": 65,
    "Magnetism": 50,
    "Optics": 72,
  }
};

const PROGRESS_HISTORY = [
  { day: 'Mon', Electrostatics: 30, Optics: 60, overall: 45 },
  { day: 'Tue', Electrostatics: 32, Optics: 62, overall: 47 },
  { day: 'Wed', Electrostatics: 35, Optics: 68, overall: 51 },
  { day: 'Thu', Electrostatics: 36, Optics: 70, overall: 53 },
  { day: 'Fri', Electrostatics: 38, Optics: 72, overall: 55 },
];

// Curated question bank for adaptive quiz demonstration
const QUESTION_BANK = [
  // Difficulty 1: Basic Concept
  { id: 'q1', topic: 'Electrostatics', difficulty: 1, type: 'MCQ',
    question: "What is the SI unit of electric charge?",
    options: ["Volt", "Coulomb", "Ampere", "Ohm"],
    correctAnswer: "Coulomb",
    concept: "Basic properties of electric charge."
  },
  { id: 'q2', topic: 'Electrostatics', difficulty: 1, type: 'MCQ',
    question: "Like charges _____ and unlike charges _____.",
    options: ["Attract, Repel", "Repel, Attract", "Attract, Attract", "Repel, Repel"],
    correctAnswer: "Repel, Attract",
    concept: "Fundamental law of electrostatics."
  },
  // Difficulty 2: Application
  { id: 'q3', topic: 'Electrostatics', difficulty: 2, type: 'MCQ',
    question: "The electric field inside a hollow spherical conducting shell is:",
    options: ["Zero", "Constant but non-zero", "Inversely proportional to radius", "Directly proportional to radius"],
    correctAnswer: "Zero",
    concept: "Electric field properties in conductors (Gauss's Law application)."
  },
  { id: 'q4', topic: 'Electrostatics', difficulty: 2, type: 'Numerical',
    question: "Calculate the force between two charges of 1 C each separated by 1 meter in vacuum. (Use k = 9×10^9 N m²/C²)",
    options: ["9 × 10^9 N", "1 N", "9 × 10^-9 N", "Zero"],
    correctAnswer: "9 × 10^9 N",
    concept: "Coulomb's Law direct application."
  },
  // Difficulty 3: Multi-step / Conceptual
  { id: 'q5', topic: 'Electrostatics', difficulty: 3, type: 'AssertionReason',
    question: "Assertion: Electric lines of force never cross each other. Reason: Electric field at a point has a unique direction.",
    options: ["Both A and R are true, R is correct explanation", "Both A and R are true, R is NOT correct explanation", "A is true, R is false", "A is false, R is true"],
    correctAnswer: "Both A and R are true, R is correct explanation",
    concept: "Properties of electric field lines."
  },
  { id: 'q6', topic: 'Electrostatics', difficulty: 3, type: 'MCQ',
    question: "If a dielectric slab is introduced between the plates of a parallel plate capacitor isolated from a battery, its capacitance C and potential V change as:",
    options: ["C increases, V increases", "C increases, V decreases", "C decreases, V increases", "C decreases, V decreases"],
    correctAnswer: "C increases, V decreases",
    concept: "Effect of dielectric on capacitance and potential."
  },
  // Difficulty 4: Exam-level (JEE Mains)
  { id: 'q7', topic: 'Electrostatics', difficulty: 4, type: 'MCQ',
    question: "Two identical conducting spheres A and B carry equal charge. They are separated by a distance much larger than their diameters, and they repel each other with force F. A third identical conducting sphere C is uncharged. C is touched to A, then to B, and then removed. What is the new force of repulsion between A and B?",
    options: ["F/2", "3F/4", "3F/8", "F/4"],
    correctAnswer: "3F/8",
    concept: "Charge sharing between identical conductors and Coulomb's law."
  },
  // Difficulty 5: Advanced
  { id: 'q8', topic: 'Electrostatics', difficulty: 5, type: 'MCQ',
    question: "A solid conducting sphere having charge Q is surrounded by an uncharged concentric conducting hollow spherical shell. Let the potential difference between the surface of the solid sphere and that of the outer surface of hollow shell be V. If the shell is now given a charge of -3Q, the new potential difference between the same two surfaces is:",
    options: ["V", "2V", "4V", "-2V"],
    correctAnswer: "V",
    concept: "Potential difference between concentric shells is independent of charge on outer shell."
  }
];

// --- AI API HELPER ---
const callGeminiAI = async (prompt, systemInstruction = "") => {
  // In a real app, this API key should be handled securely on the backend.
  // For this Canvas demonstration, leaving it empty allows the environment to inject it.
  const apiKey = ""; 
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    ...(systemInstruction && {
      systemInstruction: { parts: [{ text: systemInstruction }] }
    })
  };

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) throw new Error("API request failed");
    
    const result = await response.json();
    return result.candidates?.[0]?.content?.parts?.[0]?.text || "I'm having trouble connecting to my knowledge base right now. Please try again.";
  } catch (error) {
    console.error("AI API Error:", error);
    return "Error: Unable to reach AI services. Please check your connection.";
  }
};

// --- MAIN APP COMPONENT ---
export default function VidyaAIApp() {
  const [currentView, setCurrentView] = useState('landing'); // landing, onboarding, dashboard, tutor, quiz, analytics, mistakes
  const [user, setUser] = useState(null);
  const [mastery, setMastery] = useState(INITIAL_MASTERY);
  const [mistakes, setMistakes] = useState([]);
  const [activeTopic, setActiveTopic] = useState('Electrostatics');
  
  // App-wide state actions
  const startDemo = () => {
    setUser(DEMO_USER);
    setCurrentView('dashboard');
  };

  const getWeakestTopic = () => {
    const topics = Object.entries(mastery.topics);
    topics.sort((a, b) => a[1] - b[1]);
    return topics[0]; // [name, score]
  };

  // View Router
  const renderView = () => {
    switch (currentView) {
      case 'landing': return <LandingPage onStartDemo={startDemo} onStartNew={() => setCurrentView('onboarding')} />;
      case 'onboarding': return <Onboarding onComplete={(data) => { setUser(data); setCurrentView('dashboard'); }} />;
      case 'dashboard': return <Dashboard user={user} mastery={mastery} getWeakestTopic={getWeakestTopic} navigate={setCurrentView} setActiveTopic={setActiveTopic} />;
      case 'tutor': return <AITutor navigate={setCurrentView} user={user} />;
      case 'quiz': return <AdaptiveQuiz topic={activeTopic} navigate={setCurrentView} mastery={mastery} setMastery={setMastery} addMistake={(m) => setMistakes([m, ...mistakes])} />;
      case 'analytics': return <AnalyticsDashboard mastery={mastery} navigate={setCurrentView} />;
      case 'mistakes': return <MistakeBook mistakes={mistakes} navigate={setCurrentView} />;
      default: return <Dashboard user={user} mastery={mastery} getWeakestTopic={getWeakestTopic} navigate={setCurrentView} setActiveTopic={setActiveTopic} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-200">
      {user && currentView !== 'landing' && currentView !== 'onboarding' && (
        <Navigation currentView={currentView} navigate={setCurrentView} userName={user.name} />
      )}
      <main className={`transition-all duration-300 ${user && currentView !== 'landing' && currentView !== 'onboarding' ? 'pb-20 md:pb-0 md:pl-64' : ''}`}>
        {renderView()}
      </main>
    </div>
  );
}

// --- COMPONENTS ---

const Navigation = ({ currentView, navigate, userName }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Target },
    { id: 'tutor', label: 'AI Tutor', icon: BrainCircuit },
    { id: 'quiz', label: 'Practice', icon: CheckCircle },
    { id: 'analytics', label: 'Analytics', icon: LineChartIcon },
    { id: 'mistakes', label: 'Mistakes', icon: BookMarked },
  ];

  return (
    <>
      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-white border-t border-slate-200 flex justify-around p-3 z-50 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)]">
        {navItems.map(item => (
          <button 
            key={item.id} 
            onClick={() => navigate(item.id)}
            className={`flex flex-col items-center p-2 rounded-lg transition-colors ${currentView === item.id ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <item.icon size={20} className={currentView === item.id ? 'fill-indigo-50 stroke-indigo-600' : ''} />
            <span className="text-[10px] font-medium mt-1">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Desktop Sidebar */}
      <nav className="hidden md:flex flex-col fixed top-0 left-0 h-full w-64 bg-white border-r border-slate-200 py-6 px-4 z-50">
        <div className="flex items-center gap-3 px-2 mb-10">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-200">
            <BrainCircuit size={24} />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight text-slate-900">VIDYA AI</h1>
            <p className="text-xs text-slate-500 font-medium">Study Companion</p>
          </div>
        </div>
        
        <div className="space-y-2 flex-grow">
          {navItems.map(item => (
            <button 
              key={item.id} 
              onClick={() => navigate(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                currentView === item.id 
                  ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <item.icon size={20} className={currentView === item.id ? 'text-indigo-600' : 'text-slate-400'} />
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-auto border-t border-slate-100 pt-4 px-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-100 to-purple-100 flex items-center justify-center text-indigo-700 font-bold border border-indigo-200">
              {userName.charAt(0)}
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-slate-900">{userName}</p>
              <p className="text-xs text-slate-500">Free Tier</p>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};

const LandingPage = ({ onStartDemo, onStartNew }) => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="container mx-auto px-6 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-xl text-white">
            <BrainCircuit size={24} />
          </div>
          <span className="font-bold text-2xl tracking-tight">VIDYA AI</span>
        </div>
        <button onClick={onStartDemo} className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">
          Demo Login
        </button>
      </header>

      <main className="container mx-auto px-6 py-20 text-center max-w-4xl">
        <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight mb-6">
          Your Personal <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">AI Study Companion</span>
        </h1>
        <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
          Study smarter, not harder. VIDYA AI adapts to your learning pace, identifies your weaknesses, and creates a personalized path to mastery for JEE, NEET, and Board Exams.
        </p>
        
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <button 
            onClick={onStartDemo}
            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-indigo-200 transition-all hover:-translate-y-1 flex items-center justify-center gap-2"
          >
            Start Demo <ArrowRight size={20} />
          </button>
          {/* Hiding full onboarding flow behind secondary button for demo purposes */}
          <button 
            onClick={onStartNew}
            className="px-8 py-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-2xl font-bold text-lg shadow-sm transition-all"
          >
            Create New Profile
          </button>
        </div>

        <div className="mt-24 grid md:grid-cols-3 gap-8 text-left">
          {[
            { icon: Target, title: "Adaptive Planning", desc: "AI analyzes your performance to schedule exactly what you need to study today." },
            { icon: BrainCircuit, title: "Socratic AI Tutor", desc: "Don't just get answers. Get explanations that guide you to understanding." },
            { icon: LineChartIcon, title: "Weakness Detection", desc: "Automatically identify and target the specific concepts you struggle with." }
          ].map((feature, i) => (
            <div key={i} className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 mb-4">
                <feature.icon size={24} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">{feature.title}</h3>
              <p className="text-slate-600">{feature.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

const Onboarding = ({ onComplete }) => {
  const [formData, setFormData] = useState({
    name: "", level: "Class 12", exam: "JEE Mains", studyHours: "3"
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onComplete({ ...formData, subjects: ["Physics", "Chemistry", "Maths"] });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-slate-100">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Let's set up your profile</h2>
        <p className="text-slate-500 mb-8 text-sm">Tell us about your study goals to personalize your AI plan.</p>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Your Name</label>
            <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all" placeholder="E.g. Priya" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Current Class / Level</label>
            <select value={formData.level} onChange={e => setFormData({...formData, level: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none">
              <option>Class 11</option><option>Class 12</option><option>Dropper</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Target Exam</label>
            <select value={formData.exam} onChange={e => setFormData({...formData, exam: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none">
              <option>JEE Mains</option><option>NEET</option><option>CUET</option><option>Board Exams</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Daily Study Time (Hours)</label>
            <input required type="number" min="1" max="14" value={formData.studyHours} onChange={e => setFormData({...formData, studyHours: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
          </div>
          
          <button type="submit" className="w-full py-4 mt-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md transition-all">
            Generate My Plan
          </button>
        </form>
      </div>
    </div>
  );
};

const Dashboard = ({ user, mastery, getWeakestTopic, navigate, setActiveTopic }) => {
  const [weakestTopicName, weakestScore] = getWeakestTopic();

  const handleStartSession = () => {
    setActiveTopic(weakestTopicName);
    navigate('quiz'); // Directing to quiz to demonstrate adaptive learning on weakest topic
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Welcome back, {user.name} 👋</h1>
          <p className="text-slate-500 mt-1">Here is your personalized AI study plan for today.</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-orange-50 text-orange-600 px-4 py-2 rounded-xl border border-orange-100 font-bold">
          <Zap size={20} className="fill-orange-500" /> 5 Day Streak
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Main Action Card */}
        <div className="md:col-span-2 bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 -mr-8 -mt-8 opacity-20">
            <Target size={150} />
          </div>
          <div className="relative z-10">
            <span className="inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-bold uppercase tracking-wider mb-4 border border-white/10 backdrop-blur-sm">
              Priority Target
            </span>
            <h2 className="text-3xl font-bold mb-2">Master {weakestTopicName}</h2>
            <p className="text-indigo-100 mb-6 max-w-md line-clamp-2">
              Your recent quiz accuracy for this topic dropped to {weakestScore}%. The AI has prepared an adaptive revision session focusing on basic concepts before moving to advanced problems.
            </p>
          </div>
          <button 
            onClick={handleStartSession}
            className="w-full sm:w-auto self-start bg-white text-indigo-700 hover:bg-slate-50 px-8 py-4 rounded-xl font-bold shadow-lg transition-transform hover:-translate-y-1 flex items-center justify-center gap-2"
          >
            Start Adaptive Session <PlayCircle size={20} />
          </button>
        </div>

        {/* Today's Plan */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><BookOpen size={18} className="text-indigo-600" /> Today's Plan</h3>
          <div className="space-y-4 flex-grow">
            {[
              { title: `Revise ${weakestTopicName}`, time: '25 min', type: 'revision', active: true },
              { title: 'Practice Physics Quiz', time: '15 min', type: 'quiz' },
              { title: 'Chemistry Review', time: '20 min', type: 'review' }
            ].map((task, i) => (
              <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border ${task.active ? 'bg-indigo-50 border-indigo-100' : 'bg-slate-50 border-slate-100'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${task.active ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                  {i + 1}
                </div>
                <div>
                  <p className={`text-sm font-semibold ${task.active ? 'text-indigo-900' : 'text-slate-700'}`}>{task.title}</p>
                  <p className="text-xs text-slate-500">{task.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Ask AI Tutor", icon: MessageSquare, color: "bg-blue-50 text-blue-600 border-blue-100", action: () => navigate('tutor') },
          { label: "Take Full Quiz", icon: CheckCircle, color: "bg-emerald-50 text-emerald-600 border-emerald-100", action: () => navigate('quiz') },
          { label: "Review Mistakes", icon: AlertCircle, color: "bg-rose-50 text-rose-600 border-rose-100", action: () => navigate('mistakes') },
          { label: "View Analytics", icon: LineChartIcon, color: "bg-purple-50 text-purple-600 border-purple-100", action: () => navigate('analytics') },
        ].map((btn, i) => (
          <button 
            key={i} 
            onClick={btn.action}
            className={`p-4 rounded-2xl border flex flex-col items-center justify-center gap-3 hover:shadow-md transition-all ${btn.color}`}
          >
            <btn.icon size={28} />
            <span className="font-semibold text-sm">{btn.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

const AITutor = ({ user }) => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `Hi ${user.name}! I'm your AI Tutor. I noticed you're preparing for ${user.exam}. What topic would you like to understand better today?` }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => { scrollToBottom(); }, [messages, isLoading]);

  const handleSend = async (text) => {
    if (!text.trim()) return;
    const newMsg = { role: 'user', content: text };
    setMessages(prev => [...prev, newMsg]);
    setInput("");
    setIsLoading(true);

    const systemPrompt = `You are Vidya, an expert, encouraging AI study companion for Indian students. The student's name is ${user.name} and they are studying for ${user.exam}. 
    Follow these rules:
    1. Act like a teacher, not a search engine. Use the Socratic method.
    2. Explain concepts simply and clearly.
    3. Use examples that an Indian student would relate to if possible.
    4. Keep responses concise (under 150 words) unless a detailed explanation is requested.
    5. At the end of an explanation, ask a short, simple follow-up question to check understanding.`;

    const responseText = await callGeminiAI(text, systemPrompt);
    
    setMessages(prev => [...prev, { role: 'assistant', content: responseText }]);
    setIsLoading(false);
  };

  return (
    <div className="h-[calc(100vh-80px)] md:h-screen p-4 md:p-6 flex flex-col max-w-4xl mx-auto">
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <BrainCircuit className="text-indigo-600" /> Socratic AI Tutor
        </h2>
        <p className="text-sm text-slate-500">Ask a question, get an explanation, or request a simplified analogy.</p>
      </div>

      <div className="flex-grow bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        {/* Chat Area */}
        <div className="flex-grow overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl p-4 ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-br-sm' 
                  : 'bg-slate-100 text-slate-800 rounded-bl-sm'
              }`}>
                {msg.role === 'assistant' && <div className="text-xs font-bold text-indigo-600 mb-1 mb-1">VIDYA AI</div>}
                <div className="text-sm md:text-base leading-relaxed whitespace-pre-wrap font-medium">
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 rounded-2xl rounded-bl-sm p-4 flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-indigo-600" />
                <span className="text-sm text-slate-500 font-medium">Thinking...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-slate-100 bg-slate-50">
          <div className="flex gap-2 mb-3 overflow-x-auto pb-2 scrollbar-hide">
            {["Simplify this", "Give an example", "Test me on this", "Explain in Hindi"].map(suggestion => (
              <button 
                key={suggestion}
                onClick={() => setInput(suggestion)}
                className="whitespace-nowrap px-3 py-1.5 bg-white border border-slate-200 text-slate-600 text-xs font-semibold rounded-full hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
          <div className="flex gap-2 relative">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend(input)}
              placeholder="Ask me to explain any concept..."
              className="flex-grow p-4 pr-12 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all shadow-sm"
            />
            <button 
              onClick={() => handleSend(input)}
              disabled={isLoading || !input.trim()}
              className="absolute right-2 top-2 bottom-2 aspect-square bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl flex items-center justify-center transition-colors"
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdaptiveQuiz = ({ topic, navigate, mastery, setMastery, addMistake }) => {
  const [quizState, setQuizState] = useState('start'); // start, active, review, complete
  const [currentLevel, setCurrentLevel] = useState(1);
  const [questions, setQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [aiExplanation, setAiExplanation] = useState("");
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  // Initialize quiz session
  const startQuiz = () => {
    // In a real app, we'd fetch specific questions based on past mastery.
    // Here, we filter the mock bank for the current topic.
    const availableQs = QUESTION_BANK.filter(q => q.topic === topic);
    // Start at a difficulty based on current mastery (roughly mapped 0-100 to 1-5)
    const initialDifficulty = Math.max(1, Math.min(5, Math.ceil(mastery.topics[topic] / 20)));
    setCurrentLevel(initialDifficulty);
    
    // Sort so we present questions starting near the initial difficulty
    const sortedQs = [...availableQs].sort((a, b) => Math.abs(a.difficulty - initialDifficulty) - Math.abs(b.difficulty - initialDifficulty));
    
    setQuestions(sortedQs);
    setCurrentQIndex(0);
    setScore(0);
    setStreak(0);
    setQuizState('active');
  };

  const currentQ = questions[currentQIndex];

  const handleAnswer = async (option) => {
    if (quizState === 'review') return;
    
    setSelectedOption(option);
    const correct = option === currentQ.correctAnswer;
    setIsCorrect(correct);
    
    if (correct) {
      setScore(s => s + 1);
      setStreak(s => s + 1);
    } else {
      setStreak(0);
      addMistake({
        date: new Date().toISOString(),
        topic: currentQ.topic,
        question: currentQ.question,
        userAnswer: option,
        correctAnswer: currentQ.correctAnswer,
        concept: currentQ.concept
      });
    }

    setQuizState('review');
    
    // Fetch AI Explanation if wrong
    if (!correct) {
      setIsLoadingExplanation(true);
      const prompt = `A student answered a physics question incorrectly. 
      Question: "${currentQ.question}"
      Correct Answer: "${currentQ.correctAnswer}"
      Student's Answer: "${option}"
      Concept: "${currentQ.concept}"
      Please provide a brief (2-3 sentences), encouraging explanation of WHY the student's answer is wrong and explain the underlying concept simply. Don't just give the answer, explain the reasoning.`;
      
      const explanation = await callGeminiAI(prompt);
      setAiExplanation(explanation);
      setIsLoadingExplanation(false);
    }
  };

  const nextQuestion = () => {
    // ADAPTIVE LOGIC CORE
    let nextLevel = currentLevel;
    if (isCorrect && streak >= 1) {
      // Move up if doing well
      nextLevel = Math.min(5, currentLevel + 1);
    } else if (!isCorrect) {
      // Move down if wrong
      nextLevel = Math.max(1, currentLevel - 1);
    }
    setCurrentLevel(nextLevel);

    if (currentQIndex + 1 < questions.length && currentQIndex < 4) { // Limit to 5 questions for demo
      setCurrentQIndex(i => i + 1);
      setSelectedOption(null);
      setIsCorrect(null);
      setAiExplanation("");
      setQuizState('active');
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = () => {
    // Update mastery based on performance
    const accuracy = score / Math.min(5, questions.length);
    const scoreDelta = (accuracy > 0.5 ? 1 : -1) * 5; // Simple update logic for demo
    
    setMastery(prev => ({
      ...prev,
      topics: {
        ...prev.topics,
        [topic]: Math.max(0, Math.min(100, prev.topics[topic] + scoreDelta))
      }
    }));
    
    setQuizState('complete');
  };

  // Views for different states
  if (quizState === 'start') {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto h-full flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 mb-6 border-8 border-indigo-50">
          <Target size={40} />
        </div>
        <h2 className="text-3xl font-bold mb-4">Adaptive Session: {topic}</h2>
        <p className="text-slate-600 mb-8 max-w-md">
          This quiz will adapt to your level in real-time. If you get questions right, they get harder. If you struggle, we'll step back and review concepts.
        </p>
        <button onClick={startQuiz} className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-lg shadow-lg hover:-translate-y-1 transition-all">
          Start Diagnostic Quiz
        </button>
      </div>
    );
  }

  if (quizState === 'complete') {
    return (
      <div className="p-6 md:p-10 max-w-3xl mx-auto h-full flex flex-col items-center justify-center text-center">
        <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-6">
          <CheckCircle size={48} />
        </div>
        <h2 className="text-3xl font-bold mb-2">Session Complete!</h2>
        <p className="text-xl text-slate-600 mb-8">You scored {score} out of {Math.min(5, questions.length)}.</p>
        
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm w-full max-w-md mb-8 text-left">
          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><BrainCircuit size={18} /> AI Analysis</h3>
          <p className="text-slate-700 text-sm leading-relaxed">
            {score >= 3 
              ? `Great job! You are grasping the concepts of ${topic} well. We'll increase the difficulty in your next session.`
              : `You struggled a bit with ${topic}. The AI has noted your mistakes and added them to your Revision Plan.`}
          </p>
        </div>

        <button onClick={() => navigate('dashboard')} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-md">
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-10 max-w-3xl mx-auto">
      {/* Quiz Header */}
      <div className="flex justify-between items-center mb-8 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Topic</span>
          <h2 className="font-bold text-slate-900">{topic}</h2>
        </div>
        <div className="text-right">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Level</span>
          <div className="flex gap-1 mt-1">
            {[1,2,3,4,5].map(l => (
              <div key={l} className={`h-2 w-6 rounded-full ${l <= currentLevel ? 'bg-indigo-600' : 'bg-slate-200'}`} />
            ))}
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 mb-6">
        <div className="flex justify-between items-center mb-6 text-sm font-semibold text-slate-500">
          <span>Question {currentQIndex + 1} of 5</span>
          {streak > 1 && <span className="text-orange-500 flex items-center gap-1"><Zap size={16} /> {streak} Streak!</span>}
        </div>
        
        <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-8 leading-relaxed">
          {currentQ.question}
        </h3>

        <div className="space-y-3">
          {currentQ.options.map((opt, i) => {
            let btnClass = "w-full text-left p-4 rounded-xl border-2 transition-all font-medium text-slate-700 ";
            if (quizState === 'active') {
              btnClass += "border-slate-200 hover:border-indigo-500 hover:bg-indigo-50";
            } else {
              if (opt === currentQ.correctAnswer) {
                btnClass += "border-emerald-500 bg-emerald-50 text-emerald-900"; // Always highlight correct
              } else if (opt === selectedOption && !isCorrect) {
                btnClass += "border-rose-500 bg-rose-50 text-rose-900"; // Highlight wrong selection
              } else {
                btnClass += "border-slate-200 opacity-50"; // Dim others
              }
            }

            return (
              <button 
                key={i} 
                disabled={quizState === 'review'}
                onClick={() => handleAnswer(opt)}
                className={btnClass}
              >
                <div className="flex justify-between items-center">
                  <span>{opt}</span>
                  {quizState === 'review' && opt === currentQ.correctAnswer && <CheckCircle className="text-emerald-500" size={20} />}
                  {quizState === 'review' && opt === selectedOption && !isCorrect && <XCircle className="text-rose-500" size={20} />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Review Section */}
      {quizState === 'review' && (
        <div className="animate-in slide-in-from-bottom-4 fade-in duration-300">
          {!isCorrect && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-3xl p-6 mb-6">
              <h4 className="flex items-center gap-2 font-bold text-indigo-900 mb-3">
                <BrainCircuit size={20} className="text-indigo-600" /> AI Tutor Analysis
              </h4>
              {isLoadingExplanation ? (
                <div className="flex items-center gap-2 text-indigo-600">
                  <Loader2 size={16} className="animate-spin" />
                  <span className="text-sm font-medium">Analyzing your answer...</span>
                </div>
              ) : (
                <p className="text-indigo-800 text-sm md:text-base leading-relaxed font-medium">
                  {aiExplanation}
                </p>
              )}
            </div>
          )}
          
          <button 
            onClick={nextQuestion}
            className="w-full py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold shadow-md transition-colors flex items-center justify-center gap-2"
          >
            {currentQIndex + 1 >= 5 ? "Finish Session" : "Next Question"} <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
};


const AnalyticsDashboard = ({ mastery }) => {
  // Format data for radar chart
  const radarData = Object.keys(mastery.topics).map(key => ({
    subject: key,
    A: mastery.topics[key],
    fullMark: 100,
  }));

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Performance Analytics</h2>
        <p className="text-slate-500">Track your conceptual mastery over time.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Progress over time */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-6">Learning Trajectory</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={PROGRESS_HISTORY} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} domain={[0, 100]} />
                <RechartsTooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  cursor={{stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '3 3'}}
                />
                <Line type="monotone" dataKey="overall" stroke="#4f46e5" strokeWidth={3} dot={{r: 4, fill: '#4f46e5', strokeWidth: 2, stroke: 'white'}} name="Overall Mastery %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Topic Mastery Radar */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center">
          <h3 className="font-bold text-slate-900 w-full mb-2">Topic Mastery Radar</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{fill: '#475569', fontSize: 11, fontWeight: 600}} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Mastery" dataKey="A" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.2} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-900 mb-4">AI Weakness Analysis</h3>
        <div className="space-y-4">
          {Object.entries(mastery.topics)
            .sort((a, b) => a[1] - b[1])
            .map(([topic, score], idx) => (
            <div key={topic} className="flex items-center gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50">
              <div className={`text-xl font-bold w-12 text-center ${score < 50 ? 'text-rose-500' : score < 70 ? 'text-orange-500' : 'text-emerald-500'}`}>
                {score}%
              </div>
              <div className="flex-grow">
                <div className="flex justify-between mb-1">
                  <span className="font-semibold text-slate-900">{topic}</span>
                  <span className="text-xs font-bold text-slate-500 uppercase">
                    {score < 50 ? 'Needs Work' : score < 70 ? 'Reviewing' : 'Mastered'}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div className={`h-2 rounded-full ${score < 50 ? 'bg-rose-500' : score < 70 ? 'bg-orange-500' : 'bg-emerald-500'}`} style={{width: `${score}%`}}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const MistakeBook = ({ mistakes }) => {
  if (mistakes.length === 0) {
    return (
      <div className="p-10 flex flex-col items-center justify-center h-full text-center mt-20">
        <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-6">
          <ShieldCheck size={48} />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">No mistakes yet!</h2>
        <p className="text-slate-500 max-w-sm mt-2">Take some quizzes. The AI will automatically record your errors here to create personalized revision plans.</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto">
       <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <BookMarked className="text-indigo-600" /> AI Mistake Book
        </h2>
        <p className="text-slate-500 mt-1">Review your recent errors to solidify your understanding.</p>
      </div>

      <div className="space-y-6">
        {mistakes.map((m, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-2 h-full bg-rose-500"></div>
            <div className="flex gap-2 items-center mb-4">
              <span className="text-xs font-bold px-2 py-1 bg-slate-100 text-slate-600 rounded uppercase tracking-wider">{m.topic}</span>
              <span className="text-xs text-slate-400">{new Date(m.date).toLocaleDateString()}</span>
            </div>
            
            <p className="font-bold text-lg text-slate-900 mb-4">{m.question}</p>
            
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl">
                <p className="text-xs font-bold text-rose-800 uppercase mb-1 flex items-center gap-1"><XCircle size={14}/> Your Answer</p>
                <p className="text-rose-900 font-medium">{m.userAnswer}</p>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                <p className="text-xs font-bold text-emerald-800 uppercase mb-1 flex items-center gap-1"><CheckCircle size={14}/> Correct Answer</p>
                <p className="text-emerald-900 font-medium">{m.correctAnswer}</p>
              </div>
            </div>

            <div className="p-4 bg-indigo-50 rounded-xl">
              <p className="text-xs font-bold text-indigo-800 uppercase mb-1 flex items-center gap-1"><BrainCircuit size={14}/> Core Concept</p>
              <p className="text-indigo-900 text-sm font-medium">{m.concept}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};