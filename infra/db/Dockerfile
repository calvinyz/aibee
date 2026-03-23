FROM pgvector/pgvector:0.8.0-pg17

ENV POSTGRES_PASSWORD=aibee_password
ENV POSTGRES_USER=aibee_user
ENV POSTGRES_DB=aibee_db

# Copy initialization script
COPY init.sql /docker-entrypoint-initdb.d/

