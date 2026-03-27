
import { User, UsageStats, ServiceHistoryItem } from '../types';

// This simulates a real Firebase Firestore service
export const dbService = {
  // Get system-wide stats
  getGlobalStats: async () => {
    return {
      totalUsers: 14250,
      totalGifts: 89200,
      totalShares: 45600,
      totalAiGenerations: 120500,
      liveMinutes: 204000 
    };
  },

  // Update user profile
  updateProfile: async (userId: string, data: Partial<User>) => {
    console.log(`Updating profile for ${userId}`, data);
    return true;
  },

  // Log an AI action and increment stats
  logActivity: async (user: User, type: ServiceHistoryItem['type'], detail: string) => {
    const newItem: ServiceHistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      timestamp: new Date().toISOString(),
      detail
    };

    const updatedStats = { ...user.stats };
    if (type === 'TTS') updatedStats.ttsCount++;
    if (type === 'STT') updatedStats.sttCount++;
    if (type === 'IMAGE') updatedStats.imagesCount++;
    if (type === 'LIVE') updatedStats.liveMinutes += 1;
    if (type === 'SHARE') updatedStats.sharesCount++;
    if (type === 'QURAN') updatedStats.quranAyahsCount++;

    return {
      history: [newItem, ...user.history].slice(0, 20),
      stats: updatedStats
    };
  }
};
