// -----------------------------
// CONSTANTS
// -----------------------------
const BASE_URL = 'https://api.nasa.gov/planetary/apod';
const API_KEY  = 'vy2tBtzcDvCJkmrJAE6Ij2YomqE74AkONxz6QAZz';
const MIN_DATE = "1996-06-16";
const TODAY    = formatDate(new Date());
const MAX_LOAD = 50;      // максимальное количество картинок
const PAGE_SIZE = 6;     // пачка для infinite scroll

// -----------------------------
const inputOneDate   = document.getElementById('oneDate');
const inputStartDate = document.getElementById('twoDate1');
const inputEndDate   = document.getElementById('twoDate2');
const inputCount     = document.getElementById('count');
const container      = document.getElementById('resultContainer');
const loader         = document.getElementById('loader');

let allData = [];
let currentIndex = 0;
let loading = false;

// -----------------------------
// INIT
// -----------------------------
[inputOneDate, inputStartDate, inputEndDate].forEach(el => {
    el.min = MIN_DATE;
    el.max = TODAY;
});

inputCount.min = 1;
inputCount.max = MAX_LOAD;
inputCount.addEventListener("input", () => {
    inputCount.value = clamp(+inputCount.value, 0, MAX_LOAD);
});

// -----------------------------
// HELPERS
// -----------------------------
function formatDate(date) {
    return date.toISOString().split("T")[0];
}

function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
}

function clearContainer() {
    allData = [];
    currentIndex = 0;
    container.innerHTML = "";
}

function showLoader(show) {
    loader.textContent = show ? "Loading..." : "";
}

function renderCard(data) {
    const wrap = document.createElement("div");
    wrap.className = "card";

    wrap.innerHTML = `
        <h3>${data.title || "Untitled"}</h3>
        ${data.media_type === "image"
        ? `<img src="${data.hdurl || data.url}">`
        : `<iframe src="${data.url}" height="400"></iframe>`}
        <p><strong>Date:</strong> ${data.date}</p>
        <p>${data.explanation}</p>
    `;

    container.appendChild(wrap);
}

// -----------------------------
// API
// -----------------------------
async function apiRequest(params) {
    const q = new URLSearchParams({ api_key: API_KEY, thumbs: true, ...params });

    try {
        const res = await fetch(`${BASE_URL}?${q}`);
        if (!res.ok) throw new Error(res.status);
        return res.json();
    } catch (err) {
        console.error("API error:", err);
        return null;
    }
}

// -----------------------------
// VALIDATION: end date >= start date and max 40 days
// -----------------------------
function validateDateRange() {
    if (!inputStartDate.value || !inputEndDate.value) return false;

    const start = new Date(inputStartDate.value);
    const end = new Date(inputEndDate.value);

    if (end < start) {
        inputEndDate.classList.add("error");
        alert("End date cannot be earlier than start date!");
        return false;
    }

    const diffDays = (end - start) / (1000*60*60*24) + 1;
    if (diffDays > MAX_LOAD) {
        inputEndDate.classList.add("error");
        alert("Date range cannot exceed 50 days!");
        return false;
    }

    inputEndDate.classList.remove("error");
    return true;
}

inputStartDate.addEventListener("change", validateDateRange);
inputEndDate.addEventListener("change", validateDateRange);

// -----------------------------
// LOAD FUNCTIONS
// -----------------------------
async function getOnePicture() {
    const date = inputOneDate.value || TODAY;
    const data = await apiRequest({ date });
    if (!data) return;

    clearContainer();
    renderCard(data);
}

async function getPicturesByDates() {
    if (!validateDateRange()) return;

    clearContainer();
    showLoader(true);

    const data = await apiRequest({
        start_date: inputStartDate.value,
        end_date: inputEndDate.value || inputStartDate.value
    });

    showLoader(false);
    if (!data) return;

    // API может вернуть больше 40 → обрезаем
    allData = data.slice(0, MAX_LOAD);
    loadNextBatch();
}

async function getRandomPictures() {
    let count = clamp(+inputCount.value, 0, MAX_LOAD);
    clearContainer();
    showLoader(true);

    try {
        const data = await apiRequest({ count });
        showLoader(false);
        if (!data) return;

        allData = Array.isArray(data) ? data.slice(0, MAX_LOAD) : [data];
        currentIndex = 0;
        loadNextBatch();
    } catch (err) {
        console.error(err);
        showLoader(false);
    }
}

// -----------------------------
// PAGINATION
// -----------------------------
function loadNextBatch() {
    if (loading) return;
    if (currentIndex >= allData.length) return;

    loading = true;
    showLoader(true);

    setTimeout(() => {
        const slice = allData.slice(currentIndex, currentIndex + PAGE_SIZE);
        slice.forEach(item => renderCard(item));
        currentIndex += PAGE_SIZE;
        showLoader(false);
        loading = false;
    }, 200);
}

// -----------------------------
// INFINITE SCROLL
// -----------------------------
window.addEventListener("scroll", () => {
    if (loading) return;
    if (currentIndex >= allData.length) return;

    const bottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 200;
    if (bottom) loadNextBatch();
});

// -----------------------------
// Load today's picture by default
// -----------------------------
getOnePicture();
