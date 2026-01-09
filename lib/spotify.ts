import SpotifyWebApi from "spotify-web-api-node";
import { env } from "./env";

// Initialize Spotify API client
export const spotifyApi = new SpotifyWebApi({
  clientId: env.SPOTIFY_CLIENT_ID,
  clientSecret: env.SPOTIFY_CLIENT_SECRET,
  redirectUri: env.SPOTIFY_REDIRECT_URI,
});

// Get access token using client credentials
async function getAccessToken() {
  try {
    const data = await spotifyApi.clientCredentialsGrant();
    spotifyApi.setAccessToken(data.body.access_token);
    
    // Refresh token before it expires (expires in 1 hour)
    setTimeout(() => {
      getAccessToken();
    }, (data.body.expires_in - 60) * 1000);
    
    return data.body.access_token;
  } catch (error) {
    console.error("Error getting Spotify access token:", error);
    throw error;
  }
}

// Initialize access token
getAccessToken();

export interface SpotifyTrack {
  id: string;
  name: string;
  artist: string;
  album: string;
  albumArt: string;
  previewUrl: string | null;
  duration: number;
  uri: string;
}

export const spotifyService = {
  // Search tracks
  async searchTracks(query: string, limit: number = 10): Promise<SpotifyTrack[]> {
    try {
      const response = await spotifyApi.searchTracks(query, { limit });
      
      return (response.body.tracks?.items || []).map((track) => ({
        id: track.id,
        name: track.name,
        artist: track.artists.map((a) => a.name).join(", "),
        album: track.album.name,
        albumArt: track.album.images[0]?.url || "",
        previewUrl: track.preview_url,
        duration: track.duration_ms,
        uri: track.uri,
      }));
    } catch (error) {
      console.error("Spotify search error:", error);
      throw error;
    }
  },

  // Get track details
  async getTrack(trackId: string): Promise<SpotifyTrack | null> {
    try {
      const response = await spotifyApi.getTrack(trackId);
      const track = response.body;

      return {
        id: track.id,
        name: track.name,
        artist: track.artists.map((a) => a.name).join(", "),
        album: track.album.name,
        albumArt: track.album.images[0]?.url || "",
        previewUrl: track.preview_url,
        duration: track.duration_ms,
        uri: track.uri,
      };
    } catch (error) {
      console.error("Spotify get track error:", error);
      throw error;
    }
  },

  // Get playlist tracks
  async getPlaylistTracks(playlistId: string): Promise<SpotifyTrack[]> {
    try {
      const response = await spotifyApi.getPlaylistTracks(playlistId);
      
      return (response.body.items || [])
        .filter((item) => item.track)
        .map((item) => {
          const track = item.track!;
          return {
            id: track.id!,
            name: track.name,
            artist: track.artists.map((a) => a.name).join(", "),
            album: track.album.name,
            albumArt: track.album.images[0]?.url || "",
            previewUrl: track.preview_url,
            duration: track.duration_ms,
            uri: track.uri,
          };
        });
    } catch (error) {
      console.error("Spotify get playlist error:", error);
      throw error;
    }
  },

  // Get new releases
  async getNewReleases(limit: number = 10): Promise<any[]> {
    try {
      const response = await spotifyApi.getNewReleases({ limit });
      return response.body.albums?.items || [];
    } catch (error) {
      console.error("Spotify new releases error:", error);
      throw error;
    }
  },

  // Get featured playlists
  async getFeaturedPlaylists(limit: number = 10): Promise<any[]> {
    try {
      const response = await spotifyApi.getFeaturedPlaylists({ limit });
      return response.body.playlists?.items || [];
    } catch (error) {
      console.error("Spotify featured playlists error:", error);
      throw error;
    }
  },
};

export default spotifyService;
