from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from pymongo import MongoClient
import numpy as np
from typing import List, Optional
import os
from dotenv import load_dotenv
from format_answer import format_answer

# Load environment variables from .env file
load_dotenv()

app = FastAPI()

# Allow CORS for Next.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load embedding model once (cached globally)
print("Loading embedding model...")
model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
print("Model loaded successfully!")

# MongoDB connection
MONGO_URI = os.getenv('MONGODB_URI', os.getenv('MONGO_URI', 'mongodb://localhost:27017/'))
# Extract database name from URI or use environment variable
if 'MONGODB_URI' in os.environ and '/' in os.environ['MONGODB_URI']:
    DB_NAME = os.environ['MONGODB_URI'].split('/')[-1].split('?')[0]
    if not DB_NAME:
        DB_NAME = os.getenv('DB_NAME', 'test')
else:
    DB_NAME = os.getenv('DB_NAME', 'test')

print(f"Connecting to MongoDB: {MONGO_URI}")
print(f"Using database: {DB_NAME}")

try:
    # Add tlsAllowInvalidCertificates for SSL issues
    client = MongoClient(
        MONGO_URI,
        tlsAllowInvalidCertificates=True,
        serverSelectionTimeoutMS=5000
    )
    db = client[DB_NAME]
    collection = db['knowledgefiles']
    # Test connection
    client.server_info()
    print("MongoDB connected successfully!")
except Exception as e:
    print(f"MongoDB connection error: {e}")
    print("Make sure MongoDB is running and connection details are correct")

class QueryRequest(BaseModel):
    query: str

class EmbeddingRequest(BaseModel):
    text: str

class BatchEmbeddingRequest(BaseModel):
    texts: List[str]

class FormatRequest(BaseModel):
    text: str

def cosine_similarity(a, b):
    """Calculate cosine similarity between two vectors"""
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

@app.get("/")
def root():
    return {"status": "Python RAG Service is running"}

@app.post("/generate-embedding")
def generate_embedding(request: EmbeddingRequest):
    """Generate embedding for a single text"""
    try:
        embedding = model.encode(request.text).tolist()
        return {"embedding": embedding}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Embedding generation failed: {str(e)}")

@app.post("/generate-embeddings-batch")
def generate_embeddings_batch(request: BatchEmbeddingRequest):
    """Generate embeddings for multiple texts (batch processing)"""
    try:
        embeddings = model.encode(request.texts).tolist()
        return {"embeddings": embeddings}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch embedding generation failed: {str(e)}")

@app.post("/format-answer")
def format_answer_endpoint(request: FormatRequest):
    """Format raw text into structured HTML"""
    try:
        formatted_html = format_answer(request.text)
        return {"formatted": formatted_html}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Formatting failed: {str(e)}")

@app.post("/search")
def search(request: QueryRequest):
    """Search for relevant chunks using semantic similarity"""
    try:
        print(f"Received search query: {request.query}")
        
        # Generate query embedding
        query_embedding = model.encode(request.query)
        print(f"Generated query embedding with shape: {query_embedding.shape}")
        
        # Fetch all documents with embeddings from MongoDB
        documents = list(collection.find({}))
        print(f"Found {len(documents)} documents in database")
        
        if not documents:
            return {
                'answers': ['No documents found in the knowledge base.'],
                'sources': [],
                'confidences': [0],
                'matchScores': []
            }
        
        results = []
        SIMILARITY_THRESHOLD = 0.3
        
        # Calculate similarity for each chunk
        for doc in documents:
            chunks = doc.get('chunks', [])
            print(f"Processing document '{doc.get('filename')}' with {len(chunks)} chunks")
            
            for idx, chunk in enumerate(chunks):
                try:
                    chunk_embedding = np.array(chunk['embedding'])
                    score = cosine_similarity(query_embedding, chunk_embedding)
                    
                    if score > SIMILARITY_THRESHOLD:
                        results.append({
                            'text': chunk['text'],
                            'score': float(score),
                            'source': {
                                'metadata': {
                                    'filename': doc['filename']
                                }
                            }
                        })
                except Exception as chunk_error:
                    print(f"Error processing chunk {idx}: {chunk_error}")
                    continue
        
        print(f"Found {len(results)} results above threshold")
        
        if not results:
            return {
                'answers': ['No relevant information found in the knowledge base.'],
                'sources': [],
                'confidences': [0],
                'matchScores': []
            }
        
        # Sort by score (descending) and return top 3
        results.sort(key=lambda x: x['score'], reverse=True)
        top_3 = results[:3]
        
        # Format answers using Python formatter
        formatted_answers = []
        for r in top_3:
            text = r['text']
            word_count = len(text.split())
            if word_count <= 400:
                # Format with Python formatter
                formatted_answers.append(format_answer(text.strip()))
            else:
                # Return first 3 sentences for large chunks, then format
                sentences = text.split('. ')[:3]
                formatted_answers.append(format_answer('. '.join(sentences).strip()))
        
        return {
            'answers': formatted_answers,
            'sources': [r['source'] for r in top_3],
            'confidences': [int(r['score'] * 100) for r in top_3],
            'matchScores': [f"{r['score']:.3f}" for r in top_3]
        }
    
    except Exception as e:
        print(f"Search error: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    print("Starting Python RAG Service on http://localhost:8000")
    uvicorn.run(app, host="0.0.0.0", port=8000)
