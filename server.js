import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3003;
const MOCK_PORT = 4000;

app.use(cors());
app.use(express.json());

// State variables
let mockServerInstance = null;
let isMockServerRunning = false;
let mockDatabase = {
  products: [
    { id: 1, name: "Wireless Headphones", price: 99.99, category: "Electronics", inStock: true },
    { id: 2, name: "Ergonomic Office Chair", price: 189.50, category: "Furniture", inStock: true },
    { id: 3, name: "Running Shoes", price: 75.00, category: "Apparel", inStock: false }
  ],
  users: [
    { id: 1, name: "Alice Smith", email: "alice@example.com", role: "admin" },
    { id: 2, name: "Bob Johnson", email: "bob@example.com", role: "user" }
  ]
};
let serverLogs = [];
let simulatedLatency = 0; // ms

// Load initial database from file if exists
const dbPath = path.resolve('./db.json');
if (fs.existsSync(dbPath)) {
  try {
    mockDatabase = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  } catch (e) {
    console.error("Failed to parse existing db.json, using defaults.");
  }
} else {
  fs.writeFileSync(dbPath, JSON.stringify(mockDatabase, null, 2));
}

// Log incoming mock requests
function addMockLog(method, url, status, latency) {
  const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  serverLogs.unshift({
    id: Date.now().toString() + Math.random().toString().substring(2, 6),
    timestamp,
    method,
    url,
    status,
    latency: `${latency}ms`
  });
  // Cap logs at 50 entries
  if (serverLogs.length > 50) serverLogs.pop();
}

// Start the programmatic dynamic mock Express server
function startMockServer() {
  if (mockServerInstance) {
    mockServerInstance.close();
  }

  const mockApp = express();
  mockApp.use(cors());
  mockApp.use(express.json());

  // Latency Simulator Middleware
  mockApp.use((req, res, next) => {
    if (simulatedLatency > 0) {
      setTimeout(next, simulatedLatency);
    } else {
      next();
    }
  });

  // Dynamic REST endpoints generator based on database keys
  Object.keys(mockDatabase).forEach(key => {
    
    // GET /api/resource (List & filter query)
    mockApp.get(`/api/${key}`, (req, res) => {
      const startTime = performance.now();
      let data = mockDatabase[key];

      if (Array.isArray(data)) {
        // Simple search/filter query mapping e.g., ?category=Electronics
        let filtered = [...data];
        Object.keys(req.query).forEach(queryKey => {
          if (queryKey === 'limit') {
            const limit = parseInt(req.query.limit);
            if (!isNaN(limit)) filtered = filtered.slice(0, limit);
          } else if (queryKey === 'search') {
            const term = req.query.search.toLowerCase();
            filtered = filtered.filter(item => 
              Object.values(item).some(val => 
                String(val).toLowerCase().includes(term)
              )
            );
          } else {
            // Field filtering e.g. category=Furniture
            filtered = filtered.filter(item => 
              String(item[queryKey]).toLowerCase() === req.query[queryKey].toLowerCase()
            );
          }
        });
        
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        addMockLog('GET', `/api/${key}${Object.keys(req.query).length ? '?' + new URLSearchParams(req.query).toString() : ''}`, 200, latency);
        res.json(filtered);
      } else {
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        addMockLog('GET', `/api/${key}`, 200, latency);
        res.json(data);
      }
    });

    // GET /api/resource/:id (Retrieve Single Item)
    mockApp.get(`/api/${key}/:id`, (req, res) => {
      const startTime = performance.now();
      const id = req.params.id;
      const data = mockDatabase[key];

      if (Array.isArray(data)) {
        const item = data.find(i => String(i.id) === id);
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        if (item) {
          addMockLog('GET', `/api/${key}/${id}`, 200, latency);
          res.json(item);
        } else {
          addMockLog('GET', `/api/${key}/${id}`, 404, latency);
          res.status(404).json({ error: `${key.substring(0, key.length - 1)} with ID ${id} not found` });
        }
      } else {
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        addMockLog('GET', `/api/${key}/${id}`, 404, latency);
        res.status(404).json({ error: 'Endpoint is not a list collection' });
      }
    });

    // POST /api/resource (Create Item)
    mockApp.post(`/api/${key}`, (req, res) => {
      const startTime = performance.now();
      const body = req.body;
      const data = mockDatabase[key];

      if (Array.isArray(data)) {
        const nextId = data.length > 0 ? Math.max(...data.map(i => isNaN(parseInt(i.id)) ? 0 : parseInt(i.id))) + 1 : 1;
        const newItem = { id: nextId, ...body };
        data.push(newItem);
        
        // Write back to file system
        fs.writeFileSync(dbPath, JSON.stringify(mockDatabase, null, 2));

        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        addMockLog('POST', `/api/${key}`, 201, latency);
        res.status(201).json(newItem);
      } else {
        mockDatabase[key] = body;
        fs.writeFileSync(dbPath, JSON.stringify(mockDatabase, null, 2));
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        addMockLog('POST', `/api/${key}`, 200, latency);
        res.json(body);
      }
    });

    // PUT /api/resource/:id (Update Item)
    mockApp.put(`/api/${key}/:id`, (req, res) => {
      const startTime = performance.now();
      const id = req.params.id;
      const body = req.body;
      const data = mockDatabase[key];

      if (Array.isArray(data)) {
        const idx = data.findIndex(i => String(i.id) === id);
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        if (idx !== -1) {
          data[idx] = { ...data[idx], ...body, id: data[idx].id }; // preserve ID
          fs.writeFileSync(dbPath, JSON.stringify(mockDatabase, null, 2));
          addMockLog('PUT', `/api/${key}/${id}`, 200, latency);
          res.json(data[idx]);
        } else {
          addMockLog('PUT', `/api/${key}/${id}`, 404, latency);
          res.status(404).json({ error: `Item not found` });
        }
      } else {
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        addMockLog('PUT', `/api/${key}/${id}`, 400, latency);
        res.status(400).json({ error: 'Endpoint is not a list collection' });
      }
    });

    // DELETE /api/resource/:id (Delete Item)
    mockApp.delete(`/api/${key}/:id`, (req, res) => {
      const startTime = performance.now();
      const id = req.params.id;
      const data = mockDatabase[key];

      if (Array.isArray(data)) {
        const idx = data.findIndex(i => String(i.id) === id);
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        if (idx !== -1) {
          const removed = data.splice(idx, 1);
          fs.writeFileSync(dbPath, JSON.stringify(mockDatabase, null, 2));
          addMockLog('DELETE', `/api/${key}/${id}`, 200, latency);
          res.json({ message: 'Deleted successfully', item: removed[0] });
        } else {
          addMockLog('DELETE', `/api/${key}/${id}`, 404, latency);
          res.status(404).json({ error: `Item not found` });
        }
      } else {
        const latency = Math.round(performance.now() - startTime) + simulatedLatency;
        addMockLog('DELETE', `/api/${key}/${id}`, 400, latency);
        res.status(400).json({ error: 'Endpoint is not a list collection' });
      }
    });

  });

  // Handle favicon or 404
  mockApp.use((req, res) => {
    addMockLog(req.method, req.url, 404, simulatedLatency);
    res.status(404).json({ error: 'Resource route endpoint not defined' });
  });

  mockServerInstance = mockApp.listen(MOCK_PORT, () => {
    isMockServerRunning = true;
    console.log(`Mock REST API Server running on http://localhost:${MOCK_PORT}`);
  });
}

