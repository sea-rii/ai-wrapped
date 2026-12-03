// Fake but realistic-looking chat history so visitors can try the recap without an export.

function rng(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const TOPICS = [
  { title: 'Debug React useEffect loop', user: 'why does my react useEffect keep re-rendering forever?', code: 'javascript' },
  { title: 'Python pandas groupby help', user: 'how do I groupby two columns in pandas and get the mean?', code: 'python' },
  { title: 'Resume bullet rewrite', user: 'can you make this resume bullet stronger please', code: null },
  { title: 'Internship cover letter', user: 'help me write a cover letter for an AI engineer internship', code: null },
  { title: 'SQL join explanation', user: 'what is the difference between left join and inner join?', code: 'sql' },
  { title: 'Biryani recipe tweaks', user: 'how do I make hyderabadi biryani less spicy but still flavorful?', code: null },
  { title: 'Transformer attention intuition', user: 'explain attention in transformers like I am five?', code: null },
  { title: 'LLM evaluation metrics', user: 'what metrics should I use to evaluate an llm judge?', code: 'python' },
  { title: 'Trip packing list India', user: 'packing list for a long flight to india with a baby?', code: null },
  { title: 'Fix CSS flexbox centering', user: 'why is my div not centering with flexbox', code: 'css' },
  { title: 'Graph algorithms study', user: 'explain dijkstra vs bellman ford for my exam', code: 'python' },
  { title: 'Instagram caption ideas', user: 'give me instagram caption ideas for a diwali event please', code: null },
  { title: 'Deploy app to Vercel', user: 'how do I deploy a vite react app to vercel?', code: 'bash' },
  { title: 'Multi-agent system design', user: 'how should I design a multi-agent pipeline for real estate data?', code: 'python' },
];

export function makeDemoConversations(year = new Date().getFullYear()) {
  const r = rng(42);
  const conversations = [];
  const start = new Date(year, 0, 1).getTime();
  const end = Math.min(Date.now(), new Date(year, 11, 31).getTime());

  for (let i = 0; i < 260; i++) {
    const topic = TOPICS[Math.floor(r() * TOPICS.length)];
    const t0 = new Date(start + r() * (end - start));
    // Skew toward late nights and evenings.
    const hours = [23, 0, 1, 2, 21, 22, 14, 10, 19, 20];
    t0.setHours(hours[Math.floor(r() * hours.length)], Math.floor(r() * 60));

    const turns = 1 + Math.floor(r() ** 2 * 18);
    const messages = [];
    let t = t0.getTime();
    for (let k = 0; k < turns; k++) {
      const thanks = r() < 0.2 ? ' thank you!' : '';
      const followUps = ['ok and why does that work?', 'can you shorten it?', 'that worked, what next?', 'hmm not quite, try again'];
      const text = k === 0 ? topic.user : followUps[Math.floor(r() * followUps.length)];
      messages.push({ role: 'user', text: text + thanks, t });
      t += 20000 + r() * 60000;
      const body = 'Here is a detailed explanation with examples and a step by step breakdown. '.repeat(3 + Math.floor(r() * 8));
      const code = topic.code ? `\n\`\`\`${topic.code}\n// example\n\`\`\`\n` : '';
      messages.push({ role: 'assistant', text: body + code, t });
      t += 30000 + r() * 120000;
    }

    conversations.push({
      platform: r() < 0.55 ? 'chatgpt' : 'claude',
      id: `demo-${i}`,
      title: topic.title,
      createdAt: t0.getTime(),
      messages,
    });
  }
  return conversations;
}
