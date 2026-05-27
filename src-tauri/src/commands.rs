use crate::db;
use crate::sidecar::{AsrRequest, AsrResponse, TtsRequest, TtsResponse};
use crate::AppState;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::{command, AppHandle, State};

// ── Types returned to the frontend ───────────────────────────────────────────

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct WordTimestampDto {
    pub word: String,
    pub start_ms: u64,
    pub end_ms: u64,
}

#[derive(Serialize, Debug)]
pub struct TtsSpeakResult {
    pub audio_path: String,
    pub word_timestamps: Vec<WordTimestampDto>,
}

#[derive(Serialize, Debug)]
pub struct AsrWordDto {
    pub word: String,
    pub score: f32,
    pub start_ms: u64,
    pub end_ms: u64,
}

#[derive(Serialize, Debug)]
pub struct AsrScoreResult {
    pub words: Vec<AsrWordDto>,
    pub stars: i32,
    pub avg_score: f32,
}

#[derive(Serialize, Debug)]
pub struct DictEntry {
    pub word: String,
    pub phonetic: String,
    pub phonics: Vec<String>,
    pub zh: String,
    pub example: String,
    pub image_path: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct VocabWord {
    pub word: String,
    pub added_at: String,
    pub mastered: bool,
    pub review_count: i32,
}

#[derive(Serialize, Debug)]
pub struct TodayProgress {
    pub stars: i32,
    pub coins_balance: i32,
    pub game_minutes: i32,
    pub read_minutes: i32,
    pub words_looked_up: i32,
    pub streak_days: i32,
    pub game_unlocked: bool,
    pub stars_to_unlock: i32,
}

#[derive(Serialize, Debug)]
pub struct DayProgress {
    pub date: String,
    pub stars_earned: i32,
    pub coins_earned: i32,
    pub read_minutes: i32,
    pub game_minutes: i32,
    pub words_looked_up: i32,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Settings {
    pub child_name: String,
    pub tts_voice: String,
    pub tts_speed: f32,
    pub game_limit_min: i32,
    pub stars_to_unlock: i32,
    pub eye_care_on: bool,
}

#[derive(Serialize, Debug)]
pub struct WalletInfo {
    pub coins_balance: i32,
    pub total_stars_ever: i32,
    pub streak_days: i32,
}

// ── TTS ───────────────────────────────────────────────────────────────────────

#[command]
pub async fn tts_speak(
    app: AppHandle,
    state: State<'_, AppState>,
    text: String,
    voice: String,
    speed: f32,
) -> Result<TtsSpeakResult, String> {
    let req = serde_json::to_value(TtsRequest {
        cmd: "tts",
        text: &text,
        voice: &voice,
        speed,
    })
    .map_err(|e| e.to_string())?;

    let resp_val = {
        let mut sc = state.sidecar.lock().map_err(|e| e.to_string())?;
        sc.request(&req).map_err(|e| e.to_string())?
    };

    let resp: TtsResponse =
        serde_json::from_value(resp_val).map_err(|e| e.to_string())?;

    if resp.status != "ok" {
        return Err(resp.error.unwrap_or_else(|| "TTS error".into()));
    }

    let audio_path = resp.audio_path.unwrap_or_default();
    let timestamps: Vec<WordTimestampDto> = resp
        .word_timestamps
        .unwrap_or_default()
        .into_iter()
        .map(|wt| WordTimestampDto {
            word: wt.word,
            start_ms: wt.start_ms,
            end_ms: wt.end_ms,
        })
        .collect();

    // Spawn word-tick emitter
    let app2 = app.clone();
    let ticks: Vec<crate::sidecar::WordTimestamp> = timestamps
        .iter()
        .map(|t| crate::sidecar::WordTimestamp {
            word: t.word.clone(),
            start_ms: t.start_ms,
            end_ms: t.end_ms,
        })
        .collect();
    tauri::async_runtime::spawn(async move {
        crate::audio::emit_word_ticks(app2, ticks).await;
    });

    Ok(TtsSpeakResult {
        audio_path,
        word_timestamps: timestamps,
    })
}

// ── ASR ───────────────────────────────────────────────────────────────────────

#[command]
pub async fn asr_score(
    state: State<'_, AppState>,
    audio_path: String,
) -> Result<AsrScoreResult, String> {
    let req = serde_json::to_value(AsrRequest {
        cmd: "asr",
        audio_path: &audio_path,
    })
    .map_err(|e| e.to_string())?;

    let resp_val = {
        let mut sc = state.sidecar.lock().map_err(|e| e.to_string())?;
        sc.request(&req).map_err(|e| e.to_string())?
    };

    let resp: AsrResponse =
        serde_json::from_value(resp_val).map_err(|e| e.to_string())?;

    if resp.status != "ok" {
        return Err(resp.error.unwrap_or_else(|| "ASR error".into()));
    }

    let words: Vec<AsrWordDto> = resp
        .words
        .unwrap_or_default()
        .into_iter()
        .map(|w| AsrWordDto {
            word: w.word,
            score: w.score,
            start_ms: w.start_ms,
            end_ms: w.end_ms,
        })
        .collect();

    let avg_score = if words.is_empty() {
        0.0
    } else {
        words.iter().map(|w| w.score).sum::<f32>() / words.len() as f32
    };

    let stars = if avg_score >= 0.85 {
        3
    } else if avg_score >= 0.70 {
        2
    } else {
        1
    };

    // Persist stars + coins
    {
        let db = state.db.lock().map_err(|e| e.to_string())?;
        db::record_stars(&db, stars).map_err(|e| e.to_string())?;
        db::touch_streak(&db).map_err(|e| e.to_string())?;
    }

    Ok(AsrScoreResult {
        words,
        stars,
        avg_score,
    })
}

// ── Dictionary ────────────────────────────────────────────────────────────────

#[command]
pub fn dict_lookup(
    state: State<'_, AppState>,
    word: String,
) -> Result<DictEntry, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db::record_dict_lookup(&db, &word).map_err(|e| e.to_string())?;
    db::touch_streak(&db).map_err(|e| e.to_string())?;