// Start server on startup
startMockServer();

// CONTROL API ENDPOINTS

// Get Server Status & Endpoint Listings
app.get('/api/status', (req, res) => {
  res.json({
    isRunning: isMockServerRunning,
    port: MOCK_PORT,
    latency: simulatedLatency,
    endpoints: Object.keys(mockDatabase).map(key => ({
      name: key,
      url: `http://localhost:${MOCK_PORT}/api/${key}`,
      count: Array.isArray(mockDatabase[key]) ? mockDatabase[key].length : 1
    }))
  });
});

// Toggle Mock Server State
app.post('/api/server/toggle', (req, res) => {
  if (isMockServerRunning) {
    if (mockServerInstance) {
      mockServerInstance.close();
      mockServerInstance = null;
    }
    isMockServerRunning = false;
    console.log("Mock server stopped.");
  } else {
    startMockServer();
  }
  res.json({ isRunning: isMockServerRunning });
});

// Update Latency Simulation
app.post('/api/server/latency', (req, res) => {
  const { latency } = req.body;
  simulatedLatency = parseInt(latency) || 0;
  res.json({ latency: simulatedLatency });
});

// Fetch Server Request Logs
app.get('/api/logs', (req, res) => {
  res.json(serverLogs);
});

// Clear Server Logs
app.post('/api/logs/clear', (req, res) => {
  serverLogs = [];
  res.json({ success: true });
});

// Fetch Database Schema JSON
app.get('/api/db', (req, res) => {
  res.json(mockDatabase);
});

