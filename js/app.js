// Complete Music Identifier Application

console.log('Loading Music Identifier...');

// Configuration
const CONFIG = {
    GENIUS_TOKEN: "qTHeJSa1ilAZ4FwhXDZFMjpGACDmP0D7yvLsv0ZUpGkkNBpztLu3jUUAHbatd-oW",
    VAGALUME_API_KEY: "vagalume_demo",
    LASTFM_API_KEY: "afc7616dcfa5ca5499f4fa5e5846b4d8", // Registre-se em https://www.last.fm/api/account/create
    LOCAL_STORAGE_KEY: "musicas_salvas",
    MAX_RESULTS: 200
};

// Local Storage functions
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
            localStorage.setItem(CONFIG.LOCAL_STORAGE_KEY, JSON.stringify(data));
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
            return JSON.parse(localStorage.getItem(CONFIG.LOCAL_STORAGE_KEY)) || {};
        } catch {
            return {};
        }
    }
}

// API functions
class MusicAPI {
    static async searchGenius(query) {
        try {
            const url = `https://api.genius.com/search?q=${encodeURIComponent(query)}&per_page=${CONFIG.MAX_RESULTS}`;
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${CONFIG.GENIUS_TOKEN}`,
                    'X-Requested-With': 'XMLHttpRequest'
                },
                mode: 'cors'
            });
            
            if (!response.ok) throw new Error('Genius API error');
            
            const data = await response.json();
            const hits = data.response?.hits || [];
            
            return hits.map(hit => ({
                title: hit.result?.title || '',
                artist: hit.result?.primary_artist?.name || '',
                url: hit.result?.url || '',
                source: 'genius'
            }));
        } catch (error) {
            console.error('Genius search error (CORS expected):', error.message);
            return [];
        }
    }
    
    static async searchVagalume(query) {
        try {
            const url = `https://api.vagalume.com.br/search.excerpt?q=${encodeURIComponent(query)}&limit=${CONFIG.MAX_RESULTS}&apikey=${CONFIG.VAGALUME_API_KEY}`;
            const response = await fetch(url, {
                mode: 'cors'
            });
            
            if (!response.ok) throw new Error('Vagalume API error');
            
            const data = await response.json();
            const docs = data.response?.docs || [];
            
            return docs.map(doc => ({
                title: doc.title || '',
                artist: doc.band || '',
                url: doc.url || '',
                source: 'vagalume'
            }));
        } catch (error) {
            console.error('Vagalume search error (CORS expected):', error.message);
            return [];
        }
    }
    
