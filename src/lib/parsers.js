// Turns ChatGPT and Claude export files into one shared shape:
// { platform, id, title, createdAt (ms), messages: [{ role: 'user' | 'assistant', text, t (ms) }] }

import JSZip from 'jszip';

// ---------- ChatGPT ----------
// conversations.json = [{ title, create_time (sec), mapping: { id: { message, parent, children } }, current_node }]
function chatgptText(message) {
  const c = message?.content;
  if (!c) return '';
  if (Array.isArray(c.parts)) {
    return c.parts
      .map((p) => (typeof p === 'string' ? p : p?.text || ''))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof c.text === 'string') return c.text;
  return '';
}

function parseChatGPTConversation(conv) {
  const mapping = conv.mapping || {};
  let nodeIds = [];

  // Follow the branch the user actually ended on (skips edited/regenerated branches).
  if (conv.current_node && mapping[conv.current_node]) {
    let id = conv.current_node;
    const seen = new Set();
    while (id && mapping[id] && !seen.has(id)) {
      seen.add(id);
      nodeIds.push(id);
      id = mapping[id].parent;
    }
    nodeIds.reverse();
  } else {
    nodeIds = Object.keys(mapping);
  }

  const convoTime = (conv.create_time || 0) * 1000;
  const messages = [];
  for (const id of nodeIds) {
    const m = mapping[id]?.message;
    const role = m?.author?.role;
    if (role !== 'user' && role !== 'assistant') continue;
    if (m?.metadata?.is_visually_hidden_from_conversation) continue;
    const text = chatgptText(m);
    if (!text.trim()) continue;
    messages.push({ role, text, t: m.create_time ? m.create_time * 1000 : convoTime });
  }
  messages.sort((a, b) => a.t - b.t);

  return {
    platform: 'chatgpt',
    id: conv.conversation_id || conv.id || String(convoTime),
    title: conv.title || 'Untitled chat',
    createdAt: convoTime || messages[0]?.t || 0,
    messages,
  };
}

// ---------- Claude ----------
// conversations.json = [{ uuid, name, created_at (ISO), chat_messages: [{ sender, text, content, created_at }] }]
function claudeText(msg) {
  if (typeof msg.text === 'string' && msg.text.trim()) return msg.text;
  if (Array.isArray(msg.content)) {
    return msg.content
      .filter((c) => c?.type === 'text' && typeof c.text === 'string')
      .map((c) => c.text)
      .join('\n');
  }
  return '';
}

function parseClaudeConversation(conv) {
  const convoTime = Date.parse(conv.created_at) || 0;
  const messages = (conv.chat_messages || [])
    .map((m) => ({
      role: m.sender === 'human' ? 'user' : m.sender === 'assistant' ? 'assistant' : null,
      text: claudeText(m),
      t: Date.parse(m.created_at) || convoTime,
    }))
    .filter((m) => m.role && m.text.trim());

  return {
    platform: 'claude',
    id: conv.uuid || String(convoTime),
    title: conv.name || 'Untitled chat',
    createdAt: convoTime || messages[0]?.t || 0,
    messages,
  };
}

// ---------- Claude's newer export: a manifest that links to several ZIPs ----------
// The manifest only holds download links. We can't fetch them for the user (they need
// the user's Claude login), so we hand the conversation links back to the UI instead.
export class ManifestError extends Error {
  constructor(links) {
    super('This is the export manifest, not the chats themselves.');
    this.name = 'ManifestError';
    this.links = links;
  }
}

function isManifest(data) {
  return data && !Array.isArray(data) && Array.isArray(data.data_files);
}

function manifestLinks(data) {
  return data.data_files
    .filter((f) => f.category === 'conversations' && f.export_url)
    .map((f) => ({ filename: f.filename, url: f.export_url }));
}

// ---------- Detection ----------
// Returns normalized conversations, or null if this data isn't a chat export we know.
function detectAndParse(data) {
  if (isManifest(data)) throw new ManifestError(manifestLinks(data));
  if (data && !Array.isArray(data) && Array.isArray(data.conversations)) data = data.conversations;
  if (!Array.isArray(data) || data.length === 0) return null;
  const sample = data.find((c) => c && typeof c === 'object') || {};
  if ('mapping' in sample) return data.map(parseChatGPTConversation);
  if ('chat_messages' in sample) return data.map(parseClaudeConversation);
  return null;
}

// Handles a normal JSON file and JSON Lines (one conversation per line).
function parseJsonText(text) {
  try {
    return JSON.parse(text);
  } catch {
    const lines = text.split('\n').filter((l) => l.trim());
    try {
      return lines.map((l) => JSON.parse(l));
    } catch {
      return null;
    }
  }
}

export function parseConversationsJson(data) {
  const result = detectAndParse(data);
  if (result === null) throw new Error("This file doesn't look like a ChatGPT or Claude export.");
  return result;
}

const isJunk = (name) => name.startsWith('__MACOSX') || name.split('/').pop().startsWith('.');

async function parseZip(zip, depth = 0) {
  const files = Object.values(zip.files).filter((f) => !f.dir && !isJunk(f.name));
  const all = [];
  let manifest = null;

  // Read JSON files, checking the ones named like conversations first.
  const jsonFiles = files
    .filter((f) => /\.(json|jsonl)$/i.test(f.name))
    .sort((a, b) => /conversation/i.test(b.name) - /conversation/i.test(a.name));
  for (const entry of jsonFiles) {
    const data = parseJsonText(await entry.async('string'));
    try {
      const parsed = detectAndParse(data);
      if (parsed) all.push(...parsed);
    } catch (err) {
      if (err instanceof ManifestError) manifest = err;
      else throw err;
    }
  }

  // Some exports wrap ZIPs inside a ZIP; open one level down.
  if (depth === 0) {
    for (const entry of files.filter((f) => /\.zip$/i.test(f.name))) {
      const inner = await JSZip.loadAsync(await entry.async('arraybuffer'));
      all.push(...(await parseZip(inner, depth + 1)));
    }
  }

  if (all.length === 0 && manifest) throw manifest;
  return all;
}

// Accepts a .zip export, a conversations .json, or Claude's manifest .json.
export async function parseFile(file) {
  const name = file.name.toLowerCase();

  if (/\.(json|jsonl)$/.test(name)) {
    const data = parseJsonText(await file.text());
    if (data === null) throw new Error(`${file.name} isn't valid JSON.`);
    return parseConversationsJson(data);
  }

  if (name.endsWith('.zip')) {
    const conversations = await parseZip(await JSZip.loadAsync(file));
    if (conversations.length === 0) {
      throw new Error(
        `Couldn't find any chats inside ${file.name}. For Claude, make sure it's the conversations-000.zip file (not projects or memories).`
      );
    }
    return conversations;
  }

  throw new Error(`${file.name}: please upload the .zip export (or conversations.json).`);
}