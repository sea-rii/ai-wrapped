import React, { useState } from 'react';

// Menu names change sometimes. Update these steps if ChatGPT or Claude move things around.
// Tip: add your own screenshots to /public/guide/ and render them under each step.
const GUIDES = {
  chatgpt: {
    label: 'ChatGPT',
    link: 'https://chatgpt.com/#settings/DataControls',
    steps: [
      'Open ChatGPT and click your profile picture → Settings.',
      'Go to Data controls.',
      'Click Export data, then Confirm export.',
      'Check your email. The download link usually arrives within minutes and expires after about 24 hours.',
      'Download the ZIP and drop it above. No need to unzip it.',
    ],
  },
  claude: {
    label: 'Claude',
    link: 'https://claude.ai/settings/data-privacy-controls',
    steps: [
      'Open Claude and click your name/initials → Settings.',
      'Go to Privacy.',
      'Click Export data.',
      'Wait for the email. It can take a few hours (up to 12). Bookmark this page and come back. 💌',
      'Claude gives you a manifest file with several download links. Only the one starting with "conversations" matters. (Dropping the manifest here works too. We\'ll show you the right link.)',
      'Download conversations-000.zip and drop it above. No need to unzip it.',
    ],
  },
};

export default function ExportGuide() {
  const [tab, setTab] = useState('chatgpt');
  const g = GUIDES[tab];

  return (
    <section className="guide">
      <h2>How do I get my export?</h2>
      <div className="tabs" role="tablist">
        {Object.entries(GUIDES).map(([key, v]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`tab ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {v.label}
          </button>
        ))}
      </div>
      <ol className="steps">
        {g.steps.map((s, i) => (
          <li key={i}>
            <span className="step-num">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <a className="btn btn-ghost" href={g.link} target="_blank" rel="noreferrer">
        Open {g.label} settings ↗
      </a>
      <p className="guide-note">
        💡 While you wait for the email, try the demo above to see what your recap will look like.
      </p>
    </section>
  );
}