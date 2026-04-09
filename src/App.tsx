import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import mermaid from 'mermaid';
import './index.css';
import 'github-markdown-css/github-markdown.css';

// Initialize mermaid
mermaid.initialize({
  startOnLoad: true,
  theme: 'base',
  themeVariables: {
    primaryColor: '#f8f4ed',
    primaryTextColor: '#3a3228',
    lineColor: '#b8860b',
    secondaryColor: '#ebe3d6',
    tertiaryColor: '#fffefb'
  }
});

const MermaidRenderer = ({ chart }: { chart: string }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && chart) {
      mermaid.render(`mermaid-${Math.random().toString(36).substr(2, 9)}`, chart).then(({ svg }) => {
        if (ref.current) {
          ref.current.innerHTML = svg;
        }
      }).catch((err) => {
        console.error('Mermaid render error:', err);
        if (ref.current) {
          ref.current.innerHTML = `<pre style="color:#c7254e;font-size:0.85rem">${chart}</pre>`;
        }
      });
    }
  }, [chart]);

  return <div ref={ref} className="mermaid-container" />;
};

interface SearchResult {
  title: string;
  content: string;
  filename: string;
  created_at: string;
}

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [tagline, setTagline] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [transformedText, setTransformedText] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [selectedNote, setSelectedNote] = useState<SearchResult | null>(null);
  const [activeTab, setActiveTab] = useState<'transform' | 'search'>('transform');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && droppedFile.type.startsWith('image/')) {
      setFile(droppedFile);
      setPreviewUrl(URL.createObjectURL(droppedFile));
    }
  };

  const handleTransform = async () => {
    if (!file) {
      alert('Please upload a note first!');
      return;
    }
    setIsProcessing(true);
    setTransformedText(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', tagline);

    try {
      const response = await fetch('http://localhost:8000/transform', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to transform note');
      }

      const data = await response.json();
      setTransformedText(data.text);
    } catch (error) {
      console.error('Error:', error);
      alert('Error transforming note. Make sure the backend is running!');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchResults([]);
    setSelectedNote(null);

    try {
      const response = await fetch(`http://localhost:8000/search?q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      setSearchResults(data.results);
    } catch (error) {
      console.error('Search error:', error);
      alert('Error searching notes. Make sure the backend is running!');
    } finally {
      setIsSearching(false);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const removeFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const handleDownload = (text?: string, name?: string) => {
    const content = text || transformedText;
    if (!content) return;
    const filename = name || (tagline
      ? tagline.replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_') + '.md'
      : 'TransformedNote.md');
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container">

      {/* Tab Switcher */}
      <div className="tab-switcher">
        <button
          className={`tab-button ${activeTab === 'transform' ? 'active' : ''}`}
          onClick={() => { setActiveTab('transform'); setSelectedNote(null); }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          Transform
        </button>
        <button
          className={`tab-button ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => { setActiveTab('search'); setTransformedText(null); }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          Search Notes
        </button>
      </div>

      {/* ==================== TRANSFORM TAB ==================== */}
      {activeTab === 'transform' && (
        <>
          <div className="skeu-panel">
            {/* Left Side: Info & Inputs */}
            <div className="panel-left">
              <div className="header">
                <div className="header-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#b8860b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <div>
                  <h1 className="header-title">Transform Notes</h1>
                  <p className="header-subtitle">Analog to Digital Intelligence</p>
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="tagline" className="label">Note Title / Subject</label>
                <input
                  type="text"
                  id="tagline"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Physics Theory Notes"
                  className="skeu-inset input-field"
                />
                <p style={{ fontSize: '0.7rem', color: '#888', marginTop: '0.25rem' }}>
                  Notes are auto-saved to database with this title
                </p>
              </div>

              <div className="input-group">
                <label className="label">Analysis Type</label>
                <div className="flex gap-2">
                  <span style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', background: 'rgba(0,0,0,0.05)', fontWeight: 600 }}>OCR</span>
                  <span style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', background: 'rgba(0,0,0,0.05)', fontWeight: 600 }}>Summary</span>
                  <span style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', background: 'rgba(0,0,0,0.05)', fontWeight: 600 }}>Diagrams</span>
                </div>
              </div>

              <div className="mt-2">
                <button
                  className="skeu-button"
                  disabled={!file || isProcessing}
                  onClick={handleTransform}
                >
                  {isProcessing ? (
                    <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2L2 7l10 5 10-5-10-5z" />
                      <path d="M2 17l10 5 10-5" />
                      <path d="M2 12l10 5 10-5" />
                    </svg>
                  )}
                  <span>{isProcessing ? 'Processing...' : 'Digitize Note'}</span>
                </button>

                {transformedText && (
                  <div className="flex gap-2 mt-4">
                    <button
                      className="skeu-button"
                      style={{ background: 'linear-gradient(145deg, #2e7d32, #1b5e20)', flex: 1 }}
                      onClick={() => handleDownload()}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      <span>Download .md</span>
                    </button>
                    <button
                      className="skeu-button"
                      style={{ background: 'linear-gradient(145deg, #c8bfad, #b0a794)', flex: 1 }}
                      onClick={() => setTransformedText(null)}
                    >
                      Clear
                    </button>
                  </div>
                )}

                <p className="footer-text">
                  ✨ AUTO-SAVES TO DATABASE
                </p>
              </div>
            </div>

            {/* Right Side: Upload/Preview */}
            <div className="panel-right">
              <div
                className="skeu-inset upload-zone"
                style={{ height: '100%', minHeight: '400px', display: 'flex', flexDirection: 'column' }}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={triggerFileInput}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileChange}
                />

                <div className="upload-inner" style={{ flex: 1, padding: '1.5rem' }}>
                  {!previewUrl ? (
                    <div className="drop-content">
                      <div className="icon-circle" style={{ width: '5rem', height: '5rem' }}>
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#b8860b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                      </div>
                      <h2 className="upload-title" style={{ fontSize: '1.25rem' }}>Drop notes with diagrams</h2>
                      <p className="upload-text">AI will convert sketches to Mermaid</p>

                      <div style={{ marginTop: '2rem', opacity: 0.4, maxWidth: '200px' }}>
                        <svg width="100%" viewBox="0 0 200 140" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ borderRadius: '8px' }}>
                          <rect width="200" height="140" rx="8" fill="#f5f0e8" stroke="#d4c9b5" strokeWidth="1.5" />
                          <line x1="30" y1="25" x2="170" y2="25" stroke="#c8bfad" strokeWidth="2" strokeLinecap="round" />
                          <line x1="30" y1="40" x2="140" y2="40" stroke="#d4c9b5" strokeWidth="1.5" strokeLinecap="round" />
                          <line x1="30" y1="52" x2="155" y2="52" stroke="#d4c9b5" strokeWidth="1.5" strokeLinecap="round" />
                          <line x1="30" y1="64" x2="120" y2="64" stroke="#d4c9b5" strokeWidth="1.5" strokeLinecap="round" />
                          <rect x="30" y="78" width="60" height="45" rx="4" stroke="#b8860b" strokeWidth="1.5" fill="none" />
                          <polyline points="35,115 50,98 62,105 75,88 85,95" stroke="#b8860b" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                          <rect x="110" y="78" width="60" height="45" rx="4" stroke="#b8860b" strokeWidth="1.5" fill="none" />
                          <circle cx="140" cy="100" r="15" stroke="#b8860b" strokeWidth="1.5" fill="none" />
                          <line x1="140" y1="100" x2="140" y2="88" stroke="#b8860b" strokeWidth="1.5" strokeLinecap="round" />
                          <line x1="140" y1="100" x2="150" y2="106" stroke="#b8860b" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                        <p style={{ fontSize: '10px', marginTop: '4px' }}>Chart & Diagram Support</p>
                      </div>
                    </div>
                  ) : (
                    <div className="preview-container" style={{ height: '100%' }}>
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="preview-image"
                        style={{ maxHeight: '420px', width: 'auto' }}
                      />
                      <button
                        onClick={removeFile}
                        className="remove-button"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Transform Results */}
          {transformedText && (
            <div className="result-panel skeu-panel" style={{ marginTop: '2rem' }}>
              <div className="header">
                <div className="header-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#b8860b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <line x1="3" y1="9" x2="21" y2="9" />
                    <line x1="9" y1="21" x2="9" y2="9" />
                  </svg>
                </div>
                <div>
                  <h2 className="header-title">Extracted Output</h2>
                  <p className="header-subtitle">Saved to database{tagline ? ` under "${tagline}"` : ''}</p>
                </div>
              </div>

              <div className="markdown-body skeu-inset" style={{ marginTop: '1.5rem', padding: '20px', maxHeight: 'none', overflowY: 'visible' }}>
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : '';

                      if (language === 'mermaid') {
                        return <MermaidRenderer chart={String(children).replace(/\n$/, '')} />;
                      }

                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    }
                  }}
                >
                  {transformedText}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== SEARCH TAB ==================== */}
      {activeTab === 'search' && (
        <>
          <div className="skeu-panel" style={{ flexDirection: 'column' }}>
            <div className="header">
              <div className="header-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#b8860b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <div>
                <h1 className="header-title">Search Notes</h1>
                <p className="header-subtitle">Find your saved notes by title</p>
              </div>
            </div>

            <div className="search-bar" style={{ marginTop: '1.5rem', width: '100%' }}>
              <div className="search-bar-container">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search by title... (e.g. Physics)"
                  className="skeu-inset input-field"
                  style={{ flex: 1 }}
                />
                <button
                  className="skeu-button"
                  onClick={handleSearch}
                  disabled={isSearching || !searchQuery.trim()}
                  style={{ minWidth: '100px', padding: '0.75rem 1rem' }}
                >
                  {isSearching ? (
                    <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                  )}
                  <span>{isSearching ? 'Searching...' : 'Search'}</span>
                </button>
              </div>
            </div>

            {/* Search Results List */}
            {searchResults.length > 0 && !selectedNote && (
              <div style={{ marginTop: '2rem', width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <p style={{ fontSize: '0.85rem', color: '#888', fontWeight: 600 }}>
                    FOUND {searchResults.length} SAVED RECORD{searchResults.length > 1 ? 'S' : ''}
                  </p>
                </div>
                <div className="search-results-list">
                  {searchResults.map((result, index) => (
                    <div
                      key={index}
                      className="search-result-card skeu-inset"
                      onClick={() => setSelectedNote(result)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ flex: 1 }}>
                          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#3a3228', margin: 0 }}>
                            {result.title}
                          </h3>
                          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.25rem' }}>
                            <span style={{ fontSize: '0.7rem', color: '#b8860b', fontWeight: 600 }}>
                              {result.filename}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: '#888' }}>
                              {new Date(result.created_at).toLocaleDateString('en-US', {
                                month: 'short', day: 'numeric', year: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                        <button
                          className="skeu-button"
                          style={{ padding: '0.4rem 0.8rem', fontSize: '0.7rem', background: 'linear-gradient(145deg, #2e7d32, #1b5e20)' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownload(result.content, result.filename);
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                          Download
                        </button>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.75rem', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {result.content.substring(0, 200)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}


            {searchResults.length === 0 && !isSearching && searchQuery && (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 auto 1rem' }}>
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <p>No notes found for "{searchQuery}"</p>
              </div>
            )}
          </div>

          {/* Selected Note Viewer */}
          {selectedNote && (
            <div className="result-panel skeu-panel" style={{ marginTop: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div className="header">
                  <div className="header-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#b8860b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="header-title">{selectedNote.title}</h2>
                    <p className="header-subtitle">
                      {new Date(selectedNote.created_at).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'long', day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    className="skeu-button"
                    style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', background: 'linear-gradient(145deg, #2e7d32, #1b5e20)' }}
                    onClick={() => handleDownload(selectedNote.content, selectedNote.filename)}
                  >
                    Download .md
                  </button>
                  <button
                    className="skeu-button"
                    style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', background: 'linear-gradient(145deg, #c8bfad, #b0a794)' }}
                    onClick={() => setSelectedNote(null)}
                  >
                    Back
                  </button>
                </div>
              </div>

              <div className="markdown-body skeu-inset" style={{ marginTop: '1.5rem', padding: '20px', maxHeight: 'none', overflowY: 'visible' }}>
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      const language = match ? match[1] : '';

                      if (language === 'mermaid') {
                        return <MermaidRenderer chart={String(children).replace(/\n$/, '')} />;
                      }

                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    }
                  }}
                >
                  {selectedNote.content}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
