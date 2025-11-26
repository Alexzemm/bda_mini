import dbConnect from '@/config/db.mjs';
import KnowledgeFile from '@/models/knowledgeFile.mjs';
import { NextResponse } from 'next/server';

export const GET = async () => {
  try {
    await dbConnect();
    // Fetch all file names from the knowledge base
    const files = await KnowledgeFile.find({}, 'filename');
    const fileNames = files.map(f => f.filename);
    return NextResponse.json({ files: fileNames });
  } catch (error) {
    console.error('Error fetching files:', error);
    return NextResponse.json({ error: 'Failed to fetch files.' }, { status: 500 });
  }
};
