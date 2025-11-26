import dbConnect from '@/config/db.mjs';
import KnowledgeFile from '@/models/knowledgeFile.mjs';
import { generateEmbeddings } from '@/app/utils/generateEmbeddings.js';
import { NextResponse } from 'next/server';

export const POST = async (req) => {
  try {
    await dbConnect();
    const { query } = await req.json();
    if (!query) {
      return NextResponse.json({ error: 'No query provided' }, { status: 400 });
    }

    // Generate embedding for the original query
    const queryEmbedding = await generateEmbeddings(query);

    // Fetch all knowledge files and their chunks
    const files = await KnowledgeFile.find({}, 'filename fileType fileUrl chunks');

    // Pure semantic search: cosine similarity only
    function cosineSimilarity(a, b) {
      const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
      const normA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
      const normB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
      return dot / (normA * normB);
    }

    const SIMILARITY_THRESHOLD = 0.3; // minimum similarity to consider

    // Collect all chunks above threshold
    let results = [];
    for (const file of files) {
      for (const chunk of file.chunks) {
        const semanticScore = cosineSimilarity(queryEmbedding, chunk.embedding);
        if (semanticScore < SIMILARITY_THRESHOLD) continue;
        results.push({
          text: chunk.text,
          semanticScore,
          source: {
            metadata: {
              filename: file.filename,
            }
          }
        });
      }
    }
    // Sort by semantic score descending
    results.sort((a, b) => b.semanticScore - a.semanticScore);
    // Take top 3
    const topResults = results.slice(0, 3);

    if (topResults.length === 0) {
      return NextResponse.json({ 
        answers: ['No relevant information found in the knowledge base.'],
        sources: [],
        confidence: 0 
      });
    }

    // Format answers and sources
    const answers = topResults.map(result => {
      const chunkWordCount = result.text.split(/\s+/).length;
      let answerText = '';
      let chunkSentences = result.text.match(/[^.!?]+[.!?:]+|[^.!?]+$/g) || [result.text];
      if (chunkWordCount <= 400) {
        answerText = result.text.trim();
      } else {
        answerText = chunkSentences.slice(0, 3).join(' ').trim();
      }
      return answerText;
    });
    const sources = topResults.map(result => result.source);
    const confidences = topResults.map(result => Math.round(result.semanticScore * 100));

    return NextResponse.json({ 
      answers,
      sources,
      confidences,
      matchScores: topResults.map(r => r.semanticScore.toFixed(3)),
    });
  } catch (error) {
    console.error('Search Error:', error);
    return NextResponse.json({ 
      error: 'Search failed', 
      details: error.message 
    }, { status: 500 });
  }
};