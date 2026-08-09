import database from "./database";

database.exec(`
  ALTER TABLE articles
  ADD COLUMN print_content TEXT;

  ALTER TABLE articles
  ADD COLUMN translated_content TEXT;
`);

console.log("Database migration completed successfully");

database.close();
