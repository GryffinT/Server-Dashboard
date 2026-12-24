
update = async () => {
  const res = await fetch("/api/stats");
  if (!res.ok) return;
  const stats = await res.json();
  document.getElementById("uptime").textContent = stats.uptime_s;
}

update(); // initial call
setInterval(update, 1000);
