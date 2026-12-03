import axios from "axios";

export const API_KEY = import.meta.env.VITE_RESTCOUNTRIES_KEY;

// REST Countries v5 (v3.1 was retired). Every request needs a bearer token.
export const axiosInstances = axios.create({
  baseURL: "https://api.restcountries.com/countries/v5",
  timeout: 15000, // Show an error after 15s instead of loading forever
});

axiosInstances.interceptors.request.use((config) => {
  if (!API_KEY) {
    const err = new Error("Missing VITE_RESTCOUNTRIES_KEY");
    err.code = "NO_API_KEY";
    return Promise.reject(err);
  }
  config.headers.Authorization = `Bearer ${API_KEY}`;
  return config;
});
