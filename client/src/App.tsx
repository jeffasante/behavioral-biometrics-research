import { useState, useEffect } from 'react'
import { 
  Scan, 
  AlertTriangle,
  Fingerprint
} from 'lucide-react'
import './App.css'
import { runBotChecks, trackMouseMovements, type BotSignals } from './detection'

interface DetectionResult {
  score: number;
  reasons: string[];
  is_bot: boolean;
}

function App() {
  const [signals, setSignals] = useState<BotSignals | null>(null);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const performCheck = async () => {
    setLoading(true);
    
    // 1. Capture Mouse Movements (2 seconds)
    const movements = await trackMouseMovements();
    
    // 2. Run Static Checks
    const collectedSignals = await runBotChecks();
    collectedSignals.mouse_movements = movements;
    
    setSignals(collectedSignals);

    try {
      const response = await fetch('http://localhost:8080/detect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(collectedSignals),
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error("Error contacting server:", error);
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    setSignals(null);
    setResult(null);
  };

  const today = new Date().toISOString().split('T')[0].replace(/-/g, '/');

  return (
    <div className="container">
      {/* Header Section */}
      <div className="header-section">
        <div className="header-left">
          <div className="title-row">
            <h1>Headless<br/>Hunter</h1>
            <span className="wave">👋</span>
          </div>
          <p className="header-description">
            Every click triggers a suite of browser fingerprinting tests 
            to distinguish between human users and headless automation tools.
          </p>
        </div>
        
        <div className="header-right">
          <div className="time-display">
            NYC EST &nbsp; {currentTime}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="dashboard-grid">
        
        {/* Card 1: Input / Visual */}
        <div className="card">
          <div className="card-meta-top">
            <span>{today}</span>
            <span>ID 061</span>
          </div>
          
          <div className="card-content">
            {!signals ? (
              <div className="visual-box">
                <Fingerprint size={80} strokeWidth={1} style={{opacity: 0.15}} />
                <button className="analyze-btn" onClick={performCheck} disabled={loading}>
                  {loading ? <Scan className="animate-spin" /> : "Run Analysis"}
                </button>
              </div>
            ) : (
              <div className="code-preview">
                {JSON.stringify(signals, null, 2)}
              </div>
            )}
          </div>
          
          <button className="sticker-badge" onClick={resetState}>
            new
          </button>
        </div>

        {/* Card 2: Output / Result */}
        <div className="card">
          <div className="card-meta-top">
            <span>{today}</span>
            <span>ID 000</span>
          </div>

          <div className="card-content">
             {result ? (
               <div className="visual-box">
                 <div className="score-display">{100 - result.score}</div>
                 <div className="verdict-label">TRUST SCORE</div>
                 
                 {result.reasons.length > 0 && (
                   <div className="flags-container">
                     {result.reasons.map((r, i) => (
                       <div key={i} className="flag-row">
                         <AlertTriangle size={16} /> {r}
                       </div>
                     ))}
                   </div>
                 )}
               </div>
             ) : (
               <div className="visual-box" style={{opacity: 0.3}}>
                 <div className="verdict-label">WAITING FOR DATA</div>
               </div>
             )}
          </div>

          {result && (
            <div className={`sticker-badge ${result.is_bot ? 'red' : 'green'}`}>
              {result.is_bot ? 'BOT DETECTED' : 'HUMAN VERIFIED'}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default App
