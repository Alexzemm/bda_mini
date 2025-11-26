import mongoose from 'mongoose';

const KnowledgeFileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
  },
  fileType: {
    type: String, // 'pdf', 'docx', 'csv'
    required: true,
    enum: ['pdf', 'docx', 'csv'],
  },
  fileUrl: {
    type: String, // where it's stored (e.g., S3, local path)
    required: true,
  },
  textContent: {
    type: String, // extracted text from the file
  },
  chunks: [
    {
      text: { type: String, required: true },
      embedding: { type: [Number], required: true }, // vector embedding
    }
  ],
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

export default mongoose.models.KnowledgeFile || mongoose.model('KnowledgeFile', KnowledgeFileSchema);
