
const root = document.getElementById('root');
let pageNum = 0;
let elements = [];
let ramCells = [];

const renderSideBar = () => {

	const sidebar = document.createElement('div');
	sidebar.classList.add("sidebar")
	root.appendChild(sidebar);

	const logo = document.createElement('h1');
	logo.classList.add('logo')

	const ascii = String.raw`
    dMP dMP dMMMMb  dMP     .aMMMb  dMMMMb 
   dMP dMP dMP.dMP dMP     dMP"dMP dMP"dMP 
  dMMMMMP dMMMMP" dMP     dMMMMMP dMMMMK"  
 dMP dMP dMP     dMP     dMP dMP dMP.aMF   
dMP dMP dMP     dMMMMMP dMP dMP dMMMMP"    
	`;

	logo.textContent = ascii;
	logo.id = "logo";

	const overviewButton = document.createElement('button');
	overviewButton.textContent = "OVERVIEW";
	overviewButton.addEventListener('click', () => { renderOverview(); page=1; });

	const servicesButton = document.createElement('button');
	servicesButton.textContent = "SERVICES";
	servicesButton.addEventListener('click', () => { renderServices(); page=2; });

	const sideHeader = document.createElement('section');
	sideHeader.appendChild(logo);

	const tabsLabel = document.createElement('p');
	tabsLabel.textContent = "TABS";

	const sideBody = document.createElement('section');
	sideBody.style.justifyContent = "flex-start";
	sideBody.style.height = "100%"
	sideBody.append(tabsLabel, overviewButton, servicesButton);

	sidebar.append(sideHeader,sideBody);

	return sidebar;

}

const renderOverview = () => {

	if ( pageNum === 1 ) return;
	pageNum = 1

	const page = document.createElement('section');
	page.id = "page";
	page.classList.add('page');

	const primaryCard = document.createElement('div');
	primaryCard.classList.add("primaryCard")
	const host_info = document.createElement('div');
	host_info.innerHTML = "<span id='sys_host_name'></span> <span style='align-self: flex-end' id='uptime_s'></span>"
	elements.push("sys_host_name", "uptime_s");

	const sys_info = document.createElement('p');
	sys_info.innerHTML = "<span id='sys_name' ></span> <span id='sys_os_ver'></span> | KERNEL <span id='sys_kernel_ver'></span>";
	elements.push("sys_name", "sys_os_ver", "sys_kernel_ver");

	primaryCard.append(host_info, sys_info);
	page.append(primaryCard);

	const cardGallery = document.createElement('section');
	cardGallery.classList.add('cardGallery');

	const memoryCard = document.createElement('div');
	const memInfo = document.createElement('div');
	const memoryTitle = document.createElement('h1');
	memoryCard.classList.add('card');
	memoryCard.classList.add('memoryCard');
	memInfo.innerHTML = "<h2>MEMORY [RAM]</h2><h1><span id=memPct></span>% USED</h1><span id='used_mem_mb'></span>/<span id='total_mem_mb'></span> TOTAL [MB]";
	elements.push("used_mem_mb", "total_mem_mb");

	const memVis = document.createElement('div');
	memVis.id = "memVis";
	for ( let i = 0; i < 8; ++i ) {
		const quad = document.createElement("div");
		for ( let j = 0; j < 4; ++j ) {
			const cell = document.createElement("div");
			cell.id = `${i}_${j}`;
			ramCells.push(cell.id);
			quad.appendChild(cell);
		}
		memVis.appendChild(quad);
	}
	memoryCard.append(memInfo,memVis);

	cardGallery.append(memoryCard);
	page.appendChild(cardGallery);
	root.appendChild(page);

	return;

}

const INTERVAL_MS = 5000;
const FADE_OUT_MS = 200;

const setText = (id, stats) => {
	const el = document.getElementById(id);
	if ( el && id === "used_mem_mb" ) {
		const pct = (stats[id] / stats.total_mem_mb * 100).toFixed(2);
		document.getElementById("memPct").innerText = pct;
		const usage = Math.ceil((stats[id] / stats.total_mem_mb) * ramCells.length);
		ramCells.forEach((cellId, i) => {
		  document.getElementById(cellId).classList.toggle("active", i < usage);
		});
		el.textContent = stats[id];
	} else if ( el && id === "uptime_s" ) {
		const total = stats[id];
		const days = Math.floor(total / 86400);
		const hours   = Math.floor((total % 86400) / 3600);
		const minutes = Math.floor((total % 3600) / 60);
		const seconds = total % 60;
		el.textContent = `${days}d:${hours}h:${minutes}m:${seconds}s`;
	} else {
		if ( el ) el.textContent = stats[id];
	}
};

const update = async () => {
	const logo = document.getElementById("logo");
	try {
		const res = await fetch("/api/stats");
		if (!res.ok) return;
		const stats = await res.json();

		console.log(stats);

		for ( let id of elements ) { setText(id, stats) };

		logo.classList.remove("charging");
		setTimeout(() => logo.classList.add("charging"), FADE_OUT_MS);
	} finally {
		setTimeout(update, INTERVAL_MS);
	}
};

const sidebar = renderSideBar();
root.append(sidebar);

renderOverview();

update();
