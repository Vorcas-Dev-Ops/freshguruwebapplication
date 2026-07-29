const fs = require('fs-extra');
const path = require('path');
const crypto = require('crypto');
const archiver = require('archiver');
const AdmZip = require('adm-zip');
const { exec } = require('child_process');
const db = require('../db');

const BACKUP_DIR = path.join(__dirname, '../backups');
fs.ensureDirSync(BACKUP_DIR);

const PGDUMP_PATH = `"C:\\Program Files\\PostgreSQL\\16\\bin\\pg_dump.exe"`;
const PSQL_PATH = `"C:\\Program Files\\PostgreSQL\\16\\bin\\psql.exe"`;

const getEncryptionKey = () => {
  const keyHex = process.env.BACKUP_ENCRYPTION_KEY;
  if (!keyHex) throw new Error('BACKUP_ENCRYPTION_KEY is missing from .env');
  return Buffer.from(keyHex, 'hex');
};

const writeAuditLog = async (actionType, desc, userId = null) => {
  await db.query(
    'INSERT INTO audit_logs (action_type, action_description, performed_by) VALUES ($1, $2, $3)',
    [actionType, desc, userId]
  );
};

const emitProgress = (io, progress, message) => {
  if (io) {
    io.emit('backupProgress', { progress, message });
  }
};

const createBackup = async (options, io, userId) => {
  const isFull = options.full;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const typeStr = isFull ? 'full_backup' : 'partial_backup';
  const filename = `${typeStr}_${timestamp}.zip.enc`;
  const filePath = path.join(BACKUP_DIR, filename);

  let tempSqlPath = null;

  try {
    emitProgress(io, 10, 'Initializing backup sequence...');

    const archive = archiver('zip', { zlib: { level: 9 } });
    
    // Setup AES Encryption stream
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(16);
    
    const output = fs.createWriteStream(filePath);
    output.write(iv); // prepend IV to the file

    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    
    // Pipe archiver -> cipher -> file
    archive.pipe(cipher).pipe(output);

    archive.on('error', (err) => { throw err; });

    if (isFull) {
      emitProgress(io, 30, 'Exporting PostgreSQL database via pg_dump...');
      tempSqlPath = path.join(BACKUP_DIR, `temp_${timestamp}.sql`);
      
      const dumpCmd = `${PGDUMP_PATH} -U ${process.env.DB_USER} -h ${process.env.DB_HOST} -p ${process.env.DB_PORT} -F p -f "${tempSqlPath}" ${process.env.DB_NAME}`;
      
      await new Promise((resolve, reject) => {
        exec(dumpCmd, { env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD } }, (error, stdout, stderr) => {
          if (error) {
            console.error('pg_dump error:', stderr);
            reject(error);
          } else {
            resolve();
          }
        });
      });

      emitProgress(io, 50, 'Compressing SQL dump...');
      archive.file(tempSqlPath, { name: 'database.sql' });
      
      // Also add settings, invoices, uploads if they exist
      const uploadsDir = path.join(__dirname, '../uploads');
      if (fs.existsSync(uploadsDir)) {
        archive.directory(uploadsDir, 'uploads');
      }
    } else {
      emitProgress(io, 30, 'Extracting partial JSON records...');
      const tables = {
        partners: 'partners',
        products: 'products',
        inventory: 'products',
        orders: 'orders',
        order_items: 'order_items',
        expenses: 'expenses',
        categories: 'categories',
        drivers: 'drivers'
      };

      const exportedTables = new Set();
      for (const [key, table] of Object.entries(tables)) {
        if (options[key] && !exportedTables.has(table)) {
          const result = await db.query(`SELECT * FROM ${table}`);
          archive.append(JSON.stringify(result.rows, null, 2), { name: `data/${table}.json` });
          exportedTables.add(table);
        }
      }
    }

    emitProgress(io, 70, 'Finalizing archive and encrypting (AES-256)...');
    
    const manifest = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      type: isFull ? 'Full' : 'Partial',
      included: options
    };
    archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' });

    await archive.finalize();

    // wait for output stream to close
    await new Promise((resolve) => output.on('close', resolve));

    emitProgress(io, 90, 'Logging to archival history...');
    
    if (tempSqlPath && fs.existsSync(tempSqlPath)) {
      fs.removeSync(tempSqlPath);
    }

    const stats = fs.statSync(filePath);
    
    // Save to DB
    await db.query(
      'INSERT INTO backup_history (backup_name, backup_type, backup_size, backup_status, backup_path, encrypted, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [filename, isFull ? 'Full' : 'Partial', stats.size, 'Completed', filePath, true, userId]
    );

    await writeAuditLog('BACKUP_CREATED', `Created ${isFull ? 'Full' : 'Partial'} backup archive: ${filename}`, userId);

    emitProgress(io, 100, 'Backup completed successfully!');
    return { success: true, filename };

  } catch (err) {
    console.error(err);
    if (tempSqlPath && fs.existsSync(tempSqlPath)) fs.removeSync(tempSqlPath);
    
    await db.query(
      'INSERT INTO backup_history (backup_name, backup_type, backup_size, backup_status, backup_path, encrypted, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [filename, isFull ? 'Full' : 'Partial', 0, 'Failed', filePath, true, userId]
    );
    await writeAuditLog('BACKUP_FAILED', `Failed to create backup: ${err.message}`, userId);
    
    emitProgress(io, 100, 'Backup failed due to an error.');
    throw err;
  }
};