    static async searchLastFM(query) {
        try {
            console.log('Searching Last.fm for:', query);
            
            // Verificar se temos uma API key válida
            if (!CONFIG.LASTFM_API_KEY || CONFIG.LASTFM_API_KEY === "YOUR_LASTFM_API_KEY") {
                console.warn('Last.fm API key not configured. Please get one from https://www.last.fm/api/account/create');
                return [];
            }
            
            const url = `https://ws.audioscrobble.com/2.0/?method=track.search&track=${encodeURIComponent(query)}&api_key=${CONFIG.LASTFM_API_KEY}&format=json&limit=${CONFIG.MAX_RESULTS}`;
            
            console.log('Last.fm URL:', url);
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`Last.fm API error: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            console.log('Last.fm raw response:', data);
            
            // Verificar se há erro na resposta
            if (data.error) {
                throw new Error(`Last.fm API error: ${data.error} - ${data.message}`);
            }
            
            const tracks = data.results?.trackmatches?.track || [];
            console.log('Last.fm tracks found:', tracks);
            
            // Garantir que tracks é um array
            const tracksArray = Array.isArray(tracks) ? tracks : [tracks];
            
            const results = tracksArray
                .filter(track => track && track.name) // Filtrar tracks válidos
                .map(track => ({
                    title: track.name || '',
                    artist: track.artist || '',
                    url: track.url || `https://www.last.fm/music/${encodeURIComponent(track.artist)}/_/${encodeURIComponent(track.name)}`,
                    source: 'lastfm'
                }));
            
            console.log('Last.fm processed results:', results);
            return results;
            
        } catch (error) {
            console.error('Last.fm search error:', error);
            return [];
        }
    }
    
    static async searchItunes(query) {
        try {
            console.log('Searching iTunes for:', query);
            
            const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${CONFIG.MAX_RESULTS}`;
            
            const response = await fetch(url);
            
            if (!response.ok) throw new Error('iTunes API error');
            
            const data = await response.json();
            const tracks = data.results || [];
            
            const results = tracks.map(track => ({
                title: track.trackName || '',
                artist: track.artistName || '',
                url: track.trackViewUrl || '',
                source: 'itunes'
            }));
            
            console.log('iTunes results:', results);
            return results;
            
        } catch (error) {
            console.error('iTunes search error:', error);
            return [];
        }
    }
}

// Main application class
class MusicIdentifier {
    constructor() {
        this.currentResults = [];
        this.selectedIndex = -1;
        this.initializeElements();
        this.bindEvents();
        this.updateStatus('Ready! Enter a lyric snippet or song name to search.');
        console.log('Music Identifier initialized successfully!');
    }
    
    initializeElements() {
        this.searchInput = document.getElementById('search-input');
        this.searchButton = document.getElementById('search-button');
        this.statusMessage = document.getElementById('status-message');
        this.resultsList = document.getElementById('results-list');
        this.openSelectedButton = document.getElementById('open-selected-button');
        
        console.log('Elements found:', {
            searchInput: !!this.searchInput,
            searchButton: !!this.searchButton,
            statusMessage: !!this.statusMessage,
            resultsList: !!this.resultsList,
            openSelectedButton: !!this.openSelectedButton
        });
    }
    
    bindEvents() {
        if (this.searchButton) {
            this.searchButton.addEventListener('click', () => {
                console.log('Search button clicked!');
                this.search();
            });
        }
        
        if (this.searchInput) {
            this.searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    console.log('Enter key pressed!');
                    this.search();
                }
            });
        }
        
        if (this.openSelectedButton) {
            this.openSelectedButton.addEventListener('click', () => this.openSelected());
        }
        
        if (this.resultsList) {
            this.resultsList.addEventListener('click', (e) => this.selectResult(e));
        }
        
        console.log('Events bound successfully!');
    }
    
    async search() {
        console.log('Search method called!');
        
        if (!this.searchInput) {
            console.error('Search input not found!');
            return;
        }
        
        const query = this.searchInput.value.trim();
        console.log('Search query:', query);
        
        if (!query) {
            this.updateStatus('Please enter a lyric snippet or song name.');
            return;
        }
        
        this.updateStatus('Searching... 🔍');
        this.selectedIndex = -1;
        
        if (this.resultsList) {
            this.resultsList.innerHTML = '';
        }
        
        // Search local storage first
        let results = LocalStorage.search(query);
        console.log('Local results:', results);
        
        // Try APIs in sequence with better error handling
        this.updateStatus('Searching music APIs... 🔍');
        
        try {
            // Try Last.fm first (most likely to work)
            try {
                const lastfmResults = await MusicAPI.searchLastFM(query);
                if (lastfmResults.length > 0) {
                    results = results.concat(lastfmResults);
                    console.log('Added Last.fm results:', lastfmResults.length);
                }
            } catch (error) {
                console.error('Last.fm failed:', error);
            }
            
            // Try iTunes
            try {
                const itunesResults = await MusicAPI.searchItunes(query);
                if (itunesResults.length > 0) {
                    results = results.concat(itunesResults);
                    console.log('Added iTunes results:', itunesResults.length);
                }
            } catch (error) {
                console.error('iTunes failed:', error);
            }
            
            // Try other APIs (they might fail due to CORS)
            try {
                const geniusResults = await Promise.race([
                    MusicAPI.searchGenius(query),
                    new Promise(resolve => setTimeout(() => resolve([]), 3000))
                ]);
                if (geniusResults.length > 0) {
                    results = results.concat(geniusResults);
                    console.log('Added Genius results:', geniusResults.length);
                }
            } catch (error) {
                console.error('Genius failed (expected):', error);
            }
            
            try {
                const vagalumeResults = await Promise.race([
                    MusicAPI.searchVagalume(query),
                    new Promise(resolve => setTimeout(() => resolve([]), 3000))
                ]);
                if (vagalumeResults.length > 0) {
                    results = results.concat(vagalumeResults);
                    console.log('Added Vagalume results:', vagalumeResults.length);
                }
            } catch (error) {
                console.error('Vagalume failed (expected):', error);
            }
            
        } catch (error) {
            console.error('API search error:', error);
        }
        
        // Remove duplicates
        const uniqueResults = this.removeDuplicates(results);
        console.log('Final unique results:', uniqueResults);
        
        if (uniqueResults.length === 0) {
            this.handleNoResults(query);
            return;
        }
        
        this.currentResults = uniqueResults.slice(0, CONFIG.MAX_RESULTS);
        this.displayResults(query, this.currentResults);
    }
    
    removeDuplicates(results) {
        const seen = new Set();
        return results.filter(item => {
            const key = `${item.title.toLowerCase()}|${item.artist.toLowerCase()}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }
    
    displayResults(query, results) {
        this.updateStatus(`${results.length} result(s) for: "${query}"`);
        
        if (!this.resultsList) {
            console.error('Results list not found!');
            return;
        }
        
        this.resultsList.innerHTML = '';
        
        results.forEach((result, index) => {
            const li = document.createElement('li');
            li.className = 'result-item';
            li.dataset.index = index;
            
            const sourceColor = this.getSourceColor(result.source);
            
            li.innerHTML = `
                <span class="song-info">${index + 1}. ${result.title} — ${result.artist}</span>
                <span class="source-badge" style="background-color: ${sourceColor}">[${result.source}]</span>
            `;
            this.resultsList.appendChild(li);
        });
        
        console.log('Results displayed successfully!');
    }
    
    getSourceColor(source) {
        const colors = {
            'local': '#4caf50',      // Green
            'genius': '#007c91',     // Teal
            'vagalume': '#ff9800',   // Orange
            'lastfm': '#d32f2f',     // Red
            'itunes': '#000000'      // Black
        };
        return colors[source] || '#007c91';
    }
    
    selectResult(event) {
        const li = event.target.closest('.result-item');
        if (!li) return;
        
        // Remove previous selection
        document.querySelectorAll('.result-item').forEach(item => {
            item.classList.remove('selected');
        });
        
        // Add selection to clicked item
        li.classList.add('selected');
        this.selectedIndex = parseInt(li.dataset.index);
        console.log('Selected:', this.currentResults[this.selectedIndex]);
    }
    
    openSelected() {
        if (this.selectedIndex === -1 || !this.currentResults[this.selectedIndex]) {
            alert('Please select a song from the list.');
            return;
        }
        
        const result = this.currentResults[this.selectedIndex];
        const shouldOpenYoutube = confirm('Would you like to listen on YouTube directly?');
        
        if (shouldOpenYoutube) {
            const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(result.title + ' ' + result.artist)}`;
            window.open(youtubeUrl, '_blank');
        } else if (result.url) {
            window.open(result.url, '_blank');
        } else {
            alert('No link available for this song.');
        }
    }
    
    handleNoResults(query) {
        this.updateStatus('No songs found. You can add one below.');
        
        if (this.resultsList) {
            this.resultsList.innerHTML = `
                <li style="padding: 20px; text-align: center; color: #666;">
                    No results found for "${query}". <br>
                    ${CONFIG.LASTFM_API_KEY === "YOUR_LASTFM_API_KEY" ? 
                        '<br><strong>Tip:</strong> Configure your Last.fm API key for better results!' : 
                        'Try different keywords or add a song manually.'}
                </li>
            `;
        }
        
        const userInput = prompt('Song not found.\nEnter in format: Title — Artist');
        
        if (userInput) {
            let title, artist;
            if (userInput.includes('—')) {
                [title, artist] = userInput.split('—').map(s => s.trim());
            } else if (userInput.includes('-')) {
                [title, artist] = userInput.split('-').map(s => s.trim());
            } else {
                title = userInput.trim();
                artist = '';
            }
            
            const link = prompt('Link (optional)\nPaste the song link (YouTube/Spotify/etc.):') || '';
            LocalStorage.save(query, title, artist, link);
            this.updateStatus('Thank you! Song added to local database.');
            
            // Show the newly added song
            this.currentResults = [{
                title: title,
                artist: artist,
                url: link,
                source: 'local'
            }];
            this.displayResults(query, this.currentResults);
        }
    }
    
    updateStatus(message) {
        if (this.statusMessage) {
            this.statusMessage.textContent = message;
        }
        console.log('Status:', message);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing Music Identifier...');
    
    // Check if elements exist
    const searchInput = document.getElementById('search-input');
    const searchButton = document.getElementById('search-button');
    
    if (!searchInput || !searchButton) {
        console.error('Required elements not found in DOM!');
        return;
    }
    
    // Initialize the app
    try {
        window.musicApp = new MusicIdentifier();
        console.log('App initialized successfully!');
        
        // Mostrar aviso sobre API key se necessário
        if (CONFIG.LASTFM_API_KEY === "YOUR_LASTFM_API_KEY") {
            console.warn('⚠️ Last.fm API key not configured. Get one from: https://www.last.fm/api/account/create');
        }
    } catch (error) {
        console.error('Error initializing app:', error);
    }
});

// Backup event listener in case DOMContentLoaded already fired
if (document.readyState === 'loading') {
    console.log('Document still loading, waiting for DOMContentLoaded...');
} else {
    console.log('Document already loaded, initializing immediately...');
    try {
        window.musicApp = new MusicIdentifier();
        if (CONFIG.LASTFM_API_KEY === "YOUR_LASTFM_API_KEY") {
            console.warn('⚠️ Last.fm API key not configured. Get one from: https://www.last.fm/api/account/create');
        }
    } catch (error) {
        console.error('Error initializing app immediately:', error);
    }
}