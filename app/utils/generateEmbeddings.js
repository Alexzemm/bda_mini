import { pipeline } from '@xenova/transformers';

let embedder = null;

/**
 * Generate embeddings for a given text using Xenova Transformers.
 * @param {string} text - The text to embed.
 * @returns {Promise<Array<number>>} - The embedding vector.
 */
export async function generateEmbeddings(text) {
    try {
        // Initialize model on first call
        if (!embedder) {
            console.log("Loading embedding model...");
            // This model is similar to nomic-embed and works great for embeddings
            embedder = await pipeline(
                'feature-extraction', 
                'Xenova/all-MiniLM-L6-v2'
            );
            console.log("Model loaded successfully!");
        }

        // Generate embeddings
        const output = await embedder(text, { 
            pooling: 'mean', 
            normalize: true 
        });
        
        // Convert to regular array and return
        return Array.from(output.data);
        
    } catch (error) {
        console.error("Error generating embeddings:", error);
        throw new Error('Failed to generate embedding: ' + error.message);
    }
}

/**
 * Generate embeddings for multiple texts (batch processing)
 * @param {string[]} texts - Array of texts to embed
 * @returns {Promise<Array<Array<number>>>} - Array of embedding vectors
 */
export async function generateBatchEmbeddings(texts) {
    try {
        if (!embedder) {
            embedder = await pipeline(
                'feature-extraction', 
                'Xenova/all-MiniLM-L6-v2'
            );
        }

        const embeddings = await Promise.all(
            texts.map(text => generateEmbeddings(text))
        );

        return embeddings;
        
    } catch (error) {
        console.error("Error generating batch embeddings:", error);
        throw error;
    }
}