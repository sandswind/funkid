use std::time::Duration;
use tauri::{AppHandle, Emitter};
use tokio::time::sleep;

/// Emit tts_word_tick events according to word timestamps while audio plays.
/// Called from commands.rs after receiving word_timestamps from the sidecar.
pub async fn emit_word_ticks(
    app: AppHandle,
    word_timestamps: Vec<crate::sidecar::WordTimestamp>,
) {
    for (i, wt) in word_timestamps.iter().enumerate() {
        let delay = Duration::from_millis(wt.start_ms);
        sleep(delay).await;
        let _ = app.emit("tts_word_tick", serde_json::json!({ "word_index": i, "word": wt.word }));
    }
}

/// Background loop: emit eye_care_trigger every 30 minutes of active use.
pub async fn eye_care_loop(app: AppHandle) {
    loop {
        sleep(Duration::from_secs(30 * 60)).await;
        let _ = app.emit("eye_care_trigger", ());
        log::info!("Eye care reminder triggered");
    }
}
