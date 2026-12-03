// Computes "Wrapped" stats from normalized conversations, one object per year.

const STOPWORDS = new Set(
  `a about above after again against all am an and any are aren't as at be because been before being below between both but by
  can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further get got had hadn't has hasn't
  have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it
  it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same
  shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's these
  they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were weren't what
  what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours
  yourself yourselves also just like make want need use using used one two new way know think give write help please thanks thank hi hello
  hey okay ok yes yeah sure good great really much many something anything thing things now even still well can could would should will
  may might us im ive dont cant doesnt isnt wont didnt let lets show tell explain create add change go going see look find try work
  better best keep take put say said every via etc gonna wanna kinda give me untitled chat conversation new request question answer
  first second next last time day way part based following without within across around another able sure
  again quite hmm shorten worked works working actually maybe probably right wrong correct exactly instead fine lol pls
  don doesn didn isn wasn aren won shouldn couldn wouldn haven hasn weren ain`.split(/\s+/)
);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const wordCount = (s) => (s.match(/\S+/g) || []).length;
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

function tokens(text) {
  return (text
    .toLowerCase()
    .replace(/```[\s\S]*?```/g, ' ')
    // Drop contractions whole ("don't", "it’s") so they don't leave "don" behind.
    .replace(/\b[a-z]+['’][a-z]+\b/g, ' ')
    .match(/[a-z][a-z+#.-]{2,}/g) || [])
    .map((w) => w.replace(/[.-]+$/, ''))
    .filter((w) => w.length > 2 && w.length < 20 && !STOPWORDS.has(w) && !/^https?/.test(w));
}

function longestStreak(daySet) {
  const days = [...daySet]
    .map((k) => {
      const [y, m, d] = k.split('-').map(Number);
      return new Date(y, m, d).getTime();
    })
    .sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const t of days) {
    // Allow 23–25h gaps so daylight-saving shifts don't break a streak.
    run = prev !== null && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

function pickPersona(s) {
  const nightShare = s.byHour.slice(0, 5).reduce((a, b) => a + b, 0) + s.byHour.slice(22).reduce((a, b) => a + b, 0);
  const total = s.userMessages || 1;
  if (s.codeBlocks > s.totalConversations * 0.8) return { name: 'The Debugger', emoji: '🛠️', blurb: 'You treated AI like a pair programmer who never sleeps.' };
  if (nightShare / total > 0.3) return { name: 'The Night Owl Philosopher', emoji: '🦉', blurb: 'Your best ideas showed up after dark.' };
  if (s.avgWordsPerMessage > 60) return { name: 'The Essay Writer', emoji: '📜', blurb: 'You don\'t ask questions. You write briefs.' };
  if (s.questions / total > 0.6) return { name: 'The Endlessly Curious', emoji: '🔭', blurb: 'Why? How? What if? You asked it all.' };
  if (s.longestStreak >= 14) return { name: 'The Daily Regular', emoji: '☕', blurb: 'AI was part of your routine, like morning coffee.' };
  if (s.politeness / total > 0.15) return { name: 'The Polite One', emoji: '🙏', blurb: 'When the robots take over, they\'ll remember you were kind.' };
  return { name: 'The Explorer', emoji: '🧭', blurb: 'A little bit of everything. You kept AI guessing.' };
}

function statsForYear(conversations, year) {
  const convos = conversations.filter((c) => new Date(c.createdAt).getFullYear() === year);

  const s = {
    year,
    totalConversations: convos.length,
    userMessages: 0,
    assistantMessages: 0,
    userWords: 0,
    assistantWords: 0,
    byMonth: Array(12).fill(0),
    byWeekday: Array(7).fill(0),
    byHour: Array(24).fill(0),
    politeness: 0,
    questions: 0,
    codeBlocks: 0,
    platforms: { chatgpt: 0, claude: 0 },
  };

  const days = new Set();
  const topicDocFreq = new Map();
  const langs = new Map();
  let longest = null;
  let first = null;

  for (const c of convos) {
    s.platforms[c.platform] = (s.platforms[c.platform] || 0) + 1;
    if (!first || c.createdAt < first.createdAt) first = c;
    if (!longest || c.messages.length > longest.messages.length) longest = c;

    const convoWords = new Set(tokens(c.title));

    for (const m of c.messages) {
      const d = new Date(m.t);
      if (m.role === 'user') {
        s.userMessages++;
        s.userWords += wordCount(m.text);
        s.byMonth[d.getMonth()]++;
        s.byWeekday[d.getDay()]++;
        s.byHour[d.getHours()]++;
        days.add(dayKey(d));
        if (/\b(please|pls|plz|thank you|thanks|thx|ty)\b/i.test(m.text)) s.politeness++;
        if (/\?\s*$/.test(m.text.trim())) s.questions++;
        tokens(m.text.slice(0, 2000)).forEach((w) => convoWords.add(w));
      } else {
        s.assistantMessages++;
        s.assistantWords += wordCount(m.text);
        const fences = m.text.match(/```([a-zA-Z0-9+#-]*)/g) || [];
        // Fences come in pairs (open + close); only openers carry a language tag.
        s.codeBlocks += Math.floor(fences.length / 2);
        for (const f of fences) {
          const lang = f.slice(3).toLowerCase();
          if (lang) langs.set(lang, (langs.get(lang) || 0) + 1);
        }
      }
    }
    // Count each word once per conversation so one giant chat can't dominate topics.
    convoWords.forEach((w) => topicDocFreq.set(w, (topicDocFreq.get(w) || 0) + 1));
  }

  const argmax = (arr) => arr.indexOf(Math.max(...arr));
  s.topMonth = MONTHS[argmax(s.byMonth)];
  s.topWeekday = DAYS[argmax(s.byWeekday)];
  s.topHour = argmax(s.byHour);
  s.activeDays = days.size;
  s.longestStreak = longestStreak(days);
  s.avgWordsPerMessage = s.userMessages ? Math.round(s.userWords / s.userMessages) : 0;
  s.topTopics = [...topicDocFreq.entries()]
    .filter(([, n]) => n >= 2 || convos.length < 10)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));
  s.topLanguages = [...langs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([lang, count]) => ({ lang, count }));
  s.longestConversation = longest ? { title: longest.title, messages: longest.messages.length, platform: longest.platform } : null;
  s.firstConversation = first ? { title: first.title, date: first.createdAt, platform: first.platform } : null;
  s.persona = pickPersona(s);
  // Name shown on the intro slide and share card, e.g. "Claude", "ChatGPT", or "ChatGPT + Claude".
  const used = [s.platforms.chatgpt && 'ChatGPT', s.platforms.claude && 'Claude'].filter(Boolean);
  s.brand = used.join(' + ') || 'AI';
  return s;
}

export function computeAllYears(conversations) {
  const years = [...new Set(conversations.map((c) => new Date(c.createdAt).getFullYear()))]
    .filter((y) => y > 2015 && y < 2100)
    .sort((a, b) => b - a);
  const byYear = {};
  for (const y of years) {
    const st = statsForYear(conversations, y);
    if (st.userMessages > 0) byYear[y] = st;
  }
  return byYear;
}