#!/bin/bash

# Database backup script for Factory Management System
# This script creates a backup of the PostgreSQL database

# Configuration
DB_NAME="factory_management"
DB_USER="factory_user"
DB_HOST="localhost"
DB_PORT="5432"
BACKUP_DIR="./backups"
RETENTION_DAYS=30

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Generate backup filename with timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/factory_db_backup_$TIMESTAMP.sql"

echo "Starting database backup..."
echo "Database: $DB_NAME"
echo "Backup file: $BACKUP_FILE"

# Create backup
pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME > $BACKUP_FILE

if [ $? -eq 0 ]; then
    echo "✅ Database backup completed successfully!"
    echo "Backup saved to: $BACKUP_FILE"
    
    # Compress the backup
    gzip $BACKUP_FILE
    echo "✅ Backup compressed: $BACKUP_FILE.gz"
    
    # Clean up old backups (older than RETENTION_DAYS)
    find $BACKUP_DIR -name "factory_db_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete
    echo "✅ Old backups cleaned up (retention: $RETENTION_DAYS days)"
    
else
    echo "❌ Database backup failed!"
    exit 1
fi

echo "Backup process completed."
