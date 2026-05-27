use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::io::{BufRead, BufReader, Write};
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};
use std::sync::atomic::{AtomicU8, Ordering};

static RESTART_COUNT: AtomicU8 = AtomicU8::new(0);
const MAX_RESTARTS: u8 = 3;

/// Manages the Python ML sidecar process.
pub struct SidecarProcess {
    child: Option<Child>,
    stdin: Option<ChildStdin>,
    stdout: Option<BufReader<ChildStdout>>,
}

impl SidecarProcess {
    pub fn new() -> Self {
        let mut s = SidecarProcess {
            child: None,
            stdin: None,
            stdout: None,
        };
        let _ = s.start();
        s
    }

    fn start(&mut self) -> Result<()> {
        // In production the sidecar binary is bundled; in dev run python directly
        let sidecar_path = if cfg!(debug_assertions) {
            "python".to_string()
        } else {
            // Tauri bundles the sidecar binary; resolve via env or known path
            std::env::var("FUNENG_SIDECAR").unwrap_or_else(|_| "./sidecar/funeng_sidecar".into())
        };

        let mut cmd = if cfg!(debug_assertions) {
            let mut c = Command::new("python");
            c.arg("sidecar/main.py");
            c
        } else {
            Command::new(&sidecar_path)
        };

        let mut child = cmd
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::inherit())
            .spawn()
            .context("Failed to spawn Python sidecar")?;

        let stdin = child.stdin.take().unwrap();
        let stdout = BufReader::new(child.stdout.take().unwrap());

        self.stdin = Some(stdin);
        self.stdout = Some(stdout);
        self.child = Some(child);

        log::info!("Python sidecar started");
        Ok(())
    }

    fn restart(&mut self) -> Result<()> {
        let count = RESTART_COUNT.fetch_add(1, Ordering::SeqCst);
        if count >= MAX_RESTARTS {
            anyhow::bail!("Sidecar exceeded max restart attempts");
        }
        log::warn!("Restarting Python sidecar (attempt {})", count + 1);
        if let Some(mut child) = self.child.take() {
            let _ = child.kill();
        }
        self.stdin = None;
        self.stdout = None;
        self.start()
    }

    /// Send a JSON request and receive a JSON response.
    pub fn request(&mut self, req: &Value) -> Result<Value> {
        self.try_request(req, 0)
    }

    fn try_request(&mut self, req: &Value, depth: u8) -> Result<Value> {
        if depth > 1 {
            anyhow::bail!("Sidecar request failed after restart");
        }
        let result = self.do_request(req);
        match result {
            Ok(v) => Ok(v),
            Err(e) => {
                log::error!("Sidecar request error: {e}");
                self.restart()?;
                self.try_request(req, depth + 1)
            }
        }
    }

    fn do_request(&mut self, req: &Value) -> Result<Value> {
        let stdin = self.stdin.as_mut().context("Sidecar stdin not available")?;
        let stdout = self.stdout.as_mut().context("Sidecar stdout not available")?;

        let mut line = serde_json::to_string(req)?;
        line.push('\n');
        stdin.write_all(line.as_bytes())?;
        stdin.flush()?;

        let mut resp_line = String::new();
        stdout.read_line(&mut resp_line)?;
        let resp: Value = serde_json::from_str(resp_line.trim())?;
        Ok(resp)
    }
}

// ── Request / Response DTOs ───────────────────────────────────────────────────

#[derive(Serialize)]
pub struct TtsRequest<'a> {
    pub cmd: &'static str,
    pub text: &'a str,
    pub voice: &'a str,
    pub speed: f32,
}

#[derive(Deserialize, Debug)]
pub struct WordTimestamp {
    pub word: String,
    pub start_ms: u64,
    pub end_ms: u64,
}

#[derive(Deserialize, Debug)]
pub struct TtsResponse {
    pub status: String,
    pub audio_path: Option<String>,
    pub word_timestamps: Option<Vec<WordTimestamp>>,
    pub error: Option<String>,
}

#[derive(Serialize)]
pub struct AsrRequest<'a> {
    pub cmd: &'static str,
    pub audio_path: &'a str,
}

#[derive(Deserialize, Debug, Clone)]
pub struct AsrWord {
    pub word: String,
    pub score: f32,
    pub start_ms: u64,
    pub end_ms: u64,
}

#[derive(Deserialize, Debug)]
pub struct AsrResponse {
    pub status: String,
    pub words: Option<Vec<AsrWord>>,
    pub error: Option<String>,
}
