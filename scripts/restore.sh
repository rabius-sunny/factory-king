#!/bin/bash

# Database restore script for Factory Management System
# Usage: ./restore.sh <backup_file.sql.gz>

if [ $# -eq 0 ]; then
    echo "Usage: $0 <backup_file.sql.gz>"
    echo "Example: $0 ./backups/factory_db_backup_20241202_143000.sql.gz"
    exit 1
fi

BACKUP_FILE=$1
DB_NAME="factory_management"
DB_USER="factory_user"
DB_HOST="localhost"
DB_PORT="5432"

# Check if backup file exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Backup file not found: $BACKUP_FILE"
    exit 1
fi

echo "⚠️  WARNING: This will replace all data in the database!"
echo "Database: $DB_NAME"
echo "Backup file: $BACKUP_FILE"
echo ""
read -p "Are you sure you want to continue? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Restore cancelled."
    exit 1
fi

echo "Starting database restore..."

# Extract backup file if it's compressed
if [[ $BACKUP_FILE == *.gz ]]; then
    echo "Extracting compressed backup..."
    SQL_FILE="${BACKUP_FILE%.gz}"
    gunzip -c $BACKUP_FILE > $SQL_FILE
    TEMP_FILE=true
else
    SQL_FILE=$BACKUP_FILE
    TEMP_FILE=false
fi

# Drop and recreate database
echo "Dropping existing database..."
dropdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME 2>/dev/null

echo "Creating new database..."
createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME

# Restore from backup
echo "Restoring data from backup..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME < $SQL_FILE

if [ $? -eq 0 ]; then
    echo "✅ Database restore completed successfully!"
else
    echo "❌ Database restore failed!"
    exit 1
fi

# Clean up temporary file
if [ "$TEMP_FILE" = true ]; then
    rm $SQL_FILE
    echo "Temporary files cleaned up."
fi

echo "Restore process completed."
