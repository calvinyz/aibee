// Types for Jupyter REST API responses

export interface JupyterKernel {
  id: string;
  name: string;
  last_activity: string;
  execution_state: 'idle' | 'busy' | 'starting' | 'restarting' | 'dead';
  connections: number;
}

export interface JupyterSession {
  id: string;
  path: string;
  name: string;
  type: string;
  kernel: JupyterKernel;
}

export interface JupyterContent {
  name: string;
  path: string;
  last_modified: string;
  created: string;
  content?: any;
  format?: string;
  mimetype?: string;
  size?: number;
  writable: boolean;
  type: 'directory' | 'file' | 'notebook';
}

export interface JupyterFileContent {
  name: string;
  path: string;
  type: 'file' | 'notebook';
  format: 'text' | 'base64' | 'json';
  content: string;
  mimetype?: string;
}

export interface JupyterError {
  message: string;
  reason?: string;
}

export interface KernelSpec {
  name: string;
  display_name: string;
  language: string;
}

// Jupyter WebSocket message types
export interface JupyterMessage {
  header: {
    msg_id: string;
    msg_type: string;
    username: string;
    session: string;
    date: string;
    version: string;
  };
  parent_header: Record<string, any>;
  metadata: Record<string, any>;
  content: Record<string, any>;
  buffers?: ArrayBuffer[];
  channel: 'shell' | 'iopub' | 'stdin' | 'control';
}

export interface ExecuteRequest {
  code: string;
  silent?: boolean;
  store_history?: boolean;
  user_expressions?: Record<string, any>;
  allow_stdin?: boolean;
  stop_on_error?: boolean;
}

export interface ExecuteReplyContent {
  status: 'ok' | 'error' | 'aborted';
  execution_count: number;
  user_expressions?: Record<string, any>;
  payload?: any[];
}

export interface StreamContent {
  name: 'stdout' | 'stderr';
  text: string;
}

export interface DisplayDataContent {
  data: Record<string, any>;
  metadata: Record<string, any>;
  transient?: Record<string, any>;
}

export interface ErrorContent {
  ename: string;
  evalue: string;
  traceback: string[];
}

export interface ExecuteInputContent {
  code: string;
  execution_count: number;
}

export interface StatusContent {
  execution_state: 'busy' | 'idle' | 'starting';
}

export interface JupyterWebSocketConfig {
  kernelId: string;
  sessionId?: string;
  username?: string;
  onMessage?: (message: JupyterMessage) => void;
  onOpen?: (event: Event) => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (event: Event) => void;
}