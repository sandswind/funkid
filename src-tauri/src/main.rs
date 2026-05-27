// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod commands;
mod db;
mod sidecar;

use std::sync::Mutex;
use tauri::Manager;

pub struct AppState {
    pub db: Mutex<rusqlite::Connection>,
    pub sidecar: Mutex<sidecar::SidecarProcess>,
}

fn main() {
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            // Open / create the SQLite database
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to resolve app data dir");
            std::fs::create_dir_all(&app_dir)?;
            let db_path = app_dir.join("funeng.db");

            let conn = db::open_and_migrate(db_path).expect("Failed to open database");

            // Launch Python sidecar
            let sidecar = sidecar::SidecarProcess::new();

            app.manage(AppState {
                db: Mutex::new(conn),
                sidecar: Mutex::new(sidecar),
            });

            // Spawn eye-care 30-minute timer
            let app_handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                audio::eye_care_loop(app_handle).await;
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::tts_speak,
            commands::asr_score,
            commands::dict_lookup,
            commands::vocab_add,
            commands::vocab_list,
            commands::progress_today,
            commands::progress_week,
            commands::settings_get,
            commands::settings_save,
            commands::import_text,
            commands::custom_texts_list,
            commands::wallet_get,
            commands::spend_coins,
            commands::verify_pin,
            commands::set_pin,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
