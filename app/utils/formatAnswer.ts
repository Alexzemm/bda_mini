/**
 * Passthrough function for answer formatting.
 * All formatting is now handled by the Python service.
 * This function just returns the already-formatted HTML from Python.
 */
export function formatAnswer(text: string): string {
	if (typeof text !== 'string') return '';
	// Python service returns pre-formatted HTML
	return text;
}
