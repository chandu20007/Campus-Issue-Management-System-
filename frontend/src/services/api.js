// src/services/api.js
import axios from 'axios';
import jwt_decode from 'jwt-decode';

// Default base URL points to the Flask backend (includes the /api prefix)
// Vite exposes env vars via import.meta.env. Use VITE_API_URL in your .env
// Use the production API URL only when not in dev. During local development
// prefer the relative '/api' so Vite's dev server proxy (configured in
// vite.config.js) forwards API requests to the backend and avoids CORS.
const useProdApi = import.meta.env.VITE_API_URL && !import.meta.env.DEV;
const baseURL = useProdApi ? import.meta.env.VITE_API_URL : '/api';
const API = axios.create({ baseURL });

// Add JWT token to every request
API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) req.headers['Authorization'] = `Bearer ${token}`;
  return req;
});

export const getUserFromStorage = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    return jwt_decode(token);
  } catch (err) {
    return null;
  }
};

export default API;
