import React, { useState } from 'react';
import Landing from './components/Landing.jsx';
import YearPicker from './components/YearPicker.jsx';
import Story from './components/Story.jsx';
import { computeAllYears } from './lib/stats.js';
import { makeDemoConversations } from './lib/demoData.js';

export default function App() {
  const [byYear, setByYear] = useState(null);
  const [year, setYear] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [status, setStatus] = useState({ busy: false, text: '', error: '' });

  const handleFiles = (files) => {
    setStatus({ busy: true, text: 'Opening your export…', error: '' });
    const worker = new Worker(new URL('./lib/worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const msg = e.data;
      if (msg.type === 'progress') setStatus((s) => ({ ...s, text: msg.text }));
      if (msg.type === 'manifest') {
        setStatus({ busy: false, text: '', error: '', manifestLinks: msg.links });
        worker.terminate();
      }
      if (msg.type === 'error') {
        setStatus({ busy: false, text: '', error: msg.message });
        worker.terminate();
      }
      if (msg.type === 'done') {
        setStatus({ busy: false, text: '', error: '' });
        setIsDemo(false);
        setByYear(msg.byYear);
        const years = Object.keys(msg.byYear).map(Number).sort((a, b) => b - a);
        if (years.length === 1) setYear(years[0]);
        worker.terminate();
      }
    };
    worker.onerror = (err) => {
      setStatus({ busy: false, text: '', error: err.message || 'Something went wrong reading that file.' });
      worker.terminate();
    };
    worker.postMessage({ files });
  };

  const handleDemo = () => {
    const y = new Date().getFullYear();
    const stats = computeAllYears(makeDemoConversations(y));
    setIsDemo(true);
    setByYear(stats);
    setYear(y);
  };

  const reset = () => {
    setByYear(null);
    setYear(null);
    setIsDemo(false);
  };

  if (byYear && year && byYear[year]) {
    return <Story stats={byYear[year]} isDemo={isDemo} onExit={reset} />;
  }
  if (byYear) {
    return <YearPicker byYear={byYear} onPick={setYear} onBack={reset} />;
  }
  return <Landing onFiles={handleFiles} onDemo={handleDemo} status={status} />;
}