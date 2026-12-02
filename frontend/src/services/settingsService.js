import api from './api';

const settingsService = {
  get: async () => {
    const response = await api.get('/api/settings');
    return response.data;
  },

  update: async (settingsData) => {
    const response = await api.put('/api/settings', settingsData);
    return response.data;
  },

  uploadPageImage: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/api/settings/upload-page', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};

export default settingsService;