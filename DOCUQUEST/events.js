import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCcDEXiSGn3xIw2lyfm6_KPFCesrzUiqq8",
  authDomain: "docuest2.firebaseapp.com",
  databaseURL: "https://docuest2-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "docuest2",
  storageBucket: "docuest2.firebasestorage.app",
  messagingSenderId: "390956783195",
  appId: "1:390956783195:web:3d2a3f2d10c85e311c117e",
  measurementId: "G-Z3SQC0NKVD"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM references for calendar UI
const calendarGrid = document.getElementById("calendarGrid");
const calendarMonth = document.getElementById("calendarMonth");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const dayEventsList = document.getElementById("dayEventsList");

// Modal refs
const eventModal = document.getElementById("eventModal");
const eventModalBody = document.getElementById("eventModalBody");
const closeEventModal = document.getElementById("closeEventModal");

const eventsCollectionRef = collection(db, "eventsPosts");
const eventsQuery = query(eventsCollectionRef, orderBy("timestamp", "desc"));

let currentMonth = new Date();
let selectedDateKey = null;
let eventsCache = [];

const getDateKey = (date) => {
  if (!(date instanceof Date) || isNaN(date)) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const normalizeDateKey = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return null;
  const [y, m, d] = parts;
  return `${y.padStart(4, "0")}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
};

const parseDate = (dateStr) => {
  const key = normalizeDateKey(dateStr);
  if (!key) return null;
  const date = new Date(`${key}T00:00:00`);
  return isNaN(date) ? null : date;
};

const buildEventsByDate = () => {
  const map = {};
  eventsCache.forEach((ev) => {
    const key = normalizeDateKey(ev.date);
    if (!key) return;
    if (!map[key]) map[key] = [];
    map[key].push(ev);
  });
  return map;
};

const renderCalendar = () => {
  if (!calendarGrid || !calendarMonth) return;

  const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
  const startDay = start.getDay(); // 0 = Sunday
  const daysInMonth = end.getDate();

  const eventsByDate = buildEventsByDate();
  calendarGrid.innerHTML = "";
  calendarMonth.textContent = start.toLocaleString("default", { month: "long", year: "numeric" });

  // Weekday headers
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  weekdays.forEach((day) => {
    const w = document.createElement("div");
    w.className = "calendar-weekday";
    w.textContent = day;
    calendarGrid.appendChild(w);
  });

  // Empty cells before first day
  for (let i = 0; i < startDay; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-cell empty";
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const cellKey = getDateKey(cellDate);
    const cell = document.createElement("div");
    cell.className = "calendar-cell";
    const hasEvents = !!eventsByDate[cellKey];
    const dayEvents = eventsByDate[cellKey] || [];
    const isToday = cellKey === getDateKey(new Date());
    if (hasEvents) cell.classList.add("has-event");
    if (isToday) cell.classList.add("today");
    if (cellKey === selectedDateKey) cell.classList.add("selected");

    cell.innerHTML = `
      <div class="calendar-cell__date">${day}</div>
      ${hasEvents ? '<span class="calendar-cell__dot"></span>' : ""}
      ${dayEvents.slice(0, 2).map(ev => `<div class="calendar-chip" title="${ev.title || "Event"}">${ev.title || "Event"}</div>`).join("")}
      ${dayEvents.length > 2 ? `<div class="calendar-chip more">+${dayEvents.length - 2} more</div>` : ""}
    `;

    cell.addEventListener("click", () => {
      selectedDateKey = cellKey;
      renderCalendar();
      renderDayEvents();
      openDayModal(cellKey);
    });

    calendarGrid.appendChild(cell);
  }
};

const renderDayEvents = () => {
  if (!dayEventsList || !selectedDateLabel) return;
  dayEventsList.innerHTML = "";

  const eventsForDay = eventsCache.filter(
    (ev) => normalizeDateKey(ev.date) === selectedDateKey
  );

  const readableDate = selectedDateKey
    ? new Date(`${selectedDateKey}T00:00:00`).toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    })
    : "Select a day to view events";

  selectedDateLabel.textContent = readableDate;

  if (eventsForDay.length === 0) {
    dayEventsList.innerHTML = `<p class="muted">No events for this day.</p>`;
    return;
  }

  eventsForDay.forEach((ev) => {
    const card = document.createElement("div");
    card.className = "day-event-card";
    const timeDisplay = ev.time ? formatTime(ev.time) : "N/A";
    card.innerHTML = `
      <h4>${ev.title || "Untitled Event"}</h4>
      <p class="meta"><strong>Time:</strong> ${timeDisplay}</p>
      <p class="meta">${ev.location ? `<strong>Location:</strong> ${ev.location}` : ""}</p>
      <p>${ev.description || ""}</p>
      <button type="button">View details</button>
    `;
    card.querySelector("button").addEventListener("click", () => openEventModal(ev));
    dayEventsList.appendChild(card);
  });
};

// Helper function to format time (HH:MM to 12-hour format)
const formatTime = (timeStr) => {
  if (!timeStr) return "N/A";
  const [hours, minutes] = timeStr.split(":");
  const h = parseInt(hours, 10);
  const m = minutes || "00";
  const period = h >= 12 ? "PM" : "AM";
  const displayHour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${displayHour}:${m} ${period}`;
};

