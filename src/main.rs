use axum::{Json, Router, extract::State, routing::get};
use serde::Serialize;
use std::sync::Arc;
use std::time::Duration;
use sysinfo::System;
use tokio::sync::RwLock;
use tower_http::services::ServeDir;

/*
    let mut sys = System::new().expect("Failed to initialize sysinfo.");
    sys.refresh_memory();

    stats.uptime_s = System::uptime().expect("Unable to fetch uptime");
    stats.used_mem_mb = sys.used_memory() / 1_000_000;
    stats.total_mem_mb = sys.total_memory() / 1_000_000;
*/

#[derive(Serialize, Clone)]
struct Stats {
    uptime_s: u64,
    used_mem_mb: u64,
    total_mem_mb: u64,
}

type Shared = Arc<RwLock<Stats>>;

async fn sample_loop(shared: Shared) {
    let mut ticker = tokio::time::interval(Duration::from_secs(1));
    loop {
        ticker.tick().await;
        let mut sys = System::new().expect("Failed to initialize sysinfo.");
        sys.refresh_memory();

        let mut stats = shared.write().await;
        stats.uptime_s = System::uptime().expect("Unable to fetch uptime");
        stats.used_mem_mb = sys.used_memory() / 1_000_000;
        stats.total_mem_mb = sys.total_memory() / 1_000_000;
    }
}

async fn stats(State(stats): State<Shared>) -> Json<Stats> {
    Json(stats.read().await.clone())
}

#[tokio::main]
async fn main() {
    let shared: Shared = Arc::new(RwLock::new(Stats {
        uptime_s: 0,
        used_mem_mb: 0,
        total_mem_mb: 0,
    }));
    tokio::spawn(sample_loop(shared.clone()));

    let app = Router::new()
        .route("/api/stats", get(stats))
        .fallback_service(ServeDir::new("static"))
        .with_state(shared);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:8000")
        .await
        .unwrap();

    axum::serve(listener, app).await.unwrap();
}
