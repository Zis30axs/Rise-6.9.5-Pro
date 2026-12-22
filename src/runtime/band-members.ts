import book from '../worldbook/band-vocalists.json' with { type: 'json' };

// Portraits can use every entry. Only authored, enabled members join the world.
export const enabledBandEntries = book.entries.filter(entry => entry.enabled && entry.content.trim());
