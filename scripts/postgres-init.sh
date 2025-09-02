#!/bin/bash

# PostgreSQL initialization script for production
# This script sets up optimized PostgreSQL configuration

echo "Configuring PostgreSQL for production..."

# Create optimized postgresql.conf settings
cat << 'EOF' > /tmp/postgresql_optimizations.conf
# Memory Settings
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
work_mem = 4MB

# Checkpoint Settings
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100

# Query Planner Settings
random_page_cost = 1.1
effective_io_concurrency = 200

# Write Ahead Logging
min_wal_size = 1GB
max_wal_size = 4GB

# Connection Settings
max_connections = 200

# Logging
log_min_duration_statement = 1000
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '
log_checkpoints = on
log_connections = on
log_disconnections = on
log_lock_waits = on

# Stats
shared_preload_libraries = 'pg_stat_statements'
pg_stat_statements.track = all
pg_stat_statements.max = 10000
track_activity_query_size = 2048
EOF

echo "PostgreSQL optimization settings created."
echo "Apply these settings to your postgresql.conf file and restart PostgreSQL."
