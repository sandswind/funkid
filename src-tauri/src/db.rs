use anyhow::Result;
use rusqlite::{Connection, params};
use std::path::PathBuf;

/// Open the SQLite DB and run migrations.
pub fn open_and_migrate(path: PathBuf) -> Result<Connection> {
    let conn = Connection::open(&path)?;
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;

    // Integrity check
    let result: String = conn.query_row("PRAGMA integrity_check", [], |r| r.get(0))?;
    if result != "ok" {
        log::error!("Database integrity check failed: {result}");
        // TODO: restore from backup
    }

    conn.execute_batch(SCHEMA_SQL)?;
    Ok(conn)
}

const SCHEMA_SQL: &str = r#"
CREATE TABLE IF NOT EXISTS settings (
    rowid           INTEGER PRIMARY KEY,
    child_name      TEXT    DEFAULT '',
    pin_hash        TEXT    DEFAULT '',
    tts_voice       TEXT    DEFAULT 'owl',
    tts_speed       REAL    DEFAULT 1.0,
    game_limit_min  INT     DEFAULT 30,
    stars_to_unlock INT     DEFAULT 10,
    eye_care_on     INT     DEFAULT 1,
    schema_version  INT     DEFAULT 1
);
INSERT OR IGNORE INTO settings (rowid) VALUES (1);

CREATE TABLE IF NOT EXISTS wallet (
    rowid            INTEGER PRIMARY KEY,
    coins_balance    INT     DEFAULT 0,
    total_stars_ever INT     DEFAULT 0,
    streak_days      INT     DEFAULT 0,
    last_active_date TEXT    DEFAULT ''
);
INSERT OR IGNORE INTO wallet (rowid) VALUES (1);

CREATE TABLE IF NOT EXISTS progress (
    date            TEXT PRIMARY KEY,
    stars_earned    INT DEFAULT 0,
    coins_earned    INT DEFAULT 0,
    coins_spent     INT DEFAULT 0,
    read_minutes    INT DEFAULT 0,
    game_minutes    INT DEFAULT 0,
    words_looked_up INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS coin_log (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    ts     TEXT,
    delta  INT,
    reason TEXT
);

CREATE TABLE IF NOT EXISTS dict_counter (
    date     TEXT PRIMARY KEY,
    count    INT DEFAULT 0,
    rewarded INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dict_log (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    word      TEXT NOT NULL,
    looked_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vocab_book (
    word          TEXT PRIMARY KEY,
    added_at      TEXT,
    mastered      INT  DEFAULT 0,
    review_count  INT  DEFAULT 0,
    last_reviewed TEXT
);

CREATE TABLE IF NOT EXISTS custom_texts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    content     TEXT NOT NULL,
    grade       INT  DEFAULT 0,
    imported_at TEXT
);
"#;

// ── Coin helpers ─────────────────────────────────────────────────────────────

pub fn add_coins(conn: &Connection, delta: i32, reason: &str) -> Result<i32> {
    conn.execute(
        "UPDATE wallet SET coins_balance = coins_balance + ?1 WHERE rowid = 1",
        params![delta],
    )?;
    let ts = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO coin_log (ts, delta, reason) VALUES (?1, ?2, ?3)",
        params![ts, delta, reason],
    )?;
    let bal: i32 =
        conn.query_row("SELECT coins_balance FROM wallet WHERE rowid=1", [], |r| r.get(0))?;
    Ok(bal)
}

pub fn spend_coins(conn: &Connection, amount: i32, reason: &str) -> Result<i32> {
    let bal: i32 =
        conn.query_row("SELECT coins_balance FROM wallet WHERE rowid=1", [], |r| r.get(0))?;
    if bal < amount {
        anyhow::bail!("Insufficient coins");
    }
    add_coins(conn, -amount, reason)
}

/// Record a dict lookup; award coins every 5 lookups.
pub fn record_dict_lookup(conn: &Connection, word: &str) -> Result<Option<i32>> {
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();
    let ts = chrono::Utc::now().to_rfc3339();

    conn.execute(
        "INSERT OR IGNORE INTO dict_counter (date) VALUES (?1)",
        params![today],
    )?;
    conn.execute(
        "UPDATE dict_counter SET count = count + 1 WHERE date = ?1",
        params![today],
    )?;
    conn.execute(
        "INSERT INTO dict_log (word, looked_at) VALUES (?1, ?2)",
        params![word, ts],
    )?;
    conn.execute(
        "UPDATE progress SET words_looked_up = words_looked_up + 1 WHERE date = ?1",
        params![today],
    )?;
    conn.execute(
        "INSERT OR IGNORE INTO progress (date) VALUES (?1)",
        params![today],
    )?;

    // Award coins every 5 lookups
    let (count, rewarded): (i32, i32) = conn.query_row(
        "SELECT count, rewarded FROM dict_counter WHERE date = ?1",
        params![today],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;
    let due = count / 5 - rewarded;
    if due > 0 {
        conn.execute(
            "UPDATE dict_counter SET rewarded = rewarded + ?1 WHERE date = ?2",
            params![due, today],
        )?;
        let new_bal = add_coins(conn, due * 5, "dict_5words")?;
        return Ok(Some(new_bal));
    }
    Ok(None)
}

/// Update streak and check 7-day bonus.
pub fn touch_streak(conn: &Connection) -> Result<()> {
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();
    let (streak, last): (i32, String) = conn.query_row(
        "SELECT streak_days, last_active_date FROM wallet WHERE rowid=1",
        [],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;

    if last == today {
        return Ok(());
    }

    // Check if yesterday
    let yesterday = (chrono::Local::now() - chrono::Duration::days(1))
        .format("%Y-%m-%d")
        .to_string();
    let new_streak = if last == yesterday { streak + 1 } else { 1 };

    conn.execute(
        "UPDATE wallet SET streak_days = ?1, last_active_date = ?2 WHERE rowid=1",
        params![new_streak, today],
    )?;

    // 7-day milestone bonus
    if new_streak % 7 == 0 {
        add_coins(conn, 50, "streak_7days")?;
    }
    Ok(())
}

/// Record stars earned from a reading session.
pub fn record_stars(conn: &Connection, stars: i32) -> Result<()> {
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();
    conn.execute(
        "INSERT OR IGNORE INTO progress (date) VALUES (?1)",
        params![today],
    )?;
    conn.execute(
        "UPDATE progress SET stars_earned = stars_earned + ?1 WHERE date = ?2",
        params![stars, today],
    )?;
    conn.execute(
        "UPDATE wallet SET total_stars_ever = total_stars_ever + ?1 WHERE rowid=1",
        params![stars],
    )?;
    let coins = match stars {
        3 => 15,
        2 => 8,
        _ => 3,
    };
    let reason = format!("read_star{stars}");
    add_coins(conn, coins, &reason)?;
    Ok(())
}
