const STATUS_FALLBACKS = {
  400: 'Invalid request. Please check your input values.',
  401: 'Your session has expired or credentials are invalid. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'A conflicting record already exists.',
  500: 'Server error occurred. Please try again later.',
};

/**
 * Extracts a clean, user-friendly error message from an Axios error
 * without exposing stack traces or internal server details.
 */
export function getApiErrorMessage(error, fallback = 'An unexpected error occurred.') {
  if (!error) return fallback;

  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please verify the backend server is responding.';
  }

  if (!error.response) {
    return 'Network unavailable. Please verify the backend server is running at the configured API URL.';
  }

  const { status, data } = error.response;
  if (data && typeof data.message === 'string' && data.message.trim()) {
    if (status >= 500 && data.message.includes('\n')) {
      return STATUS_FALLBACKS[500];
    }
    return data.message;
  }

  return STATUS_FALLBACKS[status] || fallback;
}
