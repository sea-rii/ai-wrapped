import React from 'react';

export default function YearPicker({ byYear, onPick, onBack }) {
  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);
  return (
    <main className="landing">
      <header className="hero">
        <h1>Pick a year</h1>
        <p className="sub">We found chats from {years.length} different years.</p>
      </header>
      <div className="year-grid">
        {years.map((y) => (
          <button key={y} className="year-card" onClick={() => onPick(y)}>
            <span className="year">{y}</span>
            <span className="year-meta">{byYear[y].totalConversations.toLocaleString()} chat{byYear[y].totalConversations === 1 ? "" : "s"}</span>
          </button>
        ))}
      </div>
      <button className="btn btn-ghost" onClick={onBack}>← Use a different file</button>
    </main>
  );
}