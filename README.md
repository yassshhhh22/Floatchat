# FloatChat v1 🌊

<div align="center">

![FloatChat](https://img.shields.io/badge/FloatChat-v1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![React](https://img.shields.io/badge/react-19.1.1-61dafb.svg)

**An Intelligent Ocean Data Assistant for ARGO Float Analysis**

[Features](#-features) • [Architecture](#-system-architecture) • [Installation](#-installation) • [Usage](#-usage) • [API Documentation](#-api-documentation)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [Data Flow](#-data-flow)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Usage](#-usage)
- [API Documentation](#-api-documentation)
- [ETL Pipeline](#-etl-pipeline)
- [Database Schema](#-database-schema)
- [Project Structure](#-project-structure)
- [Contributing](#-contributing)

---

## 🌊 Overview

**FloatChat** is an AI-powered conversational interface for querying and analyzing oceanographic data from ARGO floats deployed in the Indian Ocean. The system combines natural language processing, vector databases, and RAG (Retrieval-Augmented Generation) to provide intuitive access to complex oceanographic measurements.

### What are ARGO Floats?

ARGO floats are autonomous oceanographic instruments that drift with ocean currents, measuring temperature, salinity, and pressure at various depths. They provide critical data for understanding ocean dynamics and climate patterns.

### Key Capabilities

- 🗣️ **Natural Language Queries**: Ask questions in plain English about ocean data
- 📊 **Data Visualization**: Automatic chart generation for temperature, salinity, and pressure profiles
- 🗺️ **Geospatial Mapping**: Interactive maps showing float locations and trajectories
- 🤖 **AI-Powered Analysis**: LLM-based interpretation of oceanographic patterns
- 📈 **Multi-Float Comparison**: Compare data across different floats and time periods
- 🔍 **Semantic Search**: Vector-based similarity search for finding related measurements

---

## ✨ Features

### 1. Intelligent Query Processing

```mermaid
graph LR
    A[User Query] --> B[Intent Classification]
    B --> C{Intent Type}
    C -->|SQL| D[Direct Data Query]
    C -->|Semantic| E[RAG Analysis]
    C -->|System| F[Help/Info]
    D --> G[Database Query]
    E --> H[Vector Search + LLM]
    F --> I[System Response]
    G --> J[Results]
    H --> J
    I --> J
    J --> K[Formatted Response]
```

**Supported Query Types:**

- **Data Retrieval**: Get float information, profile data, measurements

  - Example: _"Show me data for float 4901412"_
  - Example: _"Get temperature readings for cycle 150"_

- **Analysis Queries**: Trend analysis, comparisons, anomaly detection

  - Example: _"Compare salinity trends between floats 5905467 and 6904229"_
  - Example: _"What's unusual about the temperature profile?"_

- **Visualization**: Automatic chart generation

  - Example: _"Plot temperature vs depth for float 4901412"_
  - Example: _"Show me a map of float locations"_

- **Location-Based**: Geographic queries
  - Example: _"Show me floats near the equator"_
  - Example: _"What's the temperature in the Indian Ocean?"_

### 2. Advanced NLP Pipeline

```mermaid
graph TD
    A[User Input] --> B[Intent Classifier]
    B --> C[Entity Extractor]
    C --> D{Validate Entities}
    D -->|Valid| E[Dispatcher]
    D -->|Invalid| F[Request Clarification]
    E --> G[SQL Handler]
    E --> H[Semantic Handler]
    E --> I[System Handler]
    G --> J[Query Builder]
    H --> K[RAG Engine]
    I --> L[System Response]
    J --> M[Database]
    K --> N[Vector DB + LLM]
    M --> O[Results]
    N --> O
    L --> O
    O --> P[Response Formatter]
    P --> Q[Client Response]
```

**Intent Categories:**

- `GET_FLOAT_DATA`: Retrieve basic float information
- `GET_PROFILE_DATA`: Get specific profile/cycle data
- `GET_MEASUREMENTS`: Temperature, salinity, pressure queries
- `ANALYZE_TRENDS`: Time-series analysis
- `COMPARE_FLOATS`: Multi-float comparisons
- `LOCATION_QUERY`: Geographic searches
- `ANOMALY_DETECTION`: Identify unusual patterns

### 3. RAG (Retrieval-Augmented Generation)

The system uses a sophisticated RAG engine to provide context-aware responses:

```mermaid
sequenceDiagram
    participant U as User
    participant C as Chat Controller
    participant IC as Intent Classifier
    participant D as Dispatcher
    participant VDB as Vector DB
    participant LLM as Language Model
    participant DB as PostgreSQL

    U->>C: "What's unusual about float 4901412?"
    C->>IC: Classify Intent
    IC->>IC: Extract Entities (float: 4901412)
    IC-->>C: Intent: ANOMALY_DETECTION
    C->>D: Dispatch Query
    D->>DB: Fetch Float Data
    DB-->>D: Profile Data
    D->>VDB: Search Similar Profiles
    VDB-->>D: Context Profiles
    D->>LLM: Generate Analysis + Context
    LLM-->>D: Natural Language Response
    D-->>C: Enhanced Response + Data
    C-->>U: AI Analysis + Visualizations
```

### 4. Interactive Visualization

- **3D Globe**: Three.js-powered interactive Earth with float markers
- **Profile Charts**: Temperature/Salinity/Pressure vs Depth using Plotly.js
- **Time Series**: Historical trends and comparisons
- **Heat Maps**: Spatial distribution of measurements
- **Leaflet Maps**: 2D geographic visualization with clustering

### 5. Real-Time Data Processing

```mermaid
graph LR
    A[FTP Server] -->|Scheduled Fetch| B[ETL Pipeline]
    B --> C[NetCDF Parser]
    C --> D[Data Validator]
    D --> E[PostgreSQL]
    D --> F[Vector DB]
    E --> G[API Layer]
    F --> G
    G --> H[Frontend]
```

---

## 🏗️ System Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React + Vite]
        B[Three.js Globe]
        C[Plotly Charts]
        D[Leaflet Maps]
        E[Chat Interface]
    end

    subgraph "Backend Layer"
        F[Express.js API]
        G[Intent Classifier]
        H[Entity Extractor]
        I[Dispatcher]
        J[RAG Engine]
    end

    subgraph "Data Layer"
        K[(PostgreSQL)]
        L[(ChromaDB)]
        M[LLM API]
    end

    subgraph "ETL Pipeline"
        N[FTP Fetcher]
        O[NetCDF Processor]
        P[Data Validator]
    end

    A --> F
    E --> F
    F --> G
    G --> H
    H --> I
    I --> J
    I --> K
    J --> L
    J --> M
    N --> O
    O --> P
    P --> K
    P --> L
    K --> F
    L --> F
    F --> A
    F --> C
    F --> D
```

### Component Architecture

```mermaid
graph TD
    subgraph "Backend Services"
        A[Chat Controller] --> B[Intent Classifier]
        B --> C[Entity Extractor]
        C --> D[Dispatcher]
        D --> E[SQL Handlers]
        D --> F[Semantic Handlers]
        D --> G[System Handlers]
        F --> H[RAG Engine]
        H --> I[Vector Search]
        H --> J[LLM Client]
    end

    subgraph "Database Layer"
        K[Float Table]
        L[Profile Table]
        M[Measurement Table]
        N[Vector Embeddings]
    end

    E --> K
    E --> L
    E --> M
    F --> N
    I --> N
```

### Database Schema

```mermaid
erDiagram
    FLOATS ||--o{ PROFILES : has
    PROFILES ||--|| MEASUREMENTS : contains

    FLOATS {
        varchar platform_number PK
        varchar project_name
        varchar pi_name
        varchar platform_type
        varchar float_serial_no
        varchar wmo_inst_type
    }

    PROFILES {
        serial id PK
        varchar platform_number FK
        int cycle_number
        varchar direction
        int config_mission_number
        timestamp juld
        float latitude
        float longitude
        varchar position_qc
    }

    MEASUREMENTS {
        int profile_id FK
        float8array pres_adjusted
        float8array temp_adjusted
        float8array psal_adjusted
        varchar8array pres_adjusted_qc
        varchar8array temp_adjusted_qc
        varchar8array psal_adjusted_qc
    }
```

---

## 🔄 Data Flow

### Query Processing Flow

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Frontend
    participant API
    participant Classifier
    participant Dispatcher
    participant Handler
    participant Database
    participant RAG
    participant LLM

    User->>Frontend: Enter Query
    Frontend->>API: POST /api/chat
    API->>Classifier: Classify Intent
    Classifier->>Classifier: Extract Entities
    Classifier-->>API: Intent + Entities
    API->>Dispatcher: Route Request

    alt SQL Query
        Dispatcher->>Handler: SQL Handler
        Handler->>Database: Execute Query
        Database-->>Handler: Raw Data
        Handler->>RAG: Enhance Response
        RAG->>LLM: Generate NL Response
        LLM-->>RAG: Natural Language
        RAG-->>Handler: Enhanced Response
    else Semantic Query
        Dispatcher->>Handler: Semantic Handler
        Handler->>Database: Fetch Context
        Handler->>RAG: Vector Search + Generate
        RAG->>LLM: Analyze + Respond
        LLM-->>RAG: Analysis
        RAG-->>Handler: Enhanced Response
    else System Query
        Dispatcher->>Handler: System Handler
        Handler-->>Dispatcher: System Response
    end

    Handler-->>API: Formatted Response
    API-->>Frontend: JSON Response
    Frontend->>Frontend: Render Charts/Maps
    Frontend-->>User: Display Results
```

### ETL Pipeline Flow

```mermaid
graph TD
    A[Start: Scheduled Task] --> B{Check Schedule}
    B -->|Every 6 Hours| C[Connect to FTP]
    C --> D[List Available Files]
    D --> E[Check Fetched Log]
    E --> F{New Files?}
    F -->|Yes| G[Download NetCDF]
    F -->|No| H[Wait Next Cycle]
    G --> I[Parse NetCDF]
    I --> J[Extract Profiles]
    J --> K[Validate Data]
    K --> L{Valid?}
    L -->|Yes| M[Insert to PostgreSQL]
    L -->|No| N[Log Error]
    M --> O[Generate Embeddings]
    O --> P[Store in ChromaDB]
    P --> Q[Update Fetched Log]
    Q --> H
    N --> H
```

### Frontend State Flow

```mermaid
stateDiagram-v2
    [*] --> SplashScreen
    SplashScreen --> Hero: After 3.5s
    Hero --> ChatInterface

    state ChatInterface {
        [*] --> Idle
        Idle --> Sending: User sends message
        Sending --> Processing: API call
        Processing --> RenderingResponse: Success
        Processing --> Error: Failure
        RenderingResponse --> DisplayingData

        state DisplayingData {
            [*] --> TextResponse
            TextResponse --> Charts
            Charts --> Maps
            Maps --> Globe
        }

        DisplayingData --> Idle
        Error --> Idle
    }
```

---

## 💻 Technology Stack

### Frontend

| Technology             | Purpose                 | Version |
| ---------------------- | ----------------------- | ------- |
| **React**              | UI Framework            | 19.1.1  |
| **Vite**               | Build Tool              | 7.1.7   |
| **Three.js**           | 3D Globe Visualization  | 0.180.0 |
| **@react-three/fiber** | React Three.js Renderer | 9.3.0   |
| **@react-three/drei**  | Three.js Helpers        | 10.7.6  |
| **Plotly.js**          | Scientific Charts       | 3.1.0   |
| **Leaflet**            | 2D Mapping              | 1.9.4   |
| **React Leaflet**      | React Leaflet Wrapper   | 5.0.0   |
| **Tailwind CSS**       | Styling Framework       | 4.1.13  |
| **Axios**              | HTTP Client             | 1.12.2  |
| **React Markdown**     | Markdown Rendering      | 8.0.7   |
| **GSAP**               | Animations              | 3.13.0  |

### Backend

| Technology       | Purpose              | Version |
| ---------------- | -------------------- | ------- |
| **Node.js**      | Runtime              | ≥18.0.0 |
| **Express**      | Web Framework        | 5.1.0   |
| **PostgreSQL**   | Primary Database     | Latest  |
| **Neon DB**      | Serverless Postgres  | 1.0.1   |
| **ChromaDB**     | Vector Database      | 3.0.15  |
| **Groq SDK**     | LLM Integration      | 0.32.0  |
| **Hugging Face** | Embeddings           | 4.8.0   |
| **Axios**        | HTTP Client          | 1.12.2  |
| **CORS**         | Cross-Origin Support | 2.8.5   |
| **dotenv**       | Environment Config   | 17.2.2  |

### ETL Pipeline

| Technology     | Purpose             |
| -------------- | ------------------- |
| **Python 3.x** | Script Language     |
| **netCDF4**    | NetCDF File Parsing |
| **NumPy**      | Array Operations    |
| **ftplib**     | FTP Client          |
| **schedule**   | Task Scheduling     |

### External Services

- **IFREMER FTP**: ARGO float data source
- **Groq API**: Large Language Model
- **Hugging Face**: Sentence embeddings
- **ChromaDB Cloud**: Vector storage

---

## 📦 Installation

### Prerequisites

- **Node.js** ≥ 18.0.0
- **Python** ≥ 3.8
- **PostgreSQL** database
- **npm** or **yarn**

### Backend Setup

```bash
# Navigate to backend directory
cd FloatChat_v1/backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Configure environment variables (see Configuration section)
nano .env

# Initialize database
npm run start
# Then visit: http://localhost:3000/api/init-db

# Start development server
npm run dev
```

### Frontend Setup

```bash
# Navigate to frontend directory
cd FloatChat_v1/frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

### ETL Setup

```bash
# Navigate to ETL directory
cd FloatChat_v1/etl

# Install Python dependencies
pip install netCDF4 numpy pytz schedule

# Run initial fetch
python fetch_ftp.py

# Process NetCDF files
python process_nc.py
```

---

## ⚙️ Configuration

### Backend Environment Variables (.env)

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration (PostgreSQL)
DB_URL=your_neon_db_connection_string
DB_HOST=your_db_host
DB_PORT=5432
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=floatchat

# Vector Database (ChromaDB)
CHROMA_API_KEY=your_chroma_api_key
CHROMA_TENANT=your_chroma_tenant
CHROMA_DATABASE=your_chroma_database

# AI Services
GROQ_API_KEY=your_groq_api_key
HUGGINGFACE_API_KEY=your_huggingface_token

# CORS Origins (comma-separated)
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

### Frontend Configuration

Update the API endpoint in frontend code if needed:

```javascript
// frontend/src/utils/apiDataTransform.js or relevant files
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
```

---

## 🚀 Usage

### Starting the Application

1. **Start Backend Server**

   ```bash
   cd backend
   npm run dev
   ```

   Server runs at: `http://localhost:3000`

2. **Start Frontend Development Server**

   ```bash
   cd frontend
   npm run dev
   ```

   Application runs at: `http://localhost:5173`

3. **Run ETL Pipeline** (Optional - for data updates)
   ```bash
   cd etl
   python fetch_ftp.py
   ```

### Example Queries

#### Basic Queries

```
"Show me data for float 4901412"
"Get information about platform 5906468"
"List all floats in the database"
```

#### Measurement Queries

```
"What's the temperature for float 4901412?"
"Show salinity data for cycle 150"
"Get pressure measurements from float 5905467"
"Plot temperature vs depth for float 4901412"
```

#### Analysis Queries

```
"Compare temperature between floats 4901412 and 5906468"
"What's the trend in salinity for float 4901412?"
"Show me temperature anomalies"
"Analyze the temperature profile for cycle 200"
```

#### Location-Based Queries

```
"Show me floats near the equator"
"What floats are in the Arabian Sea?"
"Display float locations on a map"
```

#### Time-Based Queries

```
"Show me data from September 2024"
"Get temperature readings from last month"
"What profiles were collected in 2024?"
```

---

## 📚 API Documentation

### Base URL

```
http://localhost:3000/api
```

### Endpoints

#### 1. Chat API

**POST** `/api/chat`

Process natural language queries.

**Request:**

```json
{
  "text": "Show me temperature data for float 4901412",
  "sessionId": "optional-session-id"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Show me temperature data for float 4901412",
  "intent": "GET_MEASUREMENTS",
  "confidence": 0.95,
  "entities": {
    "platform_number": "4901412",
    "parameter_type": "temperature"
  },
  "handler_type": "sql",
  "sessionId": "session-123",
  "response": "Here's the temperature data for float 4901412...",
  "data": [...],
  "timestamp": "2026-01-07T10:30:00Z"
}
```

#### 2. Float Data

**GET** `/api/floats`

List all floats.

**Query Parameters:**

- `limit`: Number of results (default: 100)
- `offset`: Pagination offset

**Response:**

```json
{
  "success": true,
  "data": [
    {
      "platform_number": "4901412",
      "project_name": "ARGO INDIA",
      "pi_name": "JOHN DOE",
      "platform_type": "ARVOR",
      "float_serial_no": "12345",
      "wmo_inst_type": "846"
    }
  ]
}
```

**GET** `/api/floats/:platform_number`

Get specific float details.

#### 3. Profile Data

**GET** `/api/profiles/:platform_number`

Get all profiles for a float.

**Query Parameters:**

- `cycle`: Specific cycle number
- `start_date`: Start date filter
- `end_date`: End date filter

#### 4. Measurements

**GET** `/api/measurements/:profile_id`

Get measurement data for a profile.

#### 5. Bulk Operations

**POST** `/api/bulk/floats`

Bulk insert float data (used by ETL).

#### 6. Embeddings

**POST** `/api/embeddings/generate`

Generate embeddings for profiles.

**POST** `/api/embeddings/search`

Semantic search in vector database.

---

## 🔄 ETL Pipeline

### Architecture

```mermaid
graph LR
    A[FTP Server<br/>IFREMER] -->|fetch_ftp.py| B[Raw NetCDF Files]
    B -->|process_nc.py| C[Parsed JSON Data]
    C -->|Validation| D{Quality Check}
    D -->|Pass| E[PostgreSQL Insert]
    D -->|Fail| F[Error Log]
    E --> G[Generate Embeddings]
    G --> H[ChromaDB Insert]
    H --> I[Update Logs]
```

### 1. FTP Fetcher (`fetch_ftp.py`)

**Purpose**: Automatically download new NetCDF files from IFREMER ARGO FTP server.

**Features**:

- Scheduled fetching (configurable intervals)
- Incremental downloads (tracks fetched files)
- Date-based directory navigation
- Error handling and retry logic
- IST timezone support

**Configuration**:

```python
# In fetch_ftp.py
base_url = "ftp.ifremer.fr"
base_path = "/ifremer/argo/geo/indian_ocean"
schedule_interval = "6 hours"  # Configurable
```

**Usage**:

```bash
# Run once
python fetch_ftp.py

# Run as daemon (scheduled)
python fetch_ftp.py --daemon

# Fetch specific date range
python fetch_ftp.py --start-date 2024-09-01 --end-date 2024-09-30
```

### 2. NetCDF Processor (`process_nc.py`)

**Purpose**: Parse NetCDF files and extract oceanographic data.

**Process**:

1. Open NetCDF file
2. Extract metadata (float info, location, date)
3. Extract measurements (temperature, salinity, pressure)
4. Validate QC flags
5. Generate JSON output
6. Log processing status

**Data Extraction**:

- Float metadata (WMO ID, project, PI)
- Profile information (cycle, date, location)
- Measurement arrays (temp, salinity, pressure)
- QC flags for quality assurance

**Output Format**:

```json
{
  "floats": {
    "4901412": {
      "platform_number": "4901412",
      "project_name": "ARGO INDIA",
      "pi_name": "DOE, JOHN"
    }
  },
  "combined_data": [
    {
      "platform_number": "4901412",
      "cycle_number": 150,
      "latitude": 10.5,
      "longitude": 75.3,
      "juld": "2024-09-15T12:00:00Z",
      "temp_adjusted": [28.5, 27.8, 26.3, ...],
      "pres_adjusted": [10, 20, 30, ...],
      "psal_adjusted": [35.2, 35.1, 35.0, ...]
    }
  ]
}
```

### 3. Data Validation

**Quality Checks**:

- Non-null platform numbers
- Valid latitude/longitude ranges
- QC flag validation (good/probably good)
- Array length consistency
- Timestamp validation

### 4. Database Population

**Insertion Order**:

1. Floats table (if not exists)
2. Profiles table (unique platform + cycle)
3. Measurements table (linked to profiles)

**Deduplication**:

- Uses `UNIQUE` constraint on (platform_number, cycle_number)
- `ON CONFLICT DO NOTHING` for idempotent inserts

---

## 🗂️ Project Structure

```
FloatChat_v1/
│
├── backend/                      # Express.js Backend
│   ├── src/
│   │   ├── app.js               # Main application entry
│   │   ├── config.js            # Configuration loader
│   │   │
│   │   ├── config/              # Configuration files
│   │   │   ├── intents.js       # Intent definitions
│   │   │   └── queryTemplates.js # SQL query templates
│   │   │
│   │   ├── controllers/         # Route controllers
│   │   │   ├── chatController.js        # Chat endpoint logic
│   │   │   ├── floatController.js       # Float CRUD operations
│   │   │   ├── profileController.js     # Profile operations
│   │   │   ├── measureController.js     # Measurement queries
│   │   │   ├── bulkController.js        # Bulk data operations
│   │   │   └── embeddingController.js   # Vector operations
│   │   │
│   │   ├── db/                  # Database clients
│   │   │   ├── postgres.js      # PostgreSQL connection
│   │   │   ├── vector.js        # ChromaDB connection
│   │   │   └── queries.js       # SQL query builders
│   │   │
│   │   ├── handlers/            # Intent handlers
│   │   │   ├── sqlHandlers.js       # Direct SQL queries
│   │   │   ├── semanticHandlers.js  # RAG-enhanced queries
│   │   │   └── systemHandlers.js    # System responses
│   │   │
│   │   ├── middleware/          # Express middleware
│   │   │   └── errorHandler.js  # Global error handling
│   │   │
│   │   ├── routes/              # API routes
│   │   │   ├── chat.js          # Chat endpoints
│   │   │   ├── floats.js        # Float endpoints
│   │   │   ├── profiles.js      # Profile endpoints
│   │   │   ├── measure.js       # Measurement endpoints
│   │   │   ├── bulk.js          # Bulk operation endpoints
│   │   │   └── embeddings.js    # Embedding endpoints
│   │   │
│   │   ├── services/            # Core services
│   │   │   ├── intentClassifier.js  # NLP intent classification
│   │   │   ├── entityExtractor.js   # Entity extraction
│   │   │   ├── dispatcher.js        # Request routing
│   │   │   ├── ragEngine.js         # RAG implementation
│   │   │   └── embeddingService.js  # Vector embedding generation
│   │   │
│   │   └── utils/               # Utility functions
│   │       ├── ApiError.js      # Error class
│   │       ├── helpers.js       # Helper functions
│   │       ├── llmClient.js     # LLM API client
│   │       └── seed.js          # Database seeding
│   │
│   ├── .env                     # Environment variables
│   ├── .gitignore              # Git ignore rules
│   └── package.json            # Dependencies
│
├── frontend/                    # React Frontend
│   ├── src/
│   │   ├── main.jsx            # Application entry
│   │   ├── App.jsx             # Root component
│   │   │
│   │   ├── components/         # React components
│   │   │   ├── SplashScreen.jsx    # Loading screen
│   │   │   ├── Hero.jsx            # Main layout
│   │   │   ├── Header.jsx          # Top navigation
│   │   │   ├── ChatInterface.jsx   # Chat UI
│   │   │   ├── Globe.jsx           # 3D Earth visualization
│   │   │   ├── MapComponent.jsx    # 2D Leaflet map
│   │   │   ├── ChartComponent.jsx  # Plotly charts
│   │   │   ├── SidePanel.jsx       # Left sidebar
│   │   │   └── RightPanel.jsx      # Right data panel
│   │   │
│   │   ├── utils/              # Utility functions
│   │   │   └── apiDataTransform.js # API data transformers
│   │   │
│   │   ├── assets/             # Static assets
│   │   │   └── textures/       # Globe textures
│   │   │
│   │   ├── App.css             # Component styles
│   │   └── index.css           # Global styles
│   │
│   ├── public/                 # Public assets
│   ├── index.html              # HTML template
│   ├── vite.config.js          # Vite configuration
│   ├── eslint.config.js        # ESLint rules
│   └── package.json            # Dependencies
│
├── etl/                        # ETL Pipeline
│   ├── fetch_ftp.py           # FTP data fetcher
│   ├── process_nc.py          # NetCDF processor
│   ├── utils.py               # Utility functions
│   └── logs/
│       └── fetched_files.json # Fetch history log
│
├── data/                       # Data storage
│   ├── raw/                   # Raw NetCDF files
│   ├── processed/             # Processed JSON
│   └── json/                  # Intermediate JSON
│
└── README.md                   # This file
```

---

## 🎯 Key Features Explained

### 1. Intent Classification System

The intent classifier uses an LLM to understand user queries:

```javascript
// backend/src/services/intentClassifier.js
// Classifies queries into intents like:
// - GET_FLOAT_DATA: Basic float info
// - GET_MEASUREMENTS: Temperature/Salinity/Pressure
// - ANALYZE_TRENDS: Time-series analysis
// - COMPARE_FLOATS: Multi-float comparison
```

**Classification Process**:

1. Parse user query
2. Compare against intent definitions
3. Extract confidence score
4. Identify required entities
5. Validate entity presence

### 2. Entity Extraction

Extracts key information from queries:

```javascript
// Entities extracted:
// - platform_number: Float identifier (WMO ID)
// - cycle_number: Specific cycle/profile
// - parameter_type: temp/salinity/pressure
// - date_range: Time period
// - location: Geographic area
```

### 3. Dispatcher Pattern

Routes requests to appropriate handlers:

```mermaid
graph TD
    A[Dispatcher] --> B{Handler Type}
    B -->|sql| C[SQL Handler]
    B -->|semantic| D[Semantic Handler]
    B -->|system| E[System Handler]
    C --> F[Query Database]
    D --> G[RAG Engine]
    E --> H[System Response]
```

### 4. RAG Engine

Enhances responses with context and natural language:

**Components**:

- **Vector Search**: Find similar profiles using embeddings
- **Context Building**: Gather relevant oceanographic context
- **LLM Generation**: Create natural language responses
- **Data Formatting**: Prepare charts and visualizations

**Process**:

1. Receive query results from database
2. Generate embeddings for query context
3. Search ChromaDB for similar profiles
4. Combine database results + vector context
5. Send to LLM for natural language generation
6. Format response with data + narrative

### 5. Session Management

Maintains conversation context:

```javascript
// Session stores:
// - Conversation history
// - Previously mentioned floats
// - Active filters
// - User preferences
```

### 6. Data Visualization Pipeline

```mermaid
graph LR
    A[API Response] --> B[Data Transformer]
    B --> C{Chart Type}
    C -->|Profile| D[Depth vs Parameter]
    C -->|Time Series| E[Date vs Parameter]
    C -->|Comparison| F[Multi-Float Chart]
    D --> G[Plotly Render]
    E --> G
    F --> G
```

---

## 🧪 Testing

### Manual Testing

```bash
# Test health endpoint
curl http://localhost:3000/

# Test chat endpoint
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"text": "Show me data for float 4901412"}'

# Test float endpoint
curl http://localhost:3000/api/floats
```

### Example Test Queries

1. **Basic Retrieval**

   - "Show me float 4901412"
   - "Get all floats"

2. **Measurements**

   - "Temperature data for float 4901412"
   - "Plot salinity vs depth"

3. **Analysis**

   - "Compare temperature between floats 4901412 and 5906468"
   - "What's unusual about this profile?"

4. **Location**
   - "Show me floats near India"
   - "Map float locations"

---

## 🔐 Security Considerations

1. **API Keys**: Store in `.env`, never commit to version control
2. **CORS**: Configure allowed origins appropriately
3. **Input Validation**: Validate all user inputs
4. **SQL Injection**: Use parameterized queries
5. **Rate Limiting**: Implement for production
6. **Authentication**: Add JWT/OAuth for production

---

## 🚀 Deployment

### Production Build

```bash
# Backend
cd backend
npm install --production
npm start

# Frontend
cd frontend
npm run build
# Serve dist/ folder with nginx/apache
```

### Environment Variables (Production)

Update `.env` with production values:

- Database connection strings
- API keys
- CORS origins
- Port configurations

### Docker Support (Future Enhancement)

```dockerfile
# Example Dockerfile structure
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 📈 Performance Optimization

### Backend

- Connection pooling for database
- Caching frequently accessed data
- Lazy loading of handlers
- Query optimization
- Rate limiting

### Frontend

- Code splitting
- Lazy loading components
- Memoization of expensive operations
- Virtual scrolling for large datasets
- Image optimization

---

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

### Code Style

- **Backend**: Follow Airbnb JavaScript style
- **Frontend**: Use ESLint configuration provided
- **Python**: Follow PEP 8 guidelines

---

## 📄 License

This project is licensed under the ISC License.

---

## 👥 Authors

- **FloatChat Team** - Initial work and development

---

## 🙏 Acknowledgments

- **IFREMER** for providing ARGO float data
- **ARGO Program** for oceanographic research
- **Open-source community** for amazing tools and libraries

---

## 📞 Support

For issues and questions:

- Open an issue on GitHub
- Contact the development team

---

## 🗺️ Roadmap

### Version 1.1 (Planned)

- [ ] User authentication
- [ ] Saved queries and favorites
- [ ] Export functionality (CSV, PDF)
- [ ] Advanced filtering UI
- [ ] Multi-language support

### Version 2.0 (Future)

- [ ] Machine learning predictions
- [ ] Custom dashboards
- [ ] Real-time data streaming
- [ ] Mobile application
- [ ] Collaborative features

---

<div align="center">

**Built with ❤️ for Ocean Science**

[⬆ Back to Top](#floatchat-v1-)

</div>
