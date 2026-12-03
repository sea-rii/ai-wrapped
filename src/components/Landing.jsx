import React, { useRef, useState } from 'react';
import ExportGuide from './ExportGuide.jsx';
import { SITE_NAME } from '../lib/brand.js';

export default function Landing({ onFiles, onDemo, status }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const pick = (fileList) => {
    const files = [...fileList].filter((f) => /\.(zip|json)$/i.test(f.name));
    if (files.length) onFiles(files);
  };

  return (
    <main className="landing">
      <div className="logo">✦ {SITE_NAME}</div>
      <header className="hero">
        <span className="hero-deco hd-1">✦</span>
        <span className="hero-deco hd-2">●</span>
        <span className="hero-deco hd-3">★</span>
        <span className="pill">🔒 Runs 100% in your browser</span>
        <h1>
          Your year with AI,<br />
          <span className="hl-box">wrapped.</span>
        </h1>
        <p className="sub">
          Drop in your ChatGPT or Claude export and find out what you <em>really</em> asked the robots this year.
        </p>
      </header>

      <section
        className={`dropzone ${dragging ? 'dragging' : ''} ${status.busy ? 'busy' : ''}`}
        onClick={() => !status.busy && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!status.busy) pick(e.dataTransfer.files); }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".zip,.json"
          multiple
          hidden
          onChange={(e) => { pick(e.target.files); e.target.value = ''; }}
        />
        {status.busy ? (
          <>
            <div className="spinner" />
            <p className="drop-title">{status.text}</p>
          </>
        ) : (
          <>
            <div className="drop-icon">📦</div>
            <p className="drop-title">Drop your export ZIP here</p>
            <p className="drop-hint">or click to browse. No need to unzip. You can add both ChatGPT and Claude files at once.</p>
          </>
        )}
      </section>

      {status.error && <p className="error">⚠️ {status.error}</p>}

      {status.manifestLinks && (
        <section className="manifest">
          <div className="tag c-yellow">ALMOST THERE!</div>
          <p className="manifest-text">
            That's Claude's <b>manifest</b> file. It only holds download links. Your chats are in the conversations ZIP:
          </p>
          {status.manifestLinks.length > 0 ? (
            <div className="manifest-links">
              {status.manifestLinks.map((l) => (
                <a key={l.url} className="btn btn-primary" href={l.url} target="_blank" rel="noreferrer">
                  ⬇ Download {l.filename}
                </a>
              ))}
            </div>
          ) : (
            <p className="manifest-text">Open the email from Claude and download the file that starts with <b>conversations</b>.</p>
          )}
          <p className="manifest-small">
            Then drop that ZIP here. You can skip the projects, memories and other files. Links expire after 24 hours and
            may only work once, so let the download finish.
          </p>
        </section>
      )}

      <div className="or"><span>or</span></div>

      <button className="btn btn-demo" onClick={onDemo} disabled={status.busy}>
        ✨ Try it with demo data
      </button>

      <ExportGuide />

      <footer className="foot">
        Your file is opened by your own browser. Nothing is uploaded, stored or sent anywhere.
        <br />Not affiliated with OpenAI or Anthropic.
      </footer>
    </main>
  );
}