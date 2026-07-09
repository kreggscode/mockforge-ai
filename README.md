# 🛠️ MockForge AI — Natural Language Mock REST API Generator

**MockForge AI** is a professional, high-performance web dashboard utility designed to instantly spin up functional local REST API endpoints on your machine using natural language descriptions.

Built with **React, Vite, Express, and Vanilla CSS** utilizing glassmorphic aesthetics, MockForge AI connects directly to **Google Gemini** or **OpenAI ChatGPT** to design fully populated mock databases (`db.json`) based on your prompt specs. It then dynamically hosts those resources on a separate local server, allowing you to fetch, create, update, and delete mock data in real-time.

---

## ✨ Features

*   🔮 **Natural Language Schema Generation**: Describe the mock data you need in plain English (e.g. *"E-commerce store with electronics and clothes, including reviews and users"*). The AI parses it and creates a complete mock database on-the-fly.
*   ⚡ **Live Dynamic REST Server**: Spawns a real mock Express server on port `4000`. It registers GET, POST, PUT, and DELETE endpoints dynamically for every resource key.
*   📡 **Full CRUD Support**: Standard database writing! Pushing a POST request to `/api/products` actually appends the item to the database, auto-assigns an incremented ID, and saves it.
*   ⏱️ **Network Latency Simulator**: Drag a slider to simulate network delays from 0ms up to 2000ms. Perfect for testing loading spinners and slow network UI responses in your frontend.
*   💻 **Terminal Logs Console**: Displays a real-time log list of incoming HTTP requests with HTTP status codes, method badges, paths, and total latency times.
*   📂 **Interactive JSON Database Editor**: Inspect or manually edit the raw database entries (`db.json`) directly in the browser with an auto-save validator.
*   🔒 **Confidentiality & Privacy**: All keys and mock schemas are saved in browser `localStorage` and hosted locally on your machine.

---

## 🛠️ Technology Stack

*   **Frontend**: React.js (metrics, layout tabs, request logs polling)
*   **Build Tool**: Vite
*   **Backend Server**: Node.js & Express (hosts the admin controller on port `3003` and dynamically manages the REST mockup server on port `4000`)
*   **Styling**: Pure CSS3 Custom Properties (cyberpunk/glassmorphism theme)
*   **Icons**: Lucide React

---

## 🚀 Getting Started

### Prerequisites

*   [Node.js](https://nodejs.org/) (v18.0.0 or higher)
*   An API key from **Google AI Studio** (Gemini) or **OpenAI**

### Installation & Launch

1.  **Install dependencies**:
    ```bash
    npm install
    ```

2.  **Start both servers concurrently**:
    ```bash
    npm run dev
    ```
    *This launches the React admin control dashboard on `http://localhost:5173/` (or next free port) and the MockForge Admin controller backend on `http://localhost:3003`.*

3.  Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## 💡 How to Use

### 1. Setup your Generator Key
*   Click **Configure LLM** in the top right corner.
*   Select your provider (Gemini or OpenAI) and type the model name (presets are provided).
*   Paste your key and click **Save Configuration**.

### 2. Design and Generate
*   Type your API requirements in the **API Prompt Designer** text box in the sidebar.
*   Click **Generate API Schema**. The app will generate tables and populate them with realistic mock entries.

### 3. Fetch from your Application
*   Click the **Endpoints** tab to see your active routes (e.g. `http://localhost:4000/api/products`).
*   Copy the URL and test it using `curl`, Postman, or fetch it directly in your React/Vite/Next.js frontend app!
*   **Query Filtering Support**: Query arrays using parameters:
    *   Limit count: `/api/products?limit=5`
    *   Search terms: `/api/products?search=wireless`
    *   Field filters: `/api/products?category=Electronics`

### 4. Direct Database Edits
*   Click the **Database JSON** tab.
*   Modify raw values or add new tables, then click **Save Changes**. The server will dynamically reload the new endpoint paths instantly.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
