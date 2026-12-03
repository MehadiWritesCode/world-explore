// Turns an axios error into a message a user (or developer) can act on.
export const describeError = (err) => {
  if (err.code === "NO_API_KEY") {
    return "No API key found. Create a .env.local file with VITE_RESTCOUNTRIES_KEY=your_key, then restart `npm run dev`.";
  }

  const status = err.response?.status;
  const apiMessage = err.response?.data?.errors?.[0]?.message;

  switch (status) {
    case 401:
      return "The API key is missing, invalid, revoked or expired. Check VITE_RESTCOUNTRIES_KEY.";
    case 403:
      return (
        apiMessage ||
        "Access denied. Your account may have hit its monthly request limit."
      );
    case 404:
      return "Country not found (404).";
    case 410:
      return "This API version is no longer active (410).";
    case 429:
      return "Too many requests. Wait a few seconds and try again.";
    default:
  }

  if (err.code === "ECONNABORTED") {
    return "The server took too long to respond (timeout).";
  }
  if (status) return `Server error (${status}).`;

  // No response at all: usually CORS, a blocked network, or no internet.
  return "The request never reached the API. If your internet works, add `localhost` to your key's Allowed origins at restcountries.com/api-keys (CORS), then try again.";
};
