import { google, youtube_v3 } from "googleapis";
import { env } from "./env";

// Initialize YouTube API client
const youtube = google.youtube({
  version: "v3",
  auth: env.YOUTUBE_API_KEY,
});

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
  viewCount?: string;
  likeCount?: string;
  duration?: string;
}

export const youtubeService = {
  // Search for videos
  async searchVideos(query: string, maxResults: number = 10): Promise<YouTubeVideo[]> {
    try {
      const response = await youtube.search.list({
        part: ["snippet"],
        q: query,
        type: ["video"],
        maxResults,
        videoEmbeddable: "true",
      });

      return (response.data.items || []).map((item) => ({
        id: item.id?.videoId || "",
        title: item.snippet?.title || "",
        description: item.snippet?.description || "",
        thumbnail: item.snippet?.thumbnails?.high?.url || "",
        channelTitle: item.snippet?.channelTitle || "",
        publishedAt: item.snippet?.publishedAt || "",
      }));
    } catch (error) {
      console.error("YouTube search error:", error);
      throw error;
    }
  },

  // Get video details
  async getVideoDetails(videoId: string): Promise<YouTubeVideo | null> {
    try {
      const response = await youtube.videos.list({
        part: ["snippet", "statistics", "contentDetails"],
        id: [videoId],
      });

      const video = response.data.items?.[0];
      if (!video) return null;

      return {
        id: video.id || "",
        title: video.snippet?.title || "",
        description: video.snippet?.description || "",
        thumbnail: video.snippet?.thumbnails?.high?.url || "",
        channelTitle: video.snippet?.channelTitle || "",
        publishedAt: video.snippet?.publishedAt || "",
        viewCount: video.statistics?.viewCount || undefined,
        likeCount: video.statistics?.likeCount || undefined,
        duration: video.contentDetails?.duration || undefined,
      };
    } catch (error) {
      console.error("YouTube video details error:", error);
      throw error;
    }
  },

  // Get popular videos
  async getPopularVideos(maxResults: number = 10): Promise<YouTubeVideo[]> {
    try {
      const response = await youtube.videos.list({
        part: ["snippet", "statistics"],
        chart: "mostPopular",
        maxResults,
        regionCode: "US",
      });

      return (response.data.items || []).map((item) => ({
        id: item.id || "",
        title: item.snippet?.title || "",
        description: item.snippet?.description || "",
        thumbnail: item.snippet?.thumbnails?.high?.url || "",
        channelTitle: item.snippet?.channelTitle || "",
        publishedAt: item.snippet?.publishedAt || "",
        viewCount: item.statistics?.viewCount || undefined,
        likeCount: item.statistics?.likeCount || undefined,
      }));
    } catch (error) {
      console.error("YouTube popular videos error:", error);
      throw error;
    }
  },
};

export default youtubeService;
