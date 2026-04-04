import { create } from 'zustand';
import { Alert } from 'react-native';
import i18n from '../i18n';
import { api } from '../services/api';
import type { ImageMessage } from '../types';

interface GalleryState {
  images: ImageMessage[];
  isLoading: boolean;
  fetchImages: (month?: string) => Promise<void>;
  imagesByDate: Record<string, ImageMessage[]>;
}

export const useGalleryStore = create<GalleryState>((set) => ({
  images: [],
  isLoading: false,
  imagesByDate: {},

  fetchImages: async (month?: string) => {
    set({ isLoading: true });
    try {
      const images = await api.chat.getImages(month);
      const byDate: Record<string, ImageMessage[]> = {};
      for (const img of images) {
        const date = img.created_at.split('T')[0]!;
        if (!byDate[date]) byDate[date] = [];
        byDate[date].push(img);
      }
      set({ images, imagesByDate: byDate });
    } catch (error: any) {
      console.error('Failed to fetch images:', error);
      Alert.alert(i18n.t('errors.networkError'));
    } finally {
      set({ isLoading: false });
    }
  },
}));