const restoreBackup = async (filename, io, userId) => {
  const filePath = path.join(BACKUP_DIR, filename);
  if (!fs.existsSync(filePath)) {
    throw new Error('Backup file not found');
  }

  const tempExtractDir = path.join(BACKUP_DIR, `temp_restore_${Date.now()}`);
  const decryptedZipPath = path.join(BACKUP_DIR, `temp_decrypted_${Date.now()}.zip`);

  try {
    emitProgress(io, 10, 'Verifying encrypted archive...');
    const key = getEncryptionKey();

    // Read IV (first 16 bytes)
    const fd = fs.openSync(filePath, 'r');
    const iv = Buffer.alloc(16);
    fs.readSync(fd, iv, 0, 16, 0);
    fs.closeSync(fd);

    emitProgress(io, 25, 'Decrypting archive (AES-256)...');
    
    const input = fs.createReadStream(filePath, { start: 16 });
    const output = fs.createWriteStream(decryptedZipPath);
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

    await new Promise((resolve, reject) => {
      input.pipe(decipher).pipe(output)
        .on('finish', resolve)
        .on('error', reject);
    });

    emitProgress(io, 45, 'Extracting contents...');
    
    const zip = new AdmZip(decryptedZipPath);
    zip.extractAllTo(tempExtractDir, true);

    const manifestPath = path.join(tempExtractDir, 'manifest.json');
    const sqlPath = path.join(tempExtractDir, 'database.sql');
    const uploadsDir = path.join(tempExtractDir, 'uploads');

    if (fs.existsSync(sqlPath)) {
      emitProgress(io, 60, 'Restoring PostgreSQL database...');
      // Execute psql to restore
      const restoreCmd = `${PSQL_PATH} -U ${process.env.DB_USER} -h ${process.env.DB_HOST} -p ${process.env.DB_PORT} -d ${process.env.DB_NAME} -f "${sqlPath}"`;
      
      await new Promise((resolve, reject) => {
        exec(restoreCmd, { env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD } }, (error, stdout, stderr) => {
          // psql sometimes outputs to stderr even on success, so we check error code
          if (error) {
            console.error('psql restore error:', stderr);
            reject(error);
          } else {
            resolve();
          }
        });
      });
    } else {
      emitProgress(io, 60, 'Restoring partial JSON data...');
      // Process JSON files
      const client = await db.pool.connect();
      try {
        await client.query('BEGIN');
        const dataDir = path.join(tempExtractDir, 'data');
        if (fs.existsSync(dataDir)) {
          const files = fs.readdirSync(dataDir);
          for (const file of files) {
            if (file.endsWith('.json')) {
              const tableName = file.replace('.json', '');
              const content = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
              await client.query(`TRUNCATE TABLE "${tableName}" RESTART IDENTITY CASCADE`);
              
              if (content.length > 0) {
                const columns = Object.keys(content[0]);
                const columnsStr = columns.map(c => `"${c}"`).join(', ');
                for (const row of content) {
                  const values = columns.map(col => row[col]);
                  const placeholders = columns.map((_, idx) => `$${idx + 1}`).join(', ');
                  await client.query(`INSERT INTO "${tableName}" (${columnsStr}) VALUES (${placeholders})`, values);
                }
              }
            }
          }
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    if (fs.existsSync(uploadsDir)) {
      emitProgress(io, 85, 'Restoring file uploads...');
      fs.copySync(uploadsDir, path.join(__dirname, '../uploads'), { overwrite: true });
    }

    emitProgress(io, 95, 'Finalizing system wipe and logging...');
    
    // Get backup ID
    const backupResult = await db.query('SELECT backup_id FROM backup_history WHERE backup_name = $1', [filename]);
    const backupId = backupResult.rows.length > 0 ? backupResult.rows[0].backup_id : null;

    await db.query(
      'INSERT INTO restore_logs (backup_id, restored_by, restore_status) VALUES ($1, $2, $3)',
      [backupId, userId, 'Completed']
    );
    await writeAuditLog('BACKUP_RESTORED', `Restored system from archive: ${filename}`, userId);

    // Cleanup temp files
    fs.removeSync(tempExtractDir);
    fs.removeSync(decryptedZipPath);

    emitProgress(io, 100, 'System restored successfully. Restarting...');
    return { success: true };

  } catch (err) {
    console.error(err);
    if (fs.existsSync(tempExtractDir)) fs.removeSync(tempExtractDir);
    if (fs.existsSync(decryptedZipPath)) fs.removeSync(decryptedZipPath);
    
    await writeAuditLog('RESTORE_FAILED', `Failed to restore from archive ${filename}: ${err.message}`, userId);
    emitProgress(io, 100, 'System restore failed.');
    throw err;
  }
};

module.exports = {
  createBackup,
  restoreBackup,
  writeAuditLog
};
