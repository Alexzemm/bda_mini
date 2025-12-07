"""
LLM-based answer formatting module for RAG responses.
Uses local LLM (Ollama) to intelligently format raw text into structured HTML.
"""

import requests
import markdown
import re


class LLMFormatter:
    """
    Uses a local LLM to format raw text into beautiful, structured Markdown/HTML.
    Falls back to simple formatting if LLM is unavailable.
    """
    
    def __init__(self, ollama_url="http://localhost:11434", model="llama3.2:3b"):
        """
        Initialize the LLM formatter.
        
        Args:
            ollama_url: URL of Ollama API server (default: http://localhost:11434)
            model: Model to use - recommended: llama3.2:3b, mistral, phi3, gemma2:2b
        """
        self.ollama_url = ollama_url
        self.model = model
        self.md = markdown.Markdown(extensions=[
            'tables',
            'fenced_code',
            'nl2br',
            'sane_lists'
        ])
        
    def format(self, text: str) -> str:
        """
        Format raw text using LLM into structured HTML.
        
        Args:
            text: Raw text to format
            
        Returns:
            Formatted HTML string
        """
        if not text or not isinstance(text, str):
            return ""
        
        text = text.strip()
        
        # Try LLM formatting
        markdown_text = self._format_with_llm(text)
        
        if not markdown_text:
            # Fallback: just return paragraphs
            print("LLM unavailable, using basic formatting")
            return self._basic_format(text)
        
        # Convert markdown to HTML
        html = self.md.convert(markdown_text)
        self.md.reset()
        
        return html.strip()
    
    def _format_with_llm(self, text: str) -> str:
        """
        Use Ollama LLM to format text into clean Markdown.
        
        Returns formatted markdown or None if LLM unavailable.
        """
        system_prompt = """You are a text formatting expert. Your job is to take raw, unformatted text and convert it into clean, well-structured Markdown.

Rules:
1. Detect shell commands (systemctl, ufw, apt, sudo, npm, etc.) and wrap them in ```bash code blocks
2. Detect code snippets and wrap appropriately (```python, ```javascript, ```nginx, etc.)
3. Create proper headings with ## for major sections, ### for subsections
4. Format numbered lists and bullet points properly
5. Bold important key-value pairs (e.g., **Type**: A, **Name**: @)
6. Add proper spacing between sections
7. Preserve ALL original information - don't add or remove content
8. Output ONLY the formatted Markdown, no explanations

Examples:
Input: "Enable UFW firewall ufw enable ufw allow ssh"
Output: 
Enable UFW firewall:
```bash
ufw enable
ufw allow ssh
```

Input: "Step 1 Setup Install Node Install dependencies"
Output:
## Step 1: Setup
- Install Node
- Install dependencies"""

        prompt = f"{system_prompt}\n\nNow format this text:\n\n{text}\n\nFormatted Markdown:"
        
        try:
            response = requests.post(
                f"{self.ollama_url}/api/generate",
                json={
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {
                        "temperature": 0.2,
                        "top_p": 0.9,
                        "num_predict": 2048
                    }
                },
                timeout=20
            )
            
            if response.status_code == 200:
                result = response.json()
                formatted = result.get('response', '').strip()
                
                # Clean up any meta-commentary the LLM might add
                lines = formatted.split('\n')
                cleaned = []
                for line in lines:
                    # Skip lines that look like LLM commentary
                    if re.match(r'^(Here|I\'ve|I have|Note:|The formatted|This is)', line, re.IGNORECASE):
                        continue
                    cleaned.append(line)
                
                return '\n'.join(cleaned).strip()
            
            print(f"Ollama returned status {response.status_code}")
            return None
            
        except requests.exceptions.ConnectionError:
            print("Cannot connect to Ollama - is it running? Start with: ollama serve")
            return None
        except requests.exceptions.Timeout:
            print("Ollama request timed out")
            return None
        except Exception as e:
            print(f"Ollama error: {e}")
            return None
    
    def _basic_format(self, text: str) -> str:
        """
        Basic fallback formatting when LLM is unavailable.
        Just wraps text in paragraphs.
        """
        paragraphs = text.split('\n\n')
        html_parts = []
        
        for para in paragraphs:
            para = para.strip()
            if para:
                # Detect if it's a code-like line
                if any(cmd in para for cmd in ['systemctl', 'ufw', 'sudo', 'npm', 'apt']):
                    html_parts.append(f'<pre><code>{para}</code></pre>')
                else:
                    html_parts.append(f'<p>{para}</p>')
        
        return '\n'.join(html_parts)


# Global formatter instance
_formatter = LLMFormatter(model="llama3.2:3b")


def format_answer(text: str) -> str:
    """
    Format raw text using local LLM.
    
    To use this:
    1. Install Ollama from https://ollama.ai
    2. Run: ollama pull llama3.2:3b
    3. Run: ollama serve
    
    Args:
        text: Raw text to format
        
    Returns:
        Formatted HTML string
    """
    return _formatter.format(text)
