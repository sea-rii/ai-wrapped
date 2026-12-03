// Runs off the main thread so big exports (100MB+) don't freeze the page.
// Only the computed stats are sent back; raw chats never leave this worker.
import { parseFile, ManifestError } from './parsers.js';
import { computeAllYears } from './stats.js';

self.onmessage = async (e) => {
  const files = e.data.files;
  try {
    const conversations = [];
    let manifestLinks = null;

    for (let i = 0; i < files.length; i++) {
      self.postMessage({ type: 'progress', text: `Reading ${files[i].name}…` });
      try {
        conversations.push(...(await parseFile(files[i])));
      } catch (err) {
        // A manifest dropped alongside the real ZIPs is fine; only stop if it's all we got.
        if (err instanceof ManifestError) manifestLinks = err.links;
        else throw err;
      }
    }

    if (conversations.length === 0 && manifestLinks) {
      self.postMessage({ type: 'manifest', links: manifestLinks });
      return;
    }

    self.postMessage({ type: 'progress', text: `Crunching ${conversations.length.toLocaleString()} conversations…` });
    const byYear = computeAllYears(conversations);
    if (Object.keys(byYear).length === 0) throw new Error('No messages found in that export.');
    self.postMessage({ type: 'done', byYear });
  } catch (err) {
    self.postMessage({ type: 'error', message: err.message || String(err) });
  }
};