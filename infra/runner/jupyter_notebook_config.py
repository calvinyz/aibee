import os

# ============================================================================
# Authentication Configuration (Environment-Based)
# ============================================================================

# Read token from environment variable
# - Local: JUPYTER_TOKEN="" (empty string = no authentication)
# - AWS: JUPYTER_TOKEN="<secure-token>" (from AWS Secrets Manager)
jupyter_token = os.environ.get('JUPYTER_TOKEN', '')

if jupyter_token:
    # Token authentication enabled (AWS production)
    c.ServerApp.token = jupyter_token
    c.ServerApp.password = ''
else:
    # No authentication (local development only)
    c.ServerApp.token = ''
    c.ServerApp.password = ''

# ============================================================================
# CORS Configuration (Environment-Based)
# ============================================================================
# Allow origins based on environment
# Local: JUPYTER_ALLOW_ORIGIN='*' (any origin)
# DEV/STAGE/PROD: JUPYTER_ALLOW_ORIGIN='https://aibee.example.com' (specific domain)
allowed_origin = os.environ.get('JUPYTER_ALLOW_ORIGIN', '*')
c.ServerApp.allow_origin = allowed_origin
c.ServerApp.allow_credentials = True

# Configuration file for notebook.
c.ServerApp.open_browser = False
c.ServerApp.terminals_enabled = False