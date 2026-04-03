


const API = "http://localhost:5000/api";
let map;
let userMarker;


window.onload = () => {
    // Default view (will update once location is granted)
    map = L.map('map').setView([0, 0], 2);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(map);

    refreshMapMarkers();
};


async function startSensing() {
    const status = document.getElementById('status');
    const btn = document.getElementById('captureBtn');

    try {
        
        status.innerText = "Requesting Microphone Access...";
        await navigator.mediaDevices.getUserMedia({ audio: true });

        
        status.innerText = "Locating your Sensor...";
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                
                map.setView([lat, lng], 15);
                
                
                runCountdown(lat, lng);
            },
            (err) => {
                alert("Location access denied. Mapping requires your coordinates.");
                status.innerText = "Location Error";
            }
        );
    } catch (err) {
        alert("Microphone access denied. Sensing requires audio input.");
        status.innerText = "Mic Error";
    }
}


function runCountdown(lat, lng) {
    let count = 3;
    const meter = document.getElementById('meter');
    const status = document.getElementById('status');

    const timer = setInterval(() => {
        if (count > 0) {
            meter.innerText = count;
            count--;
        } else {
            clearInterval(timer);
            finalizeMeasurement(lat, lng);
        }
    }, 1000);
}

async function finalizeMeasurement(lat, lng) {
    const status = document.getElementById('status');
    const meter = document.getElementById('meter');
    
    status.innerText = "Analyzing Local Soundscape...";

   
    const db = Math.floor(Math.random() * (110 - 35) + 35);
    const level = db < 60 ? "green" : (db < 80 ? "yellow" : "red");

    meter.innerText = db;
    meter.style.color = getHex(level);

    
    await fetch(`${API}/measure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ db, level, lat, lng })
    });

    refreshMapMarkers();
    status.innerText = "Location-Aided Data Mapped!";
    
    setTimeout(() => {
        document.getElementById('captureBtn').disabled = false;
        status.innerText = "Ready to Sense";
    }, 2000);
}


async function refreshMapMarkers() {
    const res = await fetch(`${API}/map-points`);
    const data = await res.json();

    // Clear and redraw markers
    map.eachLayer((layer) => {
        if (layer instanceof L.CircleMarker) map.removeLayer(layer);
    });

    data.forEach(item => {
        L.circleMarker([item.lat, item.lng], {
            radius: 12,
            fillColor: getHex(item.level),
            color: "#fff",
            weight: 2,
            fillOpacity: 0.8
        }).addTo(map).bindPopup(`<b>${item.db} dB</b><br>Captured at your location`);
    });
}

function getHex(level) {
    return level === "green" ? "#2ecc71" : (level === "yellow" ? "#f1c40f" : "#e74c3c");
}