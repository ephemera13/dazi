import * as SQLite from "expo-sqlite";

const DATABASE_NAME = "dazi.db";

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase() {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME).then(
      async (database) => {
        await database.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
        `);

        return database;
      },
    );
  }

  return databasePromise;
}

export async function readSetting(key: string) {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = ?",
    key,
  );

  return row?.value ?? null;
}

export async function writeSetting(key: string, value: string) {
  const database = await getDatabase();

  await database.runAsync(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`,
    key,
    value,
    new Date().toISOString(),
  );
}

export async function resetDatabaseConnectionForTests() {
  if (databasePromise) {
    const database = await databasePromise;
    await database.closeAsync();
  }

  databasePromise = null;
}
