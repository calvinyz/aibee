// Jupyter server configuration

export const JUPYTER_CONFIG = {
  // Base URL for Jupyter server - should be configured via environment variable
  baseUrl: process.env.NEXT_PUBLIC_JUPYTER_SERVER_URL,

  // Token for authentication - should be configured via environment variable
  token: process.env.NEXT_PUBLIC_JUPYTER_TOKEN || process.env.JUPYTER_TOKEN || '',

  // Default kernel name
  defaultKernelName: "python3",

  // Request timeout in milliseconds
  requestTimeout: 30000,

  // Kernel startup timeout in milliseconds
  kernelStartupTimeout: 60000,

  // Max retries for kernel startup
  maxKernelStartupRetries: 2,

  // Retry delay in milliseconds
  retryDelay: 1000,
};

// Helper to get headers for Jupyter API requests
export function getJupyterHeaders(): HeadersInit {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  return headers;
}
