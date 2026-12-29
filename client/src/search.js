const normalize = (text) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

// Current year's matches come first, then the remaining years from newest to oldest.
export function searchCards(cards, query, currentYear) {
    const needle = normalize(query.trim());
    if (!needle) return [];

    return cards.flatMap(({year, name, displayName, tiles}) => tiles.flatMap((text, index) => {
        const start = normalize(String(text ?? '')).indexOf(needle);
        return start < 0 ? [] : [{year, name, displayName, index, text: String(text), start, length: needle.length}];
    })).sort((a, b) => (b.year === currentYear) - (a.year === currentYear) || b.year - a.year);
}
