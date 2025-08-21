const CONFIG = {
    GENIUS_TOKEN: "qTHeJSa1ilAZ4FwhXDZFMjpGACDmP0D7yvLsv0ZUpGkkNBpztLu3jUUAHbatd-oW",
    VAGALUME_API_KEY: "vagalume_demo",
    MAX_RESULTS: 12
};

// API functions for searching music (usando proxies para evitar CORS)
class MusicAPI {
    static async searchGenius(query) {
        try {
            // Usando um proxy CORS para acessar a API do Genius
            const proxyUrl = 'https://cors-anywhere.herokuapp.com/';
            const url = `${proxyUrl}https://api.genius.com/search?q=${encodeURIComponent(query)}&per_page=${CONFIG.MAX_RESULTS}`;
            
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${CONFIG.GENIUS_TOKEN}`,
                    'X-Requested-With': 'XMLHttpRequest'
                }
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
            console.error('Genius search error:', error);
            return [];
        }
    }
    
    static async searchVagalume(query) {
        try {
            // Vagalume tem CORS habilitado, então pode funcionar diretamente
            const url = `https://api.vagalume.com.br/search.excerpt?q=${encodeURIComponent(query)}&limit=${CONFIG.MAX_RESULTS}&apikey=${CONFIG.VAGALUME_API_KEY}`;
            const response = await fetch(url);
            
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
            console.error('Vagalume search error:', error);
            return [];
        }
    }
    
    // Fallback: simulação de busca quando APIs não funcionam
    static searchFallback(query) {
        const mockResults = [
            {
                title: "Shape of You",
                artist: "Ed Sheeran",
                url: "https://www.youtube.com/watch?v=JGwWNGJdvx8",
                source: "fallback"
            },
            {
                title: "Blinding Lights",
                artist: "The Weeknd",
                url: "https://www.youtube.com/watch?v=4NRXx6U8ABQ",
                source: "fallback"
            },
            {
                title: "Someone Like You",
                artist: "Adele",
                url: "https://www.youtube.com/watch?v=hLQl3WQQoQ0",
                source: "fallback"
            }
        ];
        
        // Filtrar resultados que contenham a query
        return mockResults.filter(result => 
            result.title.toLowerCase().includes(query.toLowerCase()) ||
            result.artist.toLowerCase().includes(query.toLowerCase())
        );
    }
}