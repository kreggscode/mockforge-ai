import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Cpu, 
  Settings, 
  Play, 
  Square,
  Copy, 
  Check, 
  Activity, 
  Database, 
  Terminal, 
  Globe, 
  Clock, 
  Plus, 
  Save, 
  Trash2, 
  RefreshCw, 
  Key
} from 'lucide-react';

function App() {
  // LLM Settings
  const [provider, setProvider] = useState(() => localStorage.getItem('mockforge_provider') || 'gemini');
  const [model, setModel] = useState(() => localStorage.getItem('mockforge_model') || 'gemini-2.5-flash');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('mockforge_key') || '');
  
  // App States
  const [prompt, setPrompt] = useState('E-commerce platform with products, shopping cart, and user reviews. Products should have a name, price, rating, and category. Reviews should link to a product ID.');
  const [isGenerating, setIsGenerating] = useState(false);
  const [serverStatus, setServerStatus] = useState({ isRunning: false, port: 4000, latency: 0, endpoints: [] });
  const [logs, setLogs] = useState([]);
  const [dbJson, setDbJson] = useState('{}');
  const [activeTab, setActiveTab] = useState('endpoints'); // 'endpoints' | 'db'
  
  // UI States
  const [copiedId, setCopiedId] = useState(null);
  const [showKeysModal, setShowKeysModal] = useState(false);
  const [tempKey, setTempKey] = useState(apiKey);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Poll status & logs every 2 seconds
  useEffect(() => {
    fetchStatus();
    fetchLogs();
    fetchDb();

    const interval = setInterval(() => {
      fetchStatus();
      fetchLogs();
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('http://localhost:3003/api/status');
      if (res.ok) {
        const data = await res.json();
        setServerStatus(data);
      }
    } catch (e) {
      console.error("Failed to connect to MockForge Backend.");
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('http://localhost:3003/api/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDb = async () => {
    try {
      const res = await fetch('http://localhost:3003/api/db');
      if (res.ok) {
        const data = await res.json();
        setDbJson(JSON.stringify(data, null, 2));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleServer = async () => {
    setIsActionLoading(true);
    try {
      const res = await fetch('http://localhost:3003/api/server/toggle', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setServerStatus(prev => ({ ...prev, isRunning: data.isRunning }));
      }
    } catch (e) {
      alert("Failed to toggle server state.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleLatencyChange = async (val) => {
    setServerStatus(prev => ({ ...prev, latency: val }));
    try {
      await fetch('http://localhost:3003/api/server/latency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latency: val })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearLogs = async () => {
    try {
      const res = await fetch('http://localhost:3003/api/logs/clear', { method: 'POST' });
      if (res.ok) setLogs([]);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveDb = async () => {
    try {
      const parsed = JSON.parse(dbJson);
      const res = await fetch('http://localhost:3003/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed)
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
        fetchStatus();
      } else {
        alert("Failed to save database. Verify the JSON format.");
      }
    } catch (e) {
      alert("Invalid JSON format. Please verify your brackets and quotes.");
    }
  };

  const handleGenerateDb = async () => {
    if (!apiKey) {
      setTempKey(apiKey);
      setShowKeysModal(true);
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch('http://localhost:3003/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          apiKey,
          provider,
          model
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to generate REST mock schema");
      }

      await fetchDb();
      await fetchStatus();
      setActiveTab('endpoints');
    } catch (e) {
      alert(e.message || "An error occurred during API schema generation.");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const saveApiKeys = (key) => {
    setApiKey(key);
    localStorage.setItem('mockforge_key', key);
    localStorage.setItem('mockforge_provider', provider);
    localStorage.setItem('mockforge_model', model);
    setShowKeysModal(false);
  };

  return (
    <div className="app-container">
      
      {/* Left Sidebar Control Panel */}
      <aside className="sidebar">
        <div className="brand-section">
          <div className="brand-logo">
            <Cpu size={20} color="#fff" />
          </div>
          <span className="brand-name">MockForge AI</span>
        </div>

        {/* AI Generator Prompter */}
        <div className="form-group">
          <span className="section-title">
            <Sparkles size={14} color="var(--primary)" /> API Prompt Designer
          </span>
          <textarea 
            className="textarea-field"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Describe the schema or resource you need. E.g. 'Social platform with posts, users, and tags...'"
            disabled={isGenerating}
          />
          <button 
            className="btn btn-primary" 
            onClick={handleGenerateDb}
            disabled={isGenerating || !prompt}
            style={{ marginTop: '8px' }}
          >
            <Sparkles size={14} />
            <span>{isGenerating ? 'Forging Mock APIs...' : 'Generate API Schema'}</span>
          </button>
        </div>

        {/* Latency Simulator Slider */}
        <div className="form-group slider-container" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
          <span className="section-title">
            <Clock size={14} /> Network Latency
          </span>
          <div className="slider-labels">
            <span>Instant</span>
            <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{serverStatus.latency}ms</span>
            <span>2.0s</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="2000" 
            step="50"
            className="slider-input"
            value={serverStatus.latency}
            onChange={e => handleLatencyChange(parseInt(e.target.value))}
          />
        </div>

        {/* Server Toggle Button */}
        <div className="form-group" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: 'auto' }}>
          <span className="section-title">Server Controls</span>
          <button 
            className={`btn ${serverStatus.isRunning ? 'btn-danger' : 'btn-primary'}`}
            onClick={handleToggleServer}
            disabled={isActionLoading}
            style={{ background: serverStatus.isRunning ? 'var(--accent-danger)' : 'var(--primary)' }}
          >
            {serverStatus.isRunning ? (
              <>
                <Square size={14} fill="#fff" />
                <span>Stop Server</span>
              </>
            ) : (
              <>
                <Play size={14} fill="#fff" />
                <span>Start Server</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="dashboard-panel">
        
        {/* Header Bar */}
        <header className="header-bar">
          <div className="header-title-section">
            <span className="header-title">Mock API Controller</span>
            <span className={`server-status-pill ${serverStatus.isRunning ? 'status-online' : 'status-offline'}`}>
              <span className="pulse-dot"></span>
              <span>{serverStatus.isRunning ? 'Server Online' : 'Server Offline'}</span>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button 
              className="btn btn-secondary" 
              style={{ width: 'auto', padding: '6px 12px', fontSize: '12px' }}
              onClick={() => {
                setTempKey(apiKey);
                setShowKeysModal(true);
              }}
            >
              <Key size={14} /> Configure LLM
            </button>
            {apiKey ? (
              <div className="settings-indicator indicator-green">
                <span className="indicator-dot"></span>
                <span style={{ textTransform: 'capitalize' }}>{provider} Key Loaded</span>
              </div>
            ) : (
              <div className="settings-indicator indicator-yellow">
                <span className="indicator-dot"></span>
                <span>Setup API Key</span>
              </div>
            )}
          </div>
        </header>

        {/* Metrics Row */}
        <section className="metrics-row">
          <div className="metric-card">
            <div className="metric-icon-box">
              <Database size={18} color="var(--primary)" />
            </div>
            <div className="metric-details">
              <span className="metric-label">Mock DB Keys</span>
              <span className="metric-value">{serverStatus.endpoints?.length || 0}</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-box">
              <Globe size={18} color="var(--secondary)" />
            </div>
            <div className="metric-details">
              <span className="metric-label">Mock Port</span>
              <span className="metric-value">{serverStatus.port}</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-box">
              <Clock size={18} color="var(--accent-warning)" />
            </div>
            <div className="metric-details">
              <span className="metric-label">Response Delay</span>
              <span className="metric-value">{serverStatus.latency}ms</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon-box">
              <Activity size={18} color="var(--accent-success)" />
            </div>
            <div className="metric-details">
              <span className="metric-label">Logged Hits</span>
              <span className="metric-value">{logs.length}</span>
            </div>
          </div>
        </section>

        {/* Workspaces Split Layout */}
        <section className="workspace-container">
          
          {/* Left Panel: Endpoints & DB Manager */}
          <div className="panel-card">
            <div className="panel-header">
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  className={`btn btn-secondary ${activeTab === 'endpoints' ? 'active' : ''}`}
                  style={{ width: 'auto', padding: '6px 12px', background: activeTab === 'endpoints' ? 'rgba(255,255,255,0.06)' : 'transparent', borderColor: 'transparent' }}
                  onClick={() => setActiveTab('endpoints')}
                >
                  <Globe size={14} /> Endpoints
                </button>
                <button 
                  className={`btn btn-secondary ${activeTab === 'db' ? 'active' : ''}`}
                  style={{ width: 'auto', padding: '6px 12px', background: activeTab === 'db' ? 'rgba(255,255,255,0.06)' : 'transparent', borderColor: 'transparent' }}
                  onClick={() => setActiveTab('db')}
                >
                  <Database size={14} /> Database JSON
                </button>
              </div>

              {activeTab === 'db' && (
                <button 
                  className="btn btn-primary" 
                  style={{ width: 'auto', padding: '6px 12px', background: saveSuccess ? 'var(--accent-success)' : 'var(--primary)' }} 
                  onClick={handleSaveDb}
                >
                  <Save size={14} />
                  <span>{saveSuccess ? 'Saved!' : 'Save changes'}</span>
                </button>
              )}
            </div>

            <div className="panel-body">
              {activeTab === 'endpoints' && (
                <div className="endpoints-list">
                  {serverStatus.endpoints?.map((ep, i) => (
                    <div key={i} className="endpoint-row">
                      <div className="endpoint-path-badge">
                        <span className="method-badge method-get">GET</span>
                        <span className="endpoint-url">/api/{ep.name}</span>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>({ep.count} items)</span>
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '6px', borderRadius: 'var(--border-radius-sm)', width: 'auto' }}
                          onClick={() => copyToClipboard(ep.url, ep.name)}
                        >
                          {copiedId === ep.name ? <Check size={12} color="var(--accent-success)" /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>
                  ))}
                  {(!serverStatus.endpoints || serverStatus.endpoints.length === 0) && (
                    <div className="empty-state">
                      <Globe size={32} />
                      <p style={{ fontSize: '13px' }}>No active endpoints. Prompt your database in the sidebar.</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'db' && (
                <textarea 
                  className="db-editor"
                  value={dbJson}
                  onChange={e => setDbJson(e.target.value)}
                />
              )}
            </div>
          </div>

          {/* Right Panel: Live Request Terminal */}
          <div className="panel-card">
            <div className="panel-header">
              <span className="panel-title">
                <Terminal size={14} /> Incoming Server Logs
              </span>
              
              <button 
                className="btn btn-secondary" 
                style={{ width: 'auto', padding: '6px 12px' }}
                onClick={handleClearLogs}
                disabled={logs.length === 0}
              >
                <Trash2 size={12} /> Clear Logs
              </button>
            </div>

            <div className="panel-body" style={{ background: '#07080e' }}>
              <div className="logs-console">
                {logs.map((log) => (
                  <div key={log.id} className="log-entry">
                    <div className="log-left">
                      <span className="log-time">[{log.timestamp.split(' ')[1]}]</span>
                      <span className={`method-badge method-${log.method.toLowerCase()}`}>{log.method}</span>
                      <span style={{ color: 'white', fontFamily: 'var(--font-mono)' }}>{log.url}</span>
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                      <span className={`log-status status-${log.status}`}>{log.status}</span>
                      <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{log.latency}</span>
                    </div>
                  </div>
                ))}

                {logs.length === 0 && (
                  <div className="empty-state" style={{ marginTop: '60px' }}>
                    <Terminal size={32} />
                    <p style={{ fontSize: '13px' }}>Console idle. Awaiting incoming API requests...</p>
                  </div>
                )}
              </div>
            </div>
          </div>

        </section>

      </main>

      {/* API Key Modal */}
      {showKeysModal && (
        <div className="modal-overlay" onClick={() => setShowKeysModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Configure LLM Generator</h3>
              <button className="close-btn" onClick={() => setShowKeysModal(false)}>×</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Provider</label>
                <select 
                  className="select-field"
                  value={provider}
                  onChange={e => {
                    const prov = e.target.value;
                    setProvider(prov);
                    if (prov === 'gemini') setModel('gemini-2.5-flash');
                    else if (prov === 'openai') setModel('gpt-4o-mini');
                    else if (prov === 'anthropic') setModel('claude-3-5-sonnet-latest');
                    else if (prov === 'groq') setModel('llama-3.3-70b-versatile');
                    else if (prov === 'together') setModel('meta-llama/Llama-3-70b-chat-hf');
                    else if (prov === 'mistral') setModel('mistral-small-latest');
                    else if (prov === 'cohere') setModel('command-r-plus');
                    else if (prov === 'deepseek') setModel('deepseek-chat');
                    else if (prov === 'perplexity') setModel('sonar-reasoning');
                    else if (prov === 'openrouter') setModel('meta-llama/llama-3-8b-instruct:free');
                    else if (prov === 'huggingface') setModel('meta-llama/Meta-Llama-3-8B-Instruct');
                    else if (prov === 'fireworks') setModel('accounts/fireworks/models/llama-v3-8b-instruct');
                    else if (prov === 'novita') setModel('meta-llama/llama-3-8b-instruct');
                    else if (prov === 'anyscale') setModel('meta-llama/Llama-3-70b-chat');
                    else if (prov === 'octoai') setModel('meta-llama-3-70b-instruct');
                    else if (prov === 'lepton') setModel('llama3-8b');
                    else if (prov === 'deepinfra') setModel('meta-llama/Meta-Llama-3-70B-Instruct');
                  }}
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI (ChatGPT)</option>
                  <option value="anthropic">Anthropic (Claude)</option>
                  <option value="groq">Groq</option>
                  <option value="together">Together AI</option>
                  <option value="mistral">Mistral AI</option>
                  <option value="cohere">Cohere</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="perplexity">Perplexity AI</option>
                  <option value="openrouter">OpenRouter</option>
                  <option value="huggingface">Hugging Face</option>
                  <option value="fireworks">Fireworks AI</option>
                  <option value="novita">Novita AI</option>
                  <option value="anyscale">Anyscale</option>
                  <option value="octoai">OctoAI</option>
                  <option value="lepton">Lepton AI</option>
                  <option value="deepinfra">DeepInfra</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Model Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={model}
                  onChange={e => setModel(e.target.value)}
                  placeholder="e.g. gemini-2.5-flash"
                />
              </div>

              <div className="form-group">
                <label className="form-label">API Key</label>
                <input 
                  type="password" 
                  className="input-field" 
                  value={tempKey}
                  onChange={e => setTempKey(e.target.value)}
                  placeholder="Paste Key here..."
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Your key is stored locally in your browser and used securely to create mock database arrays.
                </span>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <button type="button" className="btn btn-secondary" style={{ width: 'auto' }} onClick={() => setShowKeysModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" style={{ width: 'auto' }} onClick={() => saveApiKeys(tempKey)}>
                  Save Configuration
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
