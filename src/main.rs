use axum::{Json, Router, extract::State, routing::get};
use serde::Serialize;
use std::sync::Arc;
use std::time::Duration;
use sysinfo::{System, Components, Disks, Networks};
use tokio::sync::RwLock;
use tower_http::services::ServeDir;

/*
    let mut sys = System::new().expect("Failed to initialize sysinfo.");
    sys.refresh_memory();

    stats.uptime_s = System::uptime().expect("Unable to fetch uptime");
    stats.used_mem_mb = sys.used_memory() / 1_000_000;
    stats.total_mem_mb = sys.total_memory() / 1_000_000;
*/

#[derive(Serialize, Clone, Default)]
struct Stats {
    uptime_s: Option<u64>,
    sys_name: String,
    sys_kernel_ver: String,
    sys_os_ver: String,
    sys_host_name: String,

    total_mem_mb: u64,
    used_mem_mb: u64,

    total_swap_mb: u64,
    used_swap_mb: u64,

    cores: usize,

}

type Shared = Arc<RwLock<Stats>>;

async fn sample_loop(shared: Shared) {
    let mut ticker = tokio::time::interval(Duration::from_secs(1));

    let conversion_factor_mb: u64 = 1_000_000;

    loop {
        ticker.tick().await;
        let mut sys = System::new().expect("Failed to initialize sysinfo.");
        sys.refresh_all();
        let mut stats = shared.write().await;
        
        stats.uptime_s = System::uptime().ok();
        stats.sys_name = System::name().unwrap_or_default();
        stats.sys_kernel_ver = System::kernel_version().unwrap_or_default();
        stats.sys_os_ver = System::os_version().unwrap_or_default();
        stats.sys_host_name = System::host_name().unwrap_or_default();
        
        stats.used_mem_mb = sys.used_memory() / conversion_factor_mb;
        stats.total_mem_mb = sys.total_memory() / conversion_factor_mb;

        stats.total_swap_mb = sys.total_swap() / conversion_factor_mb;
        stats.used_swap_mb = sys.used_swap() / conversion_factor_mb;

        stats.cores = sys.cpus().len();
    }
}

async fn stats(State(stats): State<Shared>) -> Json<Stats> {
    Json(stats.read().await.clone())
}

#[tokio::main]
async fn main() {
    let shared: Shared = Arc::new(RwLock::new(Stats::default()));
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
