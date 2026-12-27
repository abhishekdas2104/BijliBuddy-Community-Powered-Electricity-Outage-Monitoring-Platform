import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bijlibuddy_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const LUDHIANA_LOCALITIES = [
  { name: 'Model Town', lat: 30.8856, lng: 75.8442 },
  { name: 'Sarabha Nagar', lat: 30.8891, lng: 75.8225 },
  { name: 'Dugri', lat: 30.8698, lng: 75.8463 },
  { name: 'Civil Lines', lat: 30.9126, lng: 75.8339 },
  { name: 'Ferozepur Road', lat: 30.8935, lng: 75.8021 }
];

export const ISSUE_CATEGORIES = [
  'Complete power outage',
  'Voltage fluctuation',
  'Transformer problem',
  'Fallen electricity wire',
  'Electrical hazard',
  'Other electricity-related problem'
];

export const INCIDENT_STATUSES = [
  'Reported',
  'Community Confirmed',
  'Under Investigation',
  'Work in Progress',
  'Resolved'
];

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getImageUrl(photoUrl) {
  if (!photoUrl) return '';
  if (photoUrl.startsWith('http') || photoUrl.startsWith('/images/')) {
    return photoUrl;
  }
  const apiUrl = import.meta.env.VITE_API_URL || '';
  if (apiUrl.startsWith('http')) {
    const origin = apiUrl.replace(/\/api\/?$/, '');
    return `${origin}${photoUrl}`;
  }
  return photoUrl;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error && error.response && error.response.data && error.response.data.message) {
    return error.response.data.message;
  }
  if (error && error.message) {
    return error.message;
  }
  return fallback;
}

export default api;
