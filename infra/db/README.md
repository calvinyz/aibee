# db

PostgreSQL database for AIBEE. Contains the full application schema: users, classes, class membership, tutorials, projects, assignments, submissions, blocks, and block categories.

## Setup

```bash
docker-compose up -d
```

The database is initialized from `init.sql` on first run. Schema changes are managed via Drizzle ORM in `apps/app`.