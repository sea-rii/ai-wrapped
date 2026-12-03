import React, { useEffect, useMemo, useState } from 'react';
import ShareCard from './ShareCard.jsx';
import { SITE_NAME, SITE_URL } from '../lib/brand.js';

const MONTH_SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const CHIP_COLORS = ['c-pink', 'c-lime', 'c-blue', 'c-yellow', 'c-orange', 'c-purple', 'c-white', 'c-lime'];

function useCountUp(target, duration = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf;
    const t0 = performance.now() + 250; // wait for the card to land
    const tick = (now) => {
      const p = Math.max(0, Math.min(1, (now - t0) / duration));
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

const Num = ({ n }) => <div className="num">{useCountUp(n).toLocaleString()}</div>;

// Building blocks for every slide
const Tag = ({ children, color = 'c-pink' }) => <div className={`tag ${color}`}>{children}</div>;
const Card = ({ children, color = 'c-lime', className = '' }) => (
  <div className={`card ${color} ${className}`}>{children}</div>
);
const Note = ({ children }) => <p className="note">{children}</p>;

const fmtHour = (h) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`;
const hourVibe = (h) =>
  h < 5 ? 'Go to sleep. (Respectfully.) 🌙'
  : h < 12 ? 'Early bird gets the answers ☀️'
  : h < 17 ? 'Lunch break? More like prompt break. 🥪'
  : h < 21 ? 'Golden hour, golden prompts. 🌇'
  : 'Late-night brain hours activated. 🌙';
const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;

function Bars({ values, labels, highlight }) {
  const max = Math.max(...values, 1);
  return (
    <div className="bars">
      {values.map((v, i) => (
        <div key={i} className="bar-col">
          <div
            className={`bar ${i === highlight ? 'hl' : ''}`}
            style={{ height: `${Math.max(6, (v / max) * 100)}%`, animationDelay: `${300 + i * 35}ms` }}
          />
          {labels && <span className="bar-label">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

function buildSlides(s) {
  const slides = [];
  const novels = s.userWords / 90000;
  const pages = Math.round(s.userWords / 300);

  slides.push({
    theme: 't-yellow',
    deco: ['✦', '●'],
    body: (
      <>
        <Tag color="c-white">{s.brand.toUpperCase()} WRAPPED</Tag>
        <Card color="c-pink" className="mega-card"><div className="mega">{s.year}</div></Card>
        <Note>Your year of asking robots things. Let's see the damage.</Note>
        <div className="tap-hint">Tap to start →</div>
      </>
    ),
  });

  slides.push({
    theme: 't-pink',
    deco: ['★', '■'],
    body: (
      <>
        <Tag color="c-yellow">THIS YEAR YOU STARTED</Tag>
        <Card color="c-lime"><Num n={s.totalConversations} /><div className="unit">conversations</div></Card>
        <Note>And sent {plural(s.userMessages, 'message')}. The AI never left you on read.</Note>
      </>
    ),
  });

  slides.push({
    theme: 't-lime',
    deco: ['✎', '●'],
    body: (
      <>
        <Tag color="c-pink">YOU TYPED</Tag>
        <Card color="c-blue"><Num n={s.userWords} /><div className="unit">words</div></Card>
        <Note>
          {novels >= 1
            ? `That's ${novels.toFixed(1)} novels. Hemingway is shaking.`
            : pages >= 2
              ? `That's about ${pages} pages. Basically a thesis.`
              : 'Short and sweet. Respect.'}{' '}
          The AI wrote back {s.assistantWords.toLocaleString()}.
        </Note>
      </>
    ),
  });

  slides.push({
    theme: 't-blue',
    deco: ['✦', '▲'],
    body: (
      <>
        <Tag color="c-yellow">BUSIEST MONTH</Tag>
        <Card color="c-white">
          <div className="title-xl">{s.topMonth}</div>
          <Bars values={s.byMonth} labels={MONTH_SHORT} highlight={s.byMonth.indexOf(Math.max(...s.byMonth))} />
        </Card>
        <Note>{s.topWeekday}s were your fave. {s.topMonth} was a lot, huh?</Note>
      </>
    ),
  });

  slides.push({
    theme: 't-ink',
    deco: ['☾', '✦'],
    body: (
      <>
        <Tag color="c-purple">PEAK CHAT HOUR</Tag>
        <Card color="c-yellow">
          <div className="title-xl">{fmtHour(s.topHour)}</div>
          <Bars values={s.byHour} highlight={s.topHour} />
        </Card>
        <Note>{hourVibe(s.topHour)}</Note>
      </>
    ),
  });

  if (s.topTopics.length) {
    slides.push({
      theme: 't-orange',
      deco: ['♥', '●'],
      body: (
        <>
          <Tag color="c-white">LIVING RENT-FREE IN YOUR HEAD</Tag>
          <div className="chips">
            {s.topTopics.map((t, i) => (
              <span
                key={t.word}
                className={`chip ${CHIP_COLORS[i % CHIP_COLORS.length]}`}
                style={{ animationDelay: `${250 + i * 110}ms`, '--r': `${i % 2 ? 3 : -3}deg`, fontSize: `${1.7 - i * 0.1}rem` }}
              >
                {t.word}
              </span>
            ))}
          </div>
        </>
      ),
    });
  }

  if (s.longestConversation) {
    slides.push({
      theme: 't-purple',
      deco: ['∞', '■'],
      body: (
        <>
          <Tag color="c-lime">LONGEST DEEP DIVE</Tag>
          <Card color="c-white"><div className="quote">“{s.longestConversation.title}”</div></Card>
          <Note>{plural(s.longestConversation.messages, 'message')}. You were NOT letting that one go.</Note>
        </>
      ),
    });
  }

  slides.push({
    theme: 't-yellow',
    deco: ['🔥', '✦'],
    body: (
      <>
        <Tag color="c-orange">LONGEST STREAK</Tag>
        <Card color="c-pink"><Num n={s.longestStreak} /><div className="unit">days in a row</div></Card>
        <Note>{plural(s.activeDays, 'active day')} total. Consistency era.</Note>
      </>
    ),
  });

  slides.push({
    theme: 't-pink',
    deco: ['🙏', '●'],
    body: (
      <>
        <Tag color="c-white">PLEASE + THANK YOU</Tag>
        <Card color="c-yellow"><Num n={s.politeness} /><div className="unit">times</div></Card>
        <Note>Manners: 10/10. You were raised right. 💅 You also asked {plural(s.questions, 'question')}.</Note>
      </>
    ),
  });

  if (s.codeBlocks > 0) {
    slides.push({
      theme: 't-ink',
      deco: ['{ }', '▲'],
      body: (
        <>
          <Tag color="c-lime">AI WROTE YOU</Tag>
          <Card color="c-blue"><Num n={s.codeBlocks} /><div className="unit">code blocks</div></Card>
          <Note>
            {s.topLanguages.length > 0 ? `Mostly ${s.topLanguages.map((l) => l.lang).join(', ')}. ` : ''}Ship it. 🚢
          </Note>
        </>
      ),
    });
  }

  const { chatgpt = 0, claude = 0 } = s.platforms;
  if (chatgpt > 0 && claude > 0) {
    const cp = Math.round((chatgpt / (chatgpt + claude)) * 100);
    slides.push({
      theme: 't-lime',
      deco: ['VS', '●'],
      body: (
        <>
          <Tag color="c-purple">TEAM CHATGPT OR TEAM CLAUDE?</Tag>
          <div className="split">
            <div className="split-a" style={{ flexBasis: `${cp}%` }}>ChatGPT {cp}%</div>
            <div className="split-b" style={{ flexBasis: `${100 - cp}%` }}>Claude {100 - cp}%</div>
          </div>
          <Note>{plural(chatgpt, 'chat')} vs {plural(claude, 'chat')}. Why not both?</Note>
        </>
      ),
    });
  }

  if (s.firstConversation) {
    slides.push({
      theme: 't-blue',
      deco: ['⚑', '✦'],
      body: (
        <>
          <Tag color="c-pink">WHERE IT ALL BEGAN</Tag>
          <Card color="c-yellow">
            <div className="title-lg">
              {new Date(s.firstConversation.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
            </div>
          </Card>
          <Note>Your first chat of the year: “{s.firstConversation.title}”</Note>
        </>
      ),
    });
  }

  slides.push({
    theme: 't-purple',
    deco: ['★', '✦'],
    body: (
      <>
        <Tag color="c-yellow">YOUR AI PERSONALITY</Tag>
        <div className="persona-emoji">{s.persona.emoji}</div>
        <Card color="c-lime"><div className="title-xl">{s.persona.name}</div></Card>
        <Note>{s.persona.blurb}</Note>
      </>
    ),
  });

  slides.push({ theme: 't-cream', share: true });
  return slides;
}

export default function Story({ stats, isDemo, onExit }) {
  const slides = useMemo(() => buildSlides(stats), [stats]);
  const [i, setI] = useState(0);
  const slide = slides[i];

  const next = () => setI((x) => Math.min(slides.length - 1, x + 1));
  const prev = () => setI((x) => Math.max(0, x - 1));

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onTap = (e) => {
    if (slide.share) return;
    const x = e.clientX / window.innerWidth;
    x < 0.3 ? prev() : next();
  };

  return (
    <div className={`story ${slide.theme}`}>
      <div className="progress">
        {slides.map((_, k) => (
          <div key={k} className={`seg ${k < i ? 'done' : k === i ? 'now' : ''}`} />
        ))}
      </div>
      <button className="close" onClick={onExit} aria-label="Close">✕</button>
      {isDemo && <span className="demo-badge">DEMO DATA</span>}

      <div className="slide" key={i} onClick={onTap}>
        {slide.deco && (
          <>
            <span className="deco deco-a">{slide.deco[0]}</span>
            <span className="deco deco-b">{slide.deco[1]}</span>
          </>
        )}
        {slide.share ? (
          <ShareCard stats={stats} onRestart={() => setI(0)} onExit={onExit} />
        ) : (
          <div className="slide-inner">{slide.body}</div>
        )}
      </div>

      {!slide.share && (
        <div className="watermark">made with <b>✦ {SITE_NAME}</b>{SITE_URL && ` · ${SITE_URL}`}</div>
      )}
    </div>
  );
}