const ARQUIVO_LOCAL = "musicas_salvas.json";

// Local storage functions
class LocalStorage {
    static save(snippet, title, artist, url = '') {
        const key = snippet.toLowerCase().trim();
        const data = this.getAll();
        
        if (!data[key]) {
            data[key] = [];
        }
        
        const exists = data[key].some(item => 
            item.title.toLowerCase() === title.toLowerCase() &&
            item.artist.toLowerCase() === artist.toLowerCase()
        );
        
        if (!exists) {
            data[key].push({ title, artist, url });
            localStorage.setItem(ARQUIVO_LOCAL, JSON.stringify(data));
        }
    }
    
    static search(snippet) {
        const key = snippet.toLowerCase().trim();
        const data = this.getAll();
        const results = [];
        
        for (const [storageKey, entries] of Object.entries(data)) {
            if (storageKey.includes(key) || key.includes(storageKey)) {
                entries.forEach(entry => {
                    results.push({
                        title: entry.title || '',
                        artist: entry.artist || '',
                        url: entry.url || '',
                        source: 'local'
                    });
                });
            }
        }
        
        return results;
    }
    
    static getAll() {
        try {
            return JSON.parse(localStorage.getItem(ARQUIVO_LOCAL)) || {};
        } catch {
            return {};
        }
    }
}