    // Load from bundled vocab JSON (simplified: return stub; real impl searches grade JSONs)
    // In production, this searches the assets/vocab/grade*.json files
    Ok(DictEntry {
        word: word.clone(),
        phonetic: format!("/{}/", word),
        phonics: word.chars().map(|c| c.to_string()).collect(),
        zh: "(查词中...)".into(),
        example: format!("I see a {}.", word),
        image_path: Some(format!("assets/images/{}.svg", word.to_lowercase())),
    })
}

// ── Vocab Book ────────────────────────────────────────────────────────────────

#[command]
pub fn vocab_add(state: State<'_, AppState>, word: String) -> Result<String, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let now = chrono::Utc::now().to_rfc3339();
    db.execute(
        "INSERT OR IGNORE INTO vocab_book (word, added_at) VALUES (?1, ?2)",
        rusqlite::params![word, now],
    )
    .map_err(|e| e.to_string())?;
    Ok("ok".into())
}

#[command]
pub fn vocab_list(state: State<'_, AppState>) -> Result<Vec<VocabWord>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare("SELECT word, added_at, mastered, review_count FROM vocab_book ORDER BY added_at DESC")
        .map_err(|e| e.to_string())?;
    let words = stmt
        .query_map([], |r| {
            Ok(VocabWord {
                word: r.get(0)?,
                added_at: r.get(1)?,
                mastered: r.get::<_, i32>(2)? != 0,
                review_count: r.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    Ok(words)
}

// ── Progress ──────────────────────────────────────────────────────────────────

#[command]
pub fn progress_today(state: State<'_, AppState>) -> Result<TodayProgress, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();

    let (stars, game_minutes, read_minutes, words_looked_up): (i32, i32, i32, i32) = db
        .query_row(
            "SELECT COALESCE(stars_earned,0), COALESCE(game_minutes,0), COALESCE(read_minutes,0), COALESCE(words_looked_up,0) FROM progress WHERE date=?1",
            rusqlite::params![today],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .unwrap_or((0, 0, 0, 0));

    let (coins_balance, streak_days): (i32, i32) = db
        .query_row(
            "SELECT coins_balance, streak_days FROM wallet WHERE rowid=1",
            [],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .map_err(|e| e.to_string())?;

    let stars_to_unlock: i32 = db
        .query_row("SELECT stars_to_unlock FROM settings WHERE rowid=1", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;

    Ok(TodayProgress {
        stars,
        coins_balance,
        game_minutes,
        read_minutes,
        words_looked_up,
        streak_days,
        game_unlocked: stars >= stars_to_unlock,
        stars_to_unlock,
    })
}

#[command]
pub fn progress_week(state: State<'_, AppState>) -> Result<Vec<DayProgress>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare(
            "SELECT date, stars_earned, coins_earned, read_minutes, game_minutes, words_looked_up
             FROM progress
             WHERE date >= date('now','-6 days')
             ORDER BY date ASC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok(DayProgress {
                date: r.get(0)?,
                stars_earned: r.get(1)?,
                coins_earned: r.get(2)?,
                read_minutes: r.get(3)?,
                game_minutes: r.get(4)?,
                words_looked_up: r.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    Ok(rows)
}

// ── Settings ──────────────────────────────────────────────────────────────────

#[command]
pub fn settings_get(state: State<'_, AppState>) -> Result<Settings, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.query_row(
        "SELECT child_name, tts_voice, tts_speed, game_limit_min, stars_to_unlock, eye_care_on FROM settings WHERE rowid=1",
        [],
        |r| {
            Ok(Settings {
                child_name: r.get(0)?,
                tts_voice: r.get(1)?,
                tts_speed: r.get(2)?,
                game_limit_min: r.get(3)?,
                stars_to_unlock: r.get(4)?,
                eye_care_on: r.get::<_, i32>(5)? != 0,
            })
        },
    )
    .map_err(|e| e.to_string())
}

#[command]
pub fn settings_save(state: State<'_, AppState>, settings: Settings) -> Result<String, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.execute(
        "UPDATE settings SET child_name=?1, tts_voice=?2, tts_speed=?3, game_limit_min=?4, stars_to_unlock=?5, eye_care_on=?6 WHERE rowid=1",
        rusqlite::params![
            settings.child_name,
            settings.tts_voice,
            settings.tts_speed,
            settings.game_limit_min,
            settings.stars_to_unlock,
            settings.eye_care_on as i32,
        ],
    )
    .map_err(|e| e.to_string())?;
    Ok("ok".into())
}

// ── Custom Texts ──────────────────────────────────────────────────────────────

#[command]
pub fn import_text(
    state: State<'_, AppState>,
    title: String,
    content: String,
    grade: i32,
) -> Result<String, String> {
    if content.len() > 50_000 {
        return Err("Content exceeds 50 000 characters".into());
    }
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let now = chrono::Utc::now().to_rfc3339();
    db.execute(
        "INSERT INTO custom_texts (title, content, grade, imported_at) VALUES (?1, ?2, ?3, ?4)",
        rusqlite::params![title, content, grade, now],
    )
    .map_err(|e| e.to_string())?;
    Ok("ok".into())
}

#[derive(Serialize)]
pub struct CustomTextMeta {
    pub id: i64,
    pub title: String,
    pub grade: i32,
    pub imported_at: String,
}

#[command]
pub fn custom_texts_list(state: State<'_, AppState>) -> Result<Vec<CustomTextMeta>, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare("SELECT id, title, grade, imported_at FROM custom_texts ORDER BY imported_at DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok(CustomTextMeta {
                id: r.get(0)?,
                title: r.get(1)?,
                grade: r.get(2)?,
                imported_at: r.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    Ok(rows)
}

// ── Wallet ────────────────────────────────────────────────────────────────────

#[command]
pub fn wallet_get(state: State<'_, AppState>) -> Result<WalletInfo, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.query_row(
        "SELECT coins_balance, total_stars_ever, streak_days FROM wallet WHERE rowid=1",
        [],
        |r| {
            Ok(WalletInfo {
                coins_balance: r.get(0)?,
                total_stars_ever: r.get(1)?,
                streak_days: r.get(2)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

#[command]
pub fn spend_coins(
    state: State<'_, AppState>,
    amount: i32,
    reason: String,
) -> Result<i32, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db::spend_coins(&db, amount, &reason).map_err(|e| e.to_string())
}

// ── PIN ───────────────────────────────────────────────────────────────────────

fn hash_pin(pin: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(pin.as_bytes());
    format!("{:x}", hasher.finalize())
}

#[command]
pub fn verify_pin(state: State<'_, AppState>, pin: String) -> Result<bool, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    let stored: String = db
        .query_row("SELECT pin_hash FROM settings WHERE rowid=1", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    Ok(stored == hash_pin(&pin))
}

#[command]
pub fn set_pin(state: State<'_, AppState>, pin: String) -> Result<String, String> {
    if pin.len() != 4 || !pin.chars().all(|c| c.is_ascii_digit()) {
        return Err("PIN must be exactly 4 digits".into());
    }
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.execute(
        "UPDATE settings SET pin_hash = ?1 WHERE rowid=1",
        rusqlite::params![hash_pin(&pin)],
    )
    .map_err(|e| e.to_string())?;
    Ok("ok".into())
}
