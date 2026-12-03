import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { SITE_NAME, SITE_URL } from '../lib/brand.js';

const fmtHour = (h) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`;

export default function ShareCard({ stats: s, onRestart, onExit }) {
  const cardRef = useRef(null);
  const [saving, setSaving] = useState(false);

  const { chatgpt = 0, claude = 0 } = s.platforms;
  const total = chatgpt + claude || 1;
  const platforms = [
    chatgpt > 0 && { name: 'ChatGPT', cls: 'pf-chatgpt', pct: Math.round((chatgpt / total) * 100) },
    claude > 0 && { name: 'Claude', cls: 'pf-claude', pct: Math.round((claude / total) * 100) },
  ].filter(Boolean);

  const download = async () => {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      const url = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const a = document.createElement('a');
      a.href = url;
      a.download = `${s.brand.toLowerCase().replace(/\W+/g, '-')}-wrapped-${s.year}.png`;
      a.click();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="share-wrap">
      <div className="share-card" ref={cardRef}>
        <div className="sc-top">
          <span className="sc-brand">{s.brand} Wrapped</span>
          <span className="sc-year">{s.year}</span>
        </div>
        <div className="sc-persona">
          <span className="sc-emoji">{s.persona.emoji}</span>
          <span className="sc-name">{s.persona.name}</span>
        </div>
        <div className="sc-grid">
          <div><b>{s.totalConversations.toLocaleString()}</b><span>conversations</span></div>
          <div><b>{s.userWords.toLocaleString()}</b><span>words typed</span></div>
          <div><b>{s.longestStreak}</b><span>day streak</span></div>
          <div><b>{fmtHour(s.topHour)}</b><span>peak hour</span></div>
        </div>
        {s.topTopics.length > 0 && (
          <div className="sc-topics">
            <span className="sc-label">Top topics</span>
            <div>{s.topTopics.slice(0, 5).map((t) => <span key={t.word}>{t.word}</span>)}</div>
          </div>
        )}
        <div className="sc-platforms">
          <span className="sc-label">Chatted with</span>
          <div>
            {platforms.map((p) => (
              <span key={p.name} className={`pf ${p.cls}`}>
                {p.name}{platforms.length > 1 ? ` ${p.pct}%` : ''}
              </span>
            ))}
          </div>
        </div>
        <div className="sc-bottom">
          <div className="sc-foot">Busiest month: {s.topMonth}</div>
          <div className="sc-credit">
            <span>made with</span>
            <b>✦ {SITE_NAME}</b>
            {SITE_URL && <span>{SITE_URL}</span>}
          </div>
        </div>
      </div>

      <div className="share-actions">
        <button className="btn btn-primary" onClick={download} disabled={saving}>
          {saving ? 'Saving…' : '⬇ Download image'}
        </button>
        <button className="btn btn-ghost light" onClick={onRestart}>↺ Replay</button>
        <button className="btn btn-ghost light" onClick={onExit}>Start over</button>
      </div>
    </div>
  );
}