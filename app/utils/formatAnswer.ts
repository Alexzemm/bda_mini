// Markdown-like formatting for semantic search answers
let marked: (input: string) => string;
const markedModule = require('marked');
if (typeof markedModule === 'function') {
	marked = markedModule;
} else if (typeof markedModule.marked === 'function') {
	marked = markedModule.marked;
} else if (typeof markedModule.parse === 'function') {
	marked = markedModule.parse;
} else {
	throw new Error('Could not resolve marked function');
}

export function formatAnswer(text: string): string {
	if (typeof text !== 'string' || !text.trim()) return '';
	function addLogicalLineBreaks(txt: string): string {
		// Step 1: Add line breaks after periods/exclamation/question marks followed by space and capital
		txt = txt.replace(/([.!?])\s+(?=[A-Z])/g, '$1\n');
		
		// Step 2: Fix numbered lists - undo break after "1." "2." etc.
		txt = txt.replace(/(\d+)\.\n([A-Z])/g, '$1. $2');
		
		// Step 3: Add line breaks before likely section headers (multiple capitals in sequence)
		txt = txt.replace(/([a-z])\s+([A-Z][a-z]+\s+[A-Z][a-z]+\s+[A-Z])/g, '$1\n\n$2');
		
		// Step 4: Add breaks after commas before multi-word titles
		txt = txt.replace(/,\s+(?=[A-Z][a-z]+\s+[A-Z])/g, ',\n');
		
		// Step 5: Format as Markdown headers (## for 3+ word titles)
		const lines = txt.split('\n');
		const formatted = lines.map(line => {
			const trimmed = line.trim();
			
			// Check if line is a header (3+ capitalized words, short line)
			const headerMatch = trimmed.match(/^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){2,})$/);
			if (headerMatch && trimmed.length < 60) {
				return '## ' + trimmed;
			}
			
			// Check if tier label
			if (trimmed.match(/^[A-Z][\-A-Z]*\s+Tier\s*\(/)) {
				return '### ' + trimmed;
			}
			
			// Check if key-value pair (Word Word : value)
			const kvMatch = trimmed.match(/^([A-Z][a-z]+(?:\s+[A-Z&][a-z]*)*)\s*:\s*(.+)$/);
			if (kvMatch) {
				return '- **' + kvMatch[1] + '**: ' + kvMatch[2];
			}
			
			return line;
		});
		
		return formatted.join('\n');
	}

	let formatted = addLogicalLineBreaks(text.trim());
	formatted = formatted.replace(/\r\n/g, '\n');

	// If marked fails or returns empty, fallback to basic paragraph formatting
	let html = '';
	try {
		html = marked(formatted);
	} catch (e) {
		html = '';
	}
	if (!html || !html.trim()) {
		// Fallback: wrap each line in <p>
		html = formatted.split(/\n+/).map(l => l.trim() ? `<p>${l}</p>` : '').join('');
	}
	return html;
}