const openEventModal = (event) => {
  if (!eventModal || !eventModalBody) return;
  const timeDisplay = event.time ? formatTime(event.time) : "N/A";
  eventModalBody.innerHTML = `
    <h3>${event.title || "Event"}</h3>
    <p><strong>Date:</strong> ${event.date || "N/A"}</p>
    <p><strong>Time:</strong> ${timeDisplay}</p>
    <p><strong>Location:</strong> ${event.location || "N/A"}</p>
    <p>${event.description || ""}</p>
    ${event.imageBase64 ? `<img src="${event.imageBase64}" alt="${event.title || "Event image"}">` : ""}
  `;
  eventModal.classList.remove("hidden");
};

const openDayModal = (dateKey) => {
  if (!eventModal || !eventModalBody) return;
  const eventsForDay = eventsCache.filter((ev) => normalizeDateKey(ev.date) === dateKey);
  if (!eventsForDay.length) return;

  const readableDate = new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  eventModalBody.innerHTML = `
    <h3>Events on ${readableDate}</h3>
    ${eventsForDay.map(ev => {
    const timeDisplay = ev.time ? formatTime(ev.time) : "N/A";
    return `
      <div style="margin:10px 0; padding:10px; border:1px solid #e5e7f3; border-radius:10px;">
        <h4 style="margin:0 0 6px;">${ev.title || "Event"}</h4>
        <p style="margin:0 0 4px;"><strong>Time:</strong> ${timeDisplay}</p>
        <p style="margin:0 0 4px;"><strong>Location:</strong> ${ev.location || "N/A"}</p>
        <p style="margin:0 0 6px;">${ev.description || ""}</p>
        ${ev.imageBase64 ? `<img src="${ev.imageBase64}" alt="${ev.title || "Event image"}" style="width:100%;border-radius:8px;">` : ""}
      </div>
    `;
  }).join("")}
  `;
  eventModal.classList.remove("hidden");
};

const closeModal = () => {
  if (eventModal) eventModal.classList.add("hidden");
};

// Listen for real-time updates
onSnapshot(eventsQuery, (snapshot) => {
  eventsCache = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));

  if (!selectedDateKey) {
    const todayKey = getDateKey(new Date());
    const hasTodayEvents = eventsCache.some((ev) => normalizeDateKey(ev.date) === todayKey);
    const firstEventKey = normalizeDateKey(eventsCache[0]?.date);
    selectedDateKey = hasTodayEvents ? todayKey : firstEventKey || todayKey;
  }

  renderCalendar();
  renderDayEvents();
});

document.addEventListener("DOMContentLoaded", () => {
  const hamburger = document.querySelector(".hamburger-menu");
  const sidebar = document.querySelector(".sidebar");
  const exitBtn = document.querySelector(".exit-btn");

  // When hamburger is clicked — open sidebar
  hamburger?.addEventListener("click", () => {
    sidebar?.classList.add("open");
  });

  // When exit button is clicked — close sidebar
  exitBtn?.addEventListener("click", () => {
    sidebar?.classList.remove("open");
  });

  prevMonthBtn?.addEventListener("click", () => {
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
    renderCalendar();
  });

  nextMonthBtn?.addEventListener("click", () => {
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
    renderCalendar();
  });

  closeEventModal?.addEventListener("click", closeModal);
  eventModal?.addEventListener("click", (e) => {
    if (e.target === eventModal) closeModal();
  });
});
