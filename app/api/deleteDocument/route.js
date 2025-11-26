import dbConnect from '@/config/db.mjs';
import KnowledgeFile from '@/models/knowledgeFile.mjs';
import { NextResponse } from 'next/server';

export const POST = async (req) => {
  try {
    await dbConnect();
    const { filename } = await req.json();
    if (!filename) {
      return NextResponse.json({ error: 'No filename provided.' }, { status: 400 });
    }
    // Delete the document by filename
    const result = await KnowledgeFile.deleteOne({ filename });
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete Error:', error);
    return NextResponse.json({ error: 'Failed to delete document.' }, { status: 500 });
  }
};
