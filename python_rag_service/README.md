# Python RAG Service Setup

This Python FastAPI service handles embedding generation and semantic search for the RAG chatbot.

## Installation

1. **Install Python dependencies:**
```bash
cd python_rag_service
pip install -r requirements.txt
```

2. **Configure MongoDB connection:**

Edit `app.py` and update:
```python
DB_NAME = 'your_database_name'  # Replace with your actual MongoDB database name
```

Or set environment variables:
```bash
export MONGO_URI="mongodb://localhost:27017/"
export DB_NAME="your_database_name"
```

3. **Start the Python service:**
```bash
python app.py
```

The service will run on `http://localhost:8000`

## Usage

### Test the service:
```bash
# Check if service is running
curl http://localhost:8000

# Test embedding generation
curl -X POST http://localhost:8000/generate-embedding \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello world"}'

# Test search
curl -X POST http://localhost:8000/search \
  -H "Content-Type: application/json" \
  -d '{"query": "What is the pricing?"}'
```

## Running Both Services

1. **Terminal 1 - Python Service:**
```bash
cd python_rag_service
python app.py
```

2. **Terminal 2 - Next.js App:**
```bash
npm run dev
```

## API Endpoints

- `GET /` - Health check
- `POST /generate-embedding` - Generate embedding for single text
- `POST /generate-embeddings-batch` - Generate embeddings for multiple texts
- `POST /search` - Semantic search across knowledge base

## Environment Variables

- `MONGO_URI` - MongoDB connection string (default: `mongodb://localhost:27017/`)
- `DB_NAME` - Database name (default: `your_db_name`)
- `PYTHON_SERVICE_URL` - Python service URL for Next.js to call (default: `http://localhost:8000`)

## Benefits of Python Service

1. **Better RAG ecosystem:** Access to sentence-transformers, LangChain, FAISS, etc.
2. **Faster embeddings:** sentence-transformers is more optimized than Xenova
3. **Better model support:** Easy to swap models or use different embedding strategies
4. **Scalable:** Can deploy Python service separately and scale independently

## Troubleshooting

### Port already in use:
```bash
# Kill process on port 8000
# Windows:
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Linux/Mac:
lsof -ti:8000 | xargs kill -9
```

### Module not found:
```bash
pip install -r requirements.txt --upgrade
```

### MongoDB connection issues:
- Ensure MongoDB is running
- Check connection string and database name
- Verify MongoDB has the `knowledgefiles` collection
