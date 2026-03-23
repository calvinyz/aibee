#!/usr/bin/env python3
"""
Database configuration module.
Loads database settings from environment variables or uses defaults.
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

# Database configuration
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", "5432")),
    "database": os.getenv("DB_NAME", "aibee_db"),
    "user": os.getenv("DB_USER", "aibee_user"),
    "password": os.getenv("DB_PASSWORD", "aibee_password")
}

# Alternative: Use DATABASE_URL if provided
DATABASE_URL = os.getenv("DATABASE_URL")
if DATABASE_URL:
    # Parse DATABASE_URL format: postgresql://user:password@host:port/database
    import re
    match = re.match(
        r"postgresql://([^:]+):([^@]+)@([^:]+):(\d+)/(.+)", DATABASE_URL)
    if match:
        DB_CONFIG = {
            "user": match.group(1),
            "password": match.group(2),
            "host": match.group(3),
            "port": int(match.group(4)),
            "database": match.group(5)
        }
