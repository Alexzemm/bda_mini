import fs from 'fs';
import path from 'path';
import KnowledgeFile from '@/models/knowledgeFile.mjs';
import dbConnect from '@/config/db.mjs';
import { NextResponse } from 'next/server';
import { generateEmbeddings } from '@/app/utils/generateEmbeddings.js';
import { extractText } from '@/app/utils/textParser.js';

// Set up PDF.js worker (if needed by extractText)
import { GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export const POST = async (req) => {
  try {
    await dbConnect();

    const formData = await req.formData();
    const file = formData.get('file');

    console.log('Uploaded File:', file); // Debug log for file object

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Ensure uploads directory exists
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const fileName = `${timestamp}-${file.name}`;
    const filePath = path.join(uploadDir, fileName);

    // Convert file to buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    fs.writeFileSync(filePath, buffer);

    const fileType = path.extname(file.name).slice(1);
    console.log('File Type:', fileType); // Debug log for file type
    console.log('File Path:', filePath); // Debug log for file path

    // Validate file type
    if (!['pdf', 'docx', 'csv'].includes(fileType)) {
      fs.unlinkSync(filePath); // Clean up uploaded file
      return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
    }

    try {
      const paragraphs = await extractText(filePath, fileType); // Now returns array of paragraphs

      // Group small paragraphs and split large ones for optimal chunk size (150-300 words)
      function optimizeChunks(paragraphs, minWords = 50, maxWords = 300) {
        const chunks = [];
        let currentChunk = '';
        let currentWordCount = 0;

        for (const paragraph of paragraphs) {
          const paraWordCount = paragraph.split(/\s+/).length;
          
          // If paragraph is too large, split it into sentences
          if (paraWordCount > maxWords) {
            // Save current chunk if exists
            if (currentChunk.trim()) {
              chunks.push(currentChunk.trim());
              currentChunk = '';
              currentWordCount = 0;
            }
            
            // Split large paragraph by sentences
            const sentences = paragraph.split(/(?<=[.?!])\s+/);
            let sentenceChunk = '';
            let sentenceWordCount = 0;
            
            for (const sentence of sentences) {
              const sentWordCount = sentence.split(/\s+/).length;
              if (sentenceWordCount + sentWordCount > maxWords && sentenceChunk) {
                chunks.push(sentenceChunk.trim());
                sentenceChunk = sentence + ' ';
                sentenceWordCount = sentWordCount;
              } else {
                sentenceChunk += sentence + ' ';
                sentenceWordCount += sentWordCount;
              }
            }
            if (sentenceChunk.trim()) chunks.push(sentenceChunk.trim());
            continue;
          }
          
          // If adding this paragraph exceeds max, save current and start new
          if (currentWordCount + paraWordCount > maxWords && currentChunk) {
            chunks.push(currentChunk.trim());
            currentChunk = paragraph + '\n\n';
            currentWordCount = paraWordCount;
          } 
          // If current chunk is too small, keep adding
          else if (currentWordCount < minWords) {
            currentChunk += paragraph + '\n\n';
            currentWordCount += paraWordCount;
          }
          // Optimal size reached, save and start new
          else {
            chunks.push(currentChunk.trim());
            currentChunk = paragraph + '\n\n';
            currentWordCount = paraWordCount;
          }
        }
        
        // Add last chunk
        if (currentChunk.trim()) chunks.push(currentChunk.trim());
        
        return chunks.filter(chunk => chunk && chunk.trim().length > 0);
      }

      const textChunks = optimizeChunks(paragraphs, 50, 300);
      
      console.log(`Processing ${textChunks.length} chunks...`);
      
      // Call Python service for batch embedding generation
      const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';
      const embeddingResponse = await fetch(`${PYTHON_SERVICE_URL}/generate-embeddings-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: textChunks })
      });
      
      if (!embeddingResponse.ok) {
        throw new Error('Python service embedding generation failed');
      }
      
      const { embeddings } = await embeddingResponse.json();
      const chunkEmbeddings = textChunks.map((chunk, idx) => ({
        text: chunk,
        embedding: embeddings[idx]
      }));

      // Save to MongoDB
      const knowledgeFile = new KnowledgeFile({
        filename: file.name,
        fileType,
        fileUrl: filePath, // local path
        textContent: paragraphs.join('\n\n'), // Join paragraphs for full text storage
        chunks: chunkEmbeddings,
        // uploadedBy: req.user?._id // Uncomment and set if user info is available
      });
      await knowledgeFile.save();
      
      // Clean up uploaded file after processing
      fs.unlinkSync(filePath);
      
      return NextResponse.json({ 
        success: true, 
        paragraphCount: paragraphs.length,
        chunkCount: chunkEmbeddings.length,
        chunks: chunkEmbeddings 
      });
    } catch (textError) {
      console.error('Text Extraction Error:', textError);
      fs.unlinkSync(filePath); // Clean up uploaded file
      return NextResponse.json({ error: 'Text extraction failed' }, { status: 500 });
    }
  } catch (error) {
    console.error('Upload Error:', error);
    return NextResponse.json({ error: 'File upload error' }, { status: 500 });
  }
};