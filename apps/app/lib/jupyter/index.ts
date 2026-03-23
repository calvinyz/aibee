// Main exports for Jupyter services

export {
  getKernel,
  getKernelInfo,
  restartKernel,
  shutdownKernel,
} from './kernel';

export {
  getDirectory,
  createOrUpdateJupyterFile,
  readJupyterFile,
  deleteJupyterPath,
  listDirectory,
} from './filesystem';

export {
  EnhancedJupyterWebSocketClient,
  EnhancedJupyterWebSocketClient as JupyterWebSocketClient,  // Alias for backward compatibility
  type ConnectionState,
  type ReconnectionConfig,
} from './websocket-enhanced';

export {
  createJupyterNotebook,
} from './utils';

export * from './types';
export { JUPYTER_CONFIG } from './config';