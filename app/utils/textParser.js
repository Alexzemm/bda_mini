import fs from 'fs';
import path from 'path';
import Sbd from 'sbd';
import mammoth from 'mammoth';
import { parse } from 'csv-parse';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';

// Set up PDF.js worker
GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

/**
 * Extract text from PDF, DOCX, or CSV files and return as paragraphs.
 * @param {string} filePath - Path to the file.
 * @param {string} fileType - File extension (pdf, docx, csv).
 * @returns {Promise<string[]>} - Array of paragraphs (each as a string).
 */
export async function extractText(filePath, fileType) {
  let textContent = '';
  let paragraphs = [];
  if (fileType === 'pdf') {
    const pdfBytes = fs.readFileSync(filePath);
    const pdfDoc = await getDocument({ data: new Uint8Array(pdfBytes) }).promise;
    const numPages = pdfDoc.numPages;
    for (let i = 1; i <= numPages; i++) {
      const page = await pdfDoc.getPage(i);
      const textContent_page = await page.getTextContent();
      const pageText = textContent_page.items.map(item => item.str).join(' ');
      textContent += pageText + ' ';
    }
    // Use sbd sentence splitter for robust sentence detection
    let sentences = Sbd.sentences(textContent, {
      newline_boundaries: true,
      sanitize: true,
      allowed_tags: false,
      abbreviations: null
    });
    const chunkSize = 10; // Number of sentences per chunk
    for (let i = 0; i < sentences.length; i += chunkSize) {
      const chunk = sentences.slice(i, i + chunkSize).join(' ').replace(/\s+/g, ' ').trim();
      if (chunk.length > 0) paragraphs.push(chunk);
    }
  } else if (fileType === 'docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    textContent = result.value;
    paragraphs = textContent
      .split(/\n\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 0);
  } else if (fileType === 'csv') {
    const csvData = fs.readFileSync(filePath, 'utf-8');
    const records = [];
    await new Promise((resolve, reject) => {
      parse(csvData, { columns: true }, (err, rows) => {
        if (err) reject(err);
        records.push(...rows);
        resolve();
      });
    });
    textContent = records.map((row) => Object.values(row).join(' ')).join('\n');
    paragraphs = textContent
      .split(/\n\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 0);
  }
  return paragraphs;
}
