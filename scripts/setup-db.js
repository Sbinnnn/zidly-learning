
const mysql = require('mysql2/promise');

// Configuration for GCP Cloud SQL
// NOTE: Ensure you are running this in an environment with access to the Unix socket
// or update 'host' to 127.0.0.1 if using Cloud SQL Proxy via TCP.
const dbConfig = {
  user: 'root', // UPDATE THIS if you use a different user
  password: '', // UPDATE THIS if you have a password
  database: 'users',
  socketPath: '/cloudsql/hack-486020:us-central1:free-trial-first-project'
};

const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    university VARCHAR(255),
    year VARCHAR(50),
    role VARCHAR(50),
    support_needs TEXT,
    created_at BIGINT
  )`,
  `CREATE TABLE IF NOT EXISTS study_sessions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    title VARCHAR(255),
    date BIGINT,
    status VARCHAR(50),
    material MEDIUMTEXT,
    image LONGTEXT,
    current_level INT,
    baseline_level INT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(36) PRIMARY KEY,
    session_id VARCHAR(36) NOT NULL,
    role VARCHAR(20),
    content TEXT,
    timestamp BIGINT,
    explanation_json JSON,
    is_summary BOOLEAN DEFAULT FALSE,
    inline_explanations_json JSON,
    instructor_question_json JSON,
    generated_visual LONGTEXT,
    can_simplify_visual BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (session_id) REFERENCES study_sessions(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS summaries (
    id VARCHAR(36) PRIMARY KEY,
    session_id VARCHAR(36) NOT NULL,
    session_title VARCHAR(255),
    content TEXT,
    date BIGINT,
    level INT,
    export_markdown TEXT,
    FOREIGN KEY (session_id) REFERENCES study_sessions(id) ON DELETE CASCADE
  )`
];

async function setupDatabase() {
  let connection;
  try {
    console.log('Connecting to Cloud SQL...');
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected.');

    for (const query of schema) {
      await connection.execute(query);
      console.log('Executed table creation.');
    }

    console.log('Database setup complete. Tables created successfully.');
  } catch (err) {
    console.error('Database setup failed:', err);
  } finally {
    if (connection) await connection.end();
  }
}

setupDatabase();
