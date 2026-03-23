# Use official Redis Alpine image for smaller size
FROM redis:7.2-alpine

# Set working directory
WORKDIR /usr/local/etc/redis

# Copy custom Redis configuration
COPY redis.conf /usr/local/etc/redis/redis.conf

# Create directory for Redis data persistence
RUN mkdir -p /data && \
    chown redis:redis /data

# Expose Redis port
EXPOSE 6379

# Use custom configuration file
CMD ["redis-server", "/usr/local/etc/redis/redis.conf"]
