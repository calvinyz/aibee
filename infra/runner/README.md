# runner

Dockerized Jupyter environment used to execute code from the AIBEE workspace. Exposes the Jupyter REST and WebSocket APIs so the frontend can create kernels, run code cells, and stream output in real time.

## Setup

```bash
docker-compose up -d
```

The Jupyter server will be available at `http://localhost:8888`. Configure the token and allowed origins in `docker-compose.yml` and `jupyter_notebook_config.py`.