// Update Database JSON
app.post('/api/db', (req, res) => {
  const newDb = req.body;
  if (!newDb || typeof newDb !== 'object') {
    return res.status(400).json({ error: 'Valid JSON object database is required' });
  }

  mockDatabase = newDb;
  fs.writeFileSync(dbPath, JSON.stringify(mockDatabase, null, 2));

  // Reload the mock server to register any new endpoint keys!
  if (isMockServerRunning) {
    startMockServer();
  }

  res.json({ success: true, keys: Object.keys(mockDatabase) });
});

// Generate mock schema using Gemini, OpenAI, Claude, or any of the 17 providers
app.post('/api/generate', async (req, res) => {
  const { prompt, apiKey, provider, model } = req.body;
  if (!prompt || !apiKey) {
    return res.status(400).json({ error: 'Prompt and API key are required' });
  }

  const selectedProvider = provider || 'gemini';
  const selectedModel = model || 'gemini-2.5-flash';

  const systemInstructions = `
You are an expert Backend Architect. Generate a realistic mock JSON database based on the user's description.

Rules:
1. Output MUST be a valid JSON object.
2. The root object keys represent the plural resource endpoints (e.g. "products", "users", "orders").
3. Each key's value should be an array of objects representing mock records.
4. Each record must have a unique "id" field (integer starting from 1).
5. Generate at least 5-10 realistic mock records per resource with realistic, non-placeholder data (names, emails, prices, dates).
6. Do not include markdown code blocks or explanations in your response, return ONLY the raw JSON output.
`;

  const fullPrompt = `${systemInstructions}\n\nUser Prompt Description:\n${prompt}`;

  // Mapping of OpenAI-compatible endpoints
  const openAiCompatibleProviders = {
    openai: 'https://api.openai.com/v1/chat/completions',
    groq: 'https://api.groq.com/openai/v1/chat/completions',
    together: 'https://api.together.xyz/v1/chat/completions',
    mistral: 'https://api.mistral.ai/v1/chat/completions',
    cohere: 'https://api.cohere.ai/v1/chat/completions',
    deepseek: 'https://api.deepseek.com/v1/chat/completions',
    perplexity: 'https://api.perplexity.ai/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
    huggingface: 'https://api-inference.huggingface.co/v1/chat/completions',
    fireworks: 'https://api.fireworks.ai/inference/v1/chat/completions',
    novita: 'https://api.novita.ai/v3/openai/chat/completions',
    anyscale: 'https://api.endpoints.anyscale.com/v1/chat/completions',
    octoai: 'https://text.octoai.run/v1/chat/completions',
    lepton: 'https://api.lepton.ai/v1/chat/completions',
    deepinfra: 'https://api.deepinfra.com/v1/openai/chat/completions'
  };

  try {
    let resultText = '';

    if (selectedProvider === 'gemini') {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: fullPrompt }] }]
          })
        }
      );
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Gemini API Error');
      }
      const data = await response.json();
      resultText = data.candidates[0].content.parts[0].text;
    } 
    else if (selectedProvider === 'anthropic') {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: selectedModel,
          max_tokens: 4000,
          messages: [{ role: 'user', content: fullPrompt }]
        })
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Anthropic API Error');
      }
      const data = await response.json();
      resultText = data.content[0].text;
    } 
    else if (openAiCompatibleProviders[selectedProvider]) {
      const endpointUrl = openAiCompatibleProviders[selectedProvider];
      const response = await fetch(endpointUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [{ role: 'user', content: fullPrompt }]
        })
      });

      if (!response.ok) {
        let errMessage = `${selectedProvider.toUpperCase()} API Error`;
        try {
          const err = await response.json();
          errMessage = err.error?.message || err.error || JSON.stringify(err);
        } catch (e) {
          errMessage = `API error status: ${response.status}`;
        }
        throw new Error(errMessage);
      }
      const data = await response.json();
      resultText = data.choices[0].message.content;
    } 
    else {
      throw new Error(`Provider ${selectedProvider} not supported for generation.`);
    }

    // Clean JSON content if LLM returns markdown fences
    const cleanJson = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsedDb = JSON.parse(cleanJson);

    // Save to database state
    mockDatabase = parsedDb;
    fs.writeFileSync(dbPath, JSON.stringify(mockDatabase, null, 2));

    // Refresh dynamic endpoints
    if (isMockServerRunning) {
      startMockServer();
    }

    res.json({ success: true, keys: Object.keys(mockDatabase) });

  } catch (error) {
    console.error("Mock generation error:", error);
    res.status(500).json({ error: `Generation failed: ${error.message}` });
  }
});

app.listen(PORT, () => {
  console.log(`MockForge Admin API Server running on http://localhost:${PORT}`);
});
