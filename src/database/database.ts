import Database from "better-sqlite3";
import path from "node:path";

const databasePath = path.join(
  process.cwd(),
  "data",
  "wiki.db",
);

const database = new Database(databasePath);

export default database;
