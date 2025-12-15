import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, deleteDoc, doc, updateDoc, serverTimestamp, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const emailjs = window.emailjs;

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
const barangay = "Kapatagan";

// Toast notification function
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) {
    // Fallback to alert if toast element doesn't exist
    alert(message);
    return;
  }

  toast.textContent = message;
  toast.className = type; // success, error, info, warning

  // Show toast
  setTimeout(() => {
    toast.classList.add("show");
  }, 10);

  // Hide toast after 3 seconds
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// Global variable to store residents data for search
let allResidents = [];

// -------------------- LOAD RESIDENTS --------------------
async function loadResidents() {
  const tableBody = document.querySelector(".residents-table tbody");
  tableBody.innerHTML = `<tr><td colspan="10">Loading residents...</td></tr>`;

  try {
    const snapshot = await getDocs(collection(db, `barangays/${barangay}/residents`));
    tableBody.innerHTML = "";

    let male = 0, female = 0, voters = 0;

    // Convert snapshot to array and sort by last name
    allResidents = [];
    snapshot.forEach(docSnap => {
      allResidents.push({ id: docSnap.id, data: docSnap.data() });
    });

    // Sort by last name alphabetically
    allResidents.sort((a, b) => a.data.lastName.localeCompare(b.data.lastName));

    // Display all residents
    displayResidents(allResidents);

  } catch (err) {
    console.error(err);
    tableBody.innerHTML = `<tr><td colspan="10">Failed to load residents.</td></tr>`;
  }
}

// -------------------- DISPLAY RESIDENTS --------------------
function displayResidents(residentsToShow) {
  const tableBody = document.querySelector(".residents-table tbody");
  tableBody.innerHTML = "";

  let male = 0, female = 0, voters = 0;

  residentsToShow.forEach(resident => {
    const data = resident.data;
    const age = computeAge(data.dateOfBirth);
    const status = data.status || "Active";
    const statusClass = status === "Active" ? "status-active" : "status-inactive";
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${data.lastName}</td>
      <td>${data.firstName}</td>
      <td>${data.middleName || ""}</td>
      <td>${data.dateOfBirth || ""}</td>
      <td>${age ?? "N/A"}</td>
      <td>${data.gender}</td>
      <td>${data.address}</td>
      <td>${data.isVoter ? "Yes" : "No"}</td>
      <td><span class="${statusClass}" style="padding:4px 8px; border-radius:4px; font-size:12px; font-weight:600; ${status === "Active" ? "background:#4caf50; color:#fff;" : "background:#f44336; color:#fff;"}">${status}</span></td>
      <td style="text-align:center;">
        <button class="edit-resident-btn" onclick="openEditResidentModal('${resident.id}')" style="background:#2196F3; color:white; border:none; padding:4px 8px; cursor:pointer; border-radius:4px; font-size:12px;"> <i class="fas fa-edit"></i> Edit</button>
      </td>
    `;
    tableBody.appendChild(row);

    if (data.gender === "Male") male++;
    if (data.gender === "Female") female++;
    if (data.isVoter) voters++;
  });

  // Update counts based on displayed residents
  document.getElementById("populationCount").textContent = residentsToShow.length;
  document.getElementById("maleCount").textContent = male;
  document.getElementById("femaleCount").textContent = female;
  document.getElementById("voterCount").textContent = voters;

  document.getElementById("dashboardPopulationCount").textContent = residentsToShow.length;
  document.getElementById("dashboardMaleCount").textContent = male;
  document.getElementById("dashboardFemaleCount").textContent = female;
  document.getElementById("dashboardVoterCount").textContent = voters;
}

// -------------------- SEARCH RESIDENTS --------------------
window.searchResidents = function () {
  const searchTerm = document.getElementById("searchResident").value.toLowerCase().trim();
  const statusFilter = document.getElementById("statusFilter")?.value || "";

  let filteredResidents = allResidents;

  // Filter by name
  if (searchTerm !== "") {
    filteredResidents = filteredResidents.filter(resident => {
      const firstName = resident.data.firstName.toLowerCase();
      const middleName = (resident.data.middleName || "").toLowerCase();
      const lastName = resident.data.lastName.toLowerCase();
      return firstName.includes(searchTerm) || middleName.includes(searchTerm) || lastName.includes(searchTerm);
    });
  }

  // Filter by status
  if (statusFilter !== "") {
    filteredResidents = filteredResidents.filter(resident => {
      const status = resident.data.status || "Active";
      return status === statusFilter;
    });
  }

  displayResidents(filteredResidents);
}

// -------------------- VALIDATE NAME --------------------
function isValidName(name) {
  // Check if name is at least 2 characters long
  if (name.length < 2) return false;

  // Check if name contains only letters, spaces, hyphens, and apostrophes
  const nameRegex = /^[a-zA-Z\s\-']+$/;
  if (!nameRegex.test(name)) return false;

  // Check for repeated characters (like "sasasasasdds")
  const repeatedCharRegex = /(.)\1{3,}/;
  if (repeatedCharRegex.test(name)) return false;

  // Check if name has at least one vowel
  const hasVowel = /[aeiouAEIOU]/.test(name);
  if (!hasVowel) return false;

  // Check if name doesn't have too many consonants in a row (more than 3)
  const tooManyConsonants = /[bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ]{4,}/.test(name);
  if (tooManyConsonants) return false;

  return true;
}

// -------------------- ADD RESIDENT --------------------
window.addResident = async function () {
  const firstName = document.getElementById("firstName").value.trim();
  const middleName = document.getElementById("middleName").value.trim();
  const lastName = document.getElementById("lastName").value.trim();
  const dateOfBirth = document.getElementById("dateOfBirth").value;
  const gender = document.getElementById("gender").value;
  const address = document.getElementById("address").value.trim();
  const isVoter = document.getElementById("isVoter").checked;

  if (!firstName || !lastName || !dateOfBirth || !gender || !address) {
    showToast("Please fill all fields", "error");
    return;
  }

  // Validate names
  if (!isValidName(firstName)) {
    showToast("Please enter a valid first name. Names should contain only letters and be properly formatted.", "error");
    return;
  }

  if (middleName && !isValidName(middleName)) {
    showToast("Please enter a valid middle name. Names should contain only letters and be properly formatted.", "error");
    return;
  }

  if (!isValidName(lastName)) {
    showToast("Please enter a valid last name. Names should contain only letters and be properly formatted.", "error");
    return;
  }

  try {
    await addDoc(collection(db, `barangays/${barangay}/residents`), {
      firstName, middleName, lastName, dateOfBirth, gender, address, isVoter, status: "Active"
    });

    document.getElementById("middleName").value = "";
    document.getElementById("firstName").value = "";
    document.getElementById("lastName").value = "";
    document.getElementById("dateOfBirth").value = "";
    document.getElementById("gender").value = "";
    document.getElementById("address").value = "";
    document.getElementById("isVoter").checked = false;

    await loadResidents();
    showToast("Resident added successfully!", "success");
  } catch (err) {
    console.error(err);
    showToast("Failed to add resident", "error");
  }
};

// -------------------- EDIT RESIDENT --------------------
window.openEditResidentModal = async function (docId) {
  const editModal = document.getElementById("editResidentModal");
  const editModalBody = document.getElementById("editResidentModalBody");
  const closeEditModal = document.getElementById("closeEditResidentModal");

  if (!editModal || !editModalBody) return;

  try {
    const residentRef = doc(db, `barangays/${barangay}/residents/${docId}`);
    const residentSnap = await getDocs(collection(db, `barangays/${barangay}/residents`));
    let residentData = null;
    residentSnap.forEach(s => {
      if (s.id === docId) residentData = s.data();
    });

    if (!residentData) {
      showToast("Resident not found.", "error");
      return;
    }

    editModalBody.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:15px;">
        <div>
          <label style="display:block; font-weight:600; margin-bottom:4px;">First Name *</label>
          <input type="text" id="editFirstName" value="${residentData.firstName || ""}" 
            style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" required />
        </div>
        <div>
          <label style="display:block; font-weight:600; margin-bottom:4px;">Middle Name</label>
          <input type="text" id="editMiddleName" value="${residentData.middleName || ""}" 
            style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" />
        </div>
        <div>
          <label style="display:block; font-weight:600; margin-bottom:4px;">Last Name *</label>
          <input type="text" id="editLastName" value="${residentData.lastName || ""}" 
            style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" required />
        </div>
        <div>
          <label style="display:block; font-weight:600; margin-bottom:4px;">Date of Birth *</label>
          <input type="date" id="editDateOfBirth" value="${residentData.dateOfBirth || ""}" 
            style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" required />
        </div>
        <div>
          <label style="display:block; font-weight:600; margin-bottom:4px;">Gender *</label>
          <select id="editGender" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" required>
            <option value="">Select Gender</option>
            <option value="Male" ${residentData.gender === "Male" ? "selected" : ""}>Male</option>
            <option value="Female" ${residentData.gender === "Female" ? "selected" : ""}>Female</option>
          </select>
        </div>
        <div>
          <label style="display:block; font-weight:600; margin-bottom:4px;">Address *</label>
          <input type="text" id="editAddress" value="${residentData.address || ""}" 
            style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" required />
        </div>
        <div>
          <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
            <input type="checkbox" id="editIsVoter" ${residentData.isVoter ? "checked" : ""} />
            Registered Voter
          </label>
        </div>
        <div>
          <label style="display:block; font-weight:600; margin-bottom:4px;">Status *</label>
          <select id="editStatus" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" required>
            <option value="Active" ${(residentData.status || "Active") === "Active" ? "selected" : ""}>Active</option>
            <option value="Inactive" ${residentData.status === "Inactive" ? "selected" : ""}>Inactive</option>
          </select>
        </div>
        <div style="display:flex; gap:10px; margin-top:10px;">
          <button id="saveEditResidentBtn" style="background:#2196F3; color:#fff; border:none; padding:10px 20px; border-radius:6px; cursor:pointer; flex:1; font-weight:600;">Save Changes</button>
          <button id="cancelEditResidentBtn" style="background:#ccc; color:#333; border:none; padding:10px 20px; border-radius:6px; cursor:pointer; flex:1;">Cancel</button>
        </div>
      </div>
    `;

    editModal.style.display = "flex";

    // Event listeners
    closeEditModal.onclick = () => {
      editModal.style.display = "none";
    };

    document.getElementById("cancelEditResidentBtn").onclick = () => {
      editModal.style.display = "none";
    };

    document.getElementById("saveEditResidentBtn").onclick = async () => {
      const firstName = document.getElementById("editFirstName").value.trim();
      const middleName = document.getElementById("editMiddleName").value.trim();
      const lastName = document.getElementById("editLastName").value.trim();
      const dateOfBirth = document.getElementById("editDateOfBirth").value;
      const gender = document.getElementById("editGender").value;
      const address = document.getElementById("editAddress").value.trim();
      const isVoter = document.getElementById("editIsVoter").checked;
      const status = document.getElementById("editStatus").value;

      if (!firstName || !lastName || !dateOfBirth || !gender || !address || !status) {
        showToast("Please fill all required fields.", "error");
        return;
      }

      // Validate names
      if (!isValidName(firstName)) {
        showToast("Please enter a valid first name.", "error");
        return;
      }
      if (middleName && !isValidName(middleName)) {
        showToast("Please enter a valid middle name.", "error");
        return;
      }
      if (!isValidName(lastName)) {
        showToast("Please enter a valid last name.", "error");
        return;
      }

      try {
        await updateDoc(residentRef, {
          firstName,
          middleName,
          lastName,
          dateOfBirth,
          gender,
          address,
          isVoter,
          status
        });
        editModal.style.display = "none";
        showToast("Resident updated successfully!", "success");
        await loadResidents();
      } catch (err) {
        console.error(err);
        showToast("Failed to update resident.", "error");
      }
    };

  } catch (err) {
    console.error(err);
    showToast("Failed to load resident data.", "error");
  }
};

function computeAge(dob) {
  if (!dob) return null;
  const date = new Date(dob);
  if (isNaN(date)) return null;
  const diff = Date.now() - date.getTime();
  const ageDt = new Date(diff);
  return Math.abs(ageDt.getUTCFullYear() - 1970);
}

// -------------------------------------------------------------
// -------------------- FIXED SORTED REQUESTS ------------------
// -------------------------------------------------------------
async function loadRequests() {
  const latestRequests = document.getElementById("latestRequests");
  const requestList = document.getElementById("requestList");

  latestRequests.innerHTML = "<p>Loading...</p>";
  requestList.innerHTML = "<p>Loading...</p>";

  try {
    // 🔥 FIXED: ALWAYS SORT NEWEST FIRST
    const requestsQuery = query(
      collection(db, `formSubmissions/${barangay}/submissions`),
      orderBy("submittedAt", "desc")
    );

    const snapshot = await getDocs(requestsQuery);

    latestRequests.innerHTML = "";
    requestList.innerHTML = "";

    if (snapshot.empty) {
      latestRequests.innerHTML = "<p>No recent requests.</p>";
      requestList.innerHTML = "<p>No requests found.</p>";
      return;
    }

    let pendingCount = 0;

    snapshot.forEach((docSnap, index) => {
      const data = docSnap.data();
      // Filter out processed requests - they should only appear in archive
      if (data.status === "Accepted" || data.status === "Rejected" || data.deleted || data.emailed || data.rejected) return;
      const emailed = data.emailed || false;
      const rejected = data.rejected || false;
      const email = data.email || "";

      if (!emailed && !rejected) pendingCount++;

      if (index < 3) {
        const recent = document.createElement("div");
        recent.innerHTML = `<p><strong>${data.firstName} ${data.lastName}</strong> – ${data.purpose || "N/A"} ${emailed ? "(Emailed)" : ""} ${rejected ? "(Rejected)" : ""}</p><hr>`;
        latestRequests.appendChild(recent);
      }

      const item = document.createElement("div");
      item.classList.add("request-card");

      item.innerHTML = `
        <p><strong>Requester:</strong> ${data.firstName} ${data.lastName}</p>
        <p><strong>Form:</strong> ${data.FormName || "N/A"}</p>
        <p><strong>Email:</strong> ${email || "N/A"}</p>
        <p><strong>Contact:</strong> ${data.mobile || "N/A"}</p>
        <p><strong>Address:</strong> ${data.address || "N/A"}</p>
        <p><strong>Age:</strong> ${data.age || "N/A"}</p>
        <p><strong>Purpose:</strong> ${data.purpose || "N/A"}</p>
        <p><strong>Date Submitted:</strong> ${data.submittedAt ? new Date(data.submittedAt.seconds * 1000).toLocaleString() : "N/A"}</p>
        <p><strong>Status:</strong> ${data.status || "Pending"}</p>
        <button class="verifyRequestBtn" data-docid="${docSnap.id}">
          <i class="fa-solid fa-user-check"></i> Verify / Process
        </button>
        <hr>
      `;
      requestList.appendChild(item);
    });

    document.getElementById("latestRequests").insertAdjacentHTML('afterbegin', `<p>Pending Requests: ${pendingCount}</p>`);

    // --- EVENTS ---
    document.querySelectorAll(".emailBtn").forEach(btn => {
      btn.addEventListener("click", async () => {
        const email = btn.dataset.email;
        const name = btn.dataset.name;
        const formName = btn.dataset.formname;
        const docId = btn.dataset.docid;

        if (!email) {
          showToast("No email found in this submission.", "error");
          return;
        }

        try {
          await emailjs.send("service_pmxnlus", "template_h5cbetu", {
            to_email: email,
            to_title: formName,
            to_name: name,
            message: `Hello ${name}, your request has been received by Barangay Kapatagan. Please wait for approval.`
          });

          if (docId) {
            const requestDoc = doc(db, `formSubmissions/${barangay}/submissions/${docId}`);
            await updateDoc(requestDoc, { emailed: true, status: "Accepted" });

            await addDoc(collection(db, `formSubmissions/${barangay}/history`), {
              submissionId: docId,
              action: "Accepted",
              formName: formName,
              name: name,
              timestamp: serverTimestamp()
            });
          }

          btn.textContent = "Sent ✔";
          btn.classList.add("sent");
          btn.disabled = true;

          showToast(`Email sent to ${name}`, "success");
          await loadRequests();
        } catch (err) {
          console.error(err);
          showToast("Email failed to send", "error");
        }
      });
    });

    document.querySelectorAll(".deleteRequestBtn").forEach(btn => {
      btn.addEventListener("click", async () => {
        const docId = btn.dataset.docid;
        if (!confirm("Are you sure you want to delete this request?")) return;

        try {
          const allReqs = await getDocs(collection(db, `formSubmissions/${barangay}/submissions`));
          let dataToDelete = null;
          allReqs.forEach(snap => {
            if (snap.id === docId) dataToDelete = snap.data();
          });

          if (dataToDelete) {
            await addDoc(collection(db, `formSubmissions/${barangay}/history`), {
              submissionId: docId,
              action: "Deleted",
              formName: dataToDelete.FormName || "N/A",
              name: `${dataToDelete.firstName || ''} ${dataToDelete.lastName || ''}`.trim(),
              timestamp: serverTimestamp()
            });
          }

          const requestRef = doc(db, `formSubmissions/${barangay}/submissions/${docId}`);
          await deleteDoc(requestRef);
          showToast("Request deleted successfully!", "success");
          await loadRequests();
        } catch (err) {
          console.error(err);
          showToast("Failed to delete request.", "error");
        }
      });
    });

    document.querySelectorAll(".rejectRequestBtn").forEach(btn => {
      btn.addEventListener("click", async () => {
        const docId = btn.dataset.docid;
        if (!confirm("Are you sure you want to reject this request?")) return;

        const reason = prompt("Please enter the reason for rejection:");
        if (!reason) {
          showToast("Rejection reason is required.", "error");
          return;
        }

        try {
          const allReqs = await getDocs(collection(db, `formSubmissions/${barangay}/submissions`));
          let dataToReject = null;
          allReqs.forEach(snap => {
            if (snap.id === docId) dataToReject = snap.data();
          });

          if (dataToReject && dataToReject.email) {
            await emailjs.send("service_pmxnlus", "template_ix7rh9v", {
              to_email: dataToReject.email,
              to_name: `${dataToReject.firstName} ${dataToReject.lastName}`,
              to_title: dataToReject.FormName,
              reason: reason,
              message: `Hello ${dataToReject.firstName}, your request has been rejected for the following reason: ${reason}`
            });

            const requestDoc = doc(db, `formSubmissions/${barangay}/submissions/${docId}`);
            await updateDoc(requestDoc, { rejected: true, status: "Rejected" });

            await addDoc(collection(db, `formSubmissions/${barangay}/history`), {
              submissionId: docId,
              action: "Rejected",
              formName: dataToReject.FormName || "N/A",
              name: `${dataToReject.firstName} ${dataToReject.lastName}`,
              reason: reason,
              timestamp: serverTimestamp()
            });

            showToast(`Rejection email sent to ${dataToReject.firstName} ${dataToReject.lastName}.`, "success");
            await loadRequests();
          } else {
            showToast("No email found for this request.", "error");
          }
        } catch (err) {
          console.error(err);
          showToast("Failed to send rejection email.", "error");
        }
      });
    });

    document.querySelectorAll(".verifyRequestBtn").forEach(btn => {
      btn.addEventListener("click", async () => {
        const docId = btn.dataset.docid;
        openVerifyModal(docId);
      });
    });

  } catch (err) {
    console.error(err);
    latestRequests.innerHTML = "<p>Failed to load requests.</p>";
    requestList.innerHTML = "<p>Failed to load requests.</p>";
  }
}

// -------------------- LOAD HISTORY --------------------
async function loadHistory() {
  const historyList = document.getElementById("historyList");
  if (!historyList) return;

  historyList.innerHTML = `<div class="request-card"><p>Loading history...</p></div>`;

  try {
    const histSnap = await getDocs(collection(db, `formSubmissions/${barangay}/history`));
    historyList.innerHTML = "";

    if (histSnap.empty) {
      historyList.innerHTML = `<div class="request-card"><p>No archived actions yet.</p></div>`;
      return;
    }

    const accepted = [];
    const rejected = [];
    const others = [];
    histSnap.forEach(docSnap => {
      const d = docSnap.data();
      const bucket = d.action === "Accepted" ? accepted : d.action === "Rejected" ? rejected : others;
      bucket.push({ id: docSnap.id, ...d });
    });

    const sorter = (a, b) => {
      const ta = a.timestamp && a.timestamp.seconds ? a.timestamp.seconds : 0;
      const tb = b.timestamp && b.timestamp.seconds ? b.timestamp.seconds : 0;
      return tb - ta;
    };
    accepted.sort(sorter);
    rejected.sort(sorter);
    others.sort(sorter);

    const renderBlock = (title, list) => {
      const block = document.createElement("div");
      block.innerHTML = `<h4>${title}</h4>`;
      // Filter by search term if provided
      const term = (historySearchInput?.value || "").toLowerCase().trim();
      const filtered = term ? list.filter(ev => {
        const name = (ev.name || "").toLowerCase();
        const firstName = (ev.firstName || "").toLowerCase();
        const lastName = (ev.lastName || "").toLowerCase();
        const middleName = (ev.middleName || "").toLowerCase();
        return name.includes(term) || firstName.includes(term) || lastName.includes(term) || middleName.includes(term);
      }) : list;
      if (!filtered.length) {
        block.innerHTML += `<p class="muted">None</p>`;
        return block;
      }
      filtered.forEach(ev => {
        const div = document.createElement("div");
        div.classList.add("request-card", "history-entry");
        div.style.cursor = "pointer";
        div.style.transition = "background 0.2s";
        div.onmouseover = () => div.style.background = "#f0f0f0";
        div.onmouseout = () => div.style.background = "";
        // Store all details in dataset for modal
        div.dataset.historyId = ev.id;
        div.dataset.historyAction = ev.action || "";
        div.dataset.historyName = ev.name || "";
        div.dataset.historyFirstName = ev.firstName || "";
        div.dataset.historyMiddleName = ev.middleName || "";
        div.dataset.historyLastName = ev.lastName || "";
        div.dataset.historyForm = ev.formName || "";
        div.dataset.historyReason = ev.reason || "";
        div.dataset.historyEmail = ev.email || "";
        div.dataset.historyMobile = ev.mobile || "";
        div.dataset.historyAddress = ev.address || "";
        div.dataset.historyPurpose = ev.purpose || "";
        div.dataset.historyAge = ev.age || "";
        div.dataset.historyStatus = ev.status || "";
        div.dataset.historySubmittedAt = ev.submittedAt ? (ev.submittedAt.seconds ? new Date(ev.submittedAt.seconds * 1000).toLocaleString() : "") : "";
        const when = ev.timestamp && ev.timestamp.seconds ? new Date(ev.timestamp.seconds * 1000).toLocaleString() : "Unknown time";
        const line = `${when} – ${ev.action}${ev.name ? ` (${ev.name})` : ''}${ev.formName ? ` – ${ev.formName}` : ''}${ev.reason ? ` – Reason: ${ev.reason}` : ''}`;
        div.innerHTML = `<p>${line}</p>`;
        block.appendChild(div);
      });
      return block;
    };

    historyList.appendChild(renderBlock("Accepted", accepted));
    historyList.appendChild(renderBlock("Rejected", rejected));
    if (others.length) historyList.appendChild(renderBlock("Other", others));

    // Make history entries clickable to show full details
    historyList.querySelectorAll(".history-entry").forEach(el => {
      el.addEventListener("click", () => {
        const data = {
          action: el.dataset.historyAction,
          name: el.dataset.historyName,
          firstName: el.dataset.historyFirstName,
          middleName: el.dataset.historyMiddleName,
          lastName: el.dataset.historyLastName,
          formName: el.dataset.historyForm,
          reason: el.dataset.historyReason,
          email: el.dataset.historyEmail,
          mobile: el.dataset.historyMobile,
          address: el.dataset.historyAddress,
          purpose: el.dataset.historyPurpose,
          age: el.dataset.historyAge,
          status: el.dataset.historyStatus,
          submittedAt: el.dataset.historySubmittedAt,
          time: el.querySelector("p")?.textContent || ""
        };
        openHistoryModal(data);
      });
    });
  } catch (err) {
    console.error(err);
    historyList.innerHTML = `<div class="request-card"><p>Failed to load history.</p></div>`;
  }
}

// -------------------- INITIAL LOAD --------------------
window.addEventListener("DOMContentLoaded", async () => {
  emailjs.init("BLC4Dfh8LHngknU9Z");
  await loadResidents();
  await loadRequests();
  await loadHistory();
});

// -------------------- EVENTS FUNCTIONALITY --------------------
const eventsCollection = collection(db, "eventsPosts");

const adminCalendarGrid = document.getElementById("adminCalendarGrid");
const adminMonthLabel = document.getElementById("adminMonthLabel");
const adminPrevMonth = document.getElementById("adminPrevMonth");
const adminNextMonth = document.getElementById("adminNextMonth");
const adminDayEvents = document.getElementById("adminDayEvents");
const adminSelectedDateLabel = document.getElementById("adminSelectedDateLabel");

const newEventBtn = document.getElementById("newEventBtn");
const cancelEventBtn = document.getElementById("cancelEventBtn");
const addEventForm = document.getElementById("addEventForm");
const eventIdField = document.getElementById("eventId");
const eventTitleField = document.getElementById("eventTitle");
const eventDescriptionField = document.getElementById("eventDescription");
const eventDateField = document.getElementById("eventDate");
const eventTimeField = document.getElementById("eventTime");
const eventLocationField = document.getElementById("eventLocation");
const eventImageField = document.getElementById("eventImage");

const adminEventsList = document.getElementById("adminEventsList");
const selectedDayLabel = document.getElementById("selectedDayLabel");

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
// Dashboard calendar refs
const dashCalendarGrid = document.getElementById("dashCalendarGrid");
const dashMonthLabel = document.getElementById("dashMonthLabel");
const dashPrevMonth = document.getElementById("dashPrevMonth");
const dashNextMonth = document.getElementById("dashNextMonth");
const dashDayEvents = document.getElementById("dashDayEvents");
const dashSelectedDateLabel = document.getElementById("dashSelectedDateLabel");
// Verify modal refs
const verifyModal = document.getElementById("verifyModal");
const verifyModalBody = document.getElementById("verifyModalBody");
const closeVerifyModalBtn = document.getElementById("closeVerifyModal");
// History modal refs
const historyModal = document.getElementById("historyModal");
const historyModalBody = document.getElementById("historyModalBody");
const closeHistoryModalBtn = document.getElementById("closeHistoryModal");
const historySearchInput = document.getElementById("historySearch");

let adminEvents = [];
let adminCurrentMonth = new Date();
let adminSelectedDateKey = null;
let dashCurrentMonth = new Date();
let dashSelectedDateKey = null;

const normalizeDateKey = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return null;
  const [y, m, d] = parts;
  return `${y.padStart(4, "0")}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
};

const getDateKey = (date) => {
  if (!(date instanceof Date) || isNaN(date)) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

const resetEventForm = () => {
  if (!addEventForm) return;
  eventIdField.value = "";
  eventTitleField.value = "";
  eventDescriptionField.value = "";
  eventDateField.value = "";
  eventTimeField.value = "";
  eventLocationField.value = "";
  eventImageField.value = "";
  addEventForm.style.display = "none";
};

const showEventForm = () => {
  if (addEventForm) addEventForm.style.display = "block";
};

const fillEventForm = (ev) => {
  if (!ev) return;
  eventIdField.value = ev.id || "";
  eventTitleField.value = ev.title || "";
  eventDescriptionField.value = ev.description || "";
  eventDateField.value = normalizeDateKey(ev.date) || "";
  eventTimeField.value = ev.time || "";
  eventLocationField.value = ev.location || "";
  showEventForm();
};

// Create or update event
addEventForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = eventTitleField.value.trim();
  const description = eventDescriptionField.value.trim();
  const date = eventDateField.value;
  const time = eventTimeField.value;
  const location = eventLocationField.value.trim();
  const imageFile = eventImageField.files[0];
  const existingId = eventIdField.value;

  if (!title || !description || !date || !time || !location) {
    showToast("Please fill all fields including time!", "error");
    return;
  }

  let imageBase64 = "";
  if (imageFile) {
    imageBase64 = await fileToBase64(imageFile);
  } else if (existingId) {
    const existing = adminEvents.find((ev) => ev.id === existingId);
    imageBase64 = existing?.imageBase64 || "";
  }

  try {
    if (existingId) {
      await updateDoc(doc(db, "eventsPosts", existingId), {
        title,
        description,
        date,
        time,
        location,
        imageBase64,
        barangay,
        updatedAt: serverTimestamp()
      });
      showToast("Event updated successfully!", "success");
    } else {
      await addDoc(eventsCollection, {
        title,
        description,
        date,
        time,
        location,
        imageBase64,
        barangay,
        timestamp: serverTimestamp()
      });
      showToast("Event added successfully!", "success");
    }
    resetEventForm();
  } catch (err) {
    console.error(err);
    showToast("Failed to save event", "error");
  }
});

newEventBtn?.addEventListener("click", () => {
  resetEventForm();
  showEventForm();
});

cancelEventBtn?.addEventListener("click", resetEventForm);

// Delete Event
window.deleteEvent = async function (docId) {
  if (!confirm("Are you sure you want to delete this event?")) return;
  await deleteDoc(doc(db, "eventsPosts", docId));
};

// Edit Event
window.startEditEvent = function (docId) {
  const ev = adminEvents.find((item) => item.id === docId);
  if (!ev) return;
  fillEventForm(ev);
};

const buildEventsByDate = () => {
  const map = {};
  adminEvents.forEach((ev) => {
    const key = normalizeDateKey(ev.date);
    if (!key) return;
    if (!map[key]) map[key] = [];
    map[key].push(ev);
  });
  return map;
};

const renderAdminCalendar = () => {
  if (!adminCalendarGrid || !adminMonthLabel) return;

  const start = new Date(adminCurrentMonth.getFullYear(), adminCurrentMonth.getMonth(), 1);
  const end = new Date(adminCurrentMonth.getFullYear(), adminCurrentMonth.getMonth() + 1, 0);
  const startDay = start.getDay();
  const daysInMonth = end.getDate();
  const eventsByDate = buildEventsByDate();

  adminCalendarGrid.innerHTML = "";
  adminMonthLabel.textContent = start.toLocaleString("default", { month: "long", year: "numeric" });

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  weekdays.forEach((day) => {
    const w = document.createElement("div");
    w.className = "calendar-weekday";
    w.textContent = day;
    adminCalendarGrid.appendChild(w);
  });

  for (let i = 0; i < startDay; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-cell empty";
    adminCalendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(adminCurrentMonth.getFullYear(), adminCurrentMonth.getMonth(), day);
    const cellKey = getDateKey(cellDate);
    const cell = document.createElement("div");
    cell.className = "calendar-cell";
    const hasEvents = !!eventsByDate[cellKey];
    const dayEvents = eventsByDate[cellKey] || [];
    const isToday = cellKey === getDateKey(new Date());
    if (hasEvents) cell.classList.add("has-event");
    if (isToday) cell.classList.add("today");
    if (cellKey === adminSelectedDateKey) cell.classList.add("selected");

    cell.innerHTML = `
      <div class="calendar-cell__date">${day}</div>
      ${hasEvents ? '<span class="calendar-cell__dot"></span>' : ""}
      ${dayEvents.slice(0, 2).map(ev => `<div class="calendar-chip" title="${ev.title || "Event"}">${ev.title || "Event"}</div>`).join("")}
      ${dayEvents.length > 2 ? `<div class="calendar-chip more">+${dayEvents.length - 2} more</div>` : ""}
    `;

    cell.addEventListener("click", () => {
      adminSelectedDateKey = cellKey;
      if (eventDateField) eventDateField.value = normalizeDateKey(cellKey);
      updateSelectedDayLabel(cellKey);
      renderAdminCalendar();
      renderAdminDayEvents();
    });

    adminCalendarGrid.appendChild(cell);
  }
};

const renderAdminDayEvents = () => {
  if (!adminDayEvents || !adminSelectedDateLabel) return;
  adminDayEvents.innerHTML = "";

  const eventsForDay = adminEvents.filter(
    (ev) => normalizeDateKey(ev.date) === adminSelectedDateKey
  );

  const readableDate = adminSelectedDateKey
    ? new Date(`${adminSelectedDateKey}T00:00:00`).toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    })
    : "Select a day to view events";

  adminSelectedDateLabel.textContent = readableDate;
  updateSelectedDayLabel(adminSelectedDateKey);

  if (eventsForDay.length === 0) {
    adminDayEvents.innerHTML = `<p class="muted">No events for this day.</p>`;
    return;
  }

  eventsForDay.forEach((ev) => {
    const card = document.createElement("div");
    card.className = "day-event-card";
    const timeDisplay = ev.time ? formatTime(ev.time) : "N/A";
    card.innerHTML = `
      <h4>${ev.title || "Untitled Event"}</h4>
      <p class="meta"><strong>Date:</strong> ${ev.date || "N/A"}</p>
      <p class="meta"><strong>Time:</strong> ${timeDisplay}</p>
      <p class="meta"><strong>Location:</strong> ${ev.location || "N/A"}</p>
      <p>${ev.description || ""}</p>
      <div class="admin-event-actions">
        <button type="button" class="btn-edit" onclick="startEditEvent('${ev.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
        <button type="button" class="btn-delete" onclick="deleteEvent('${ev.id}')"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>
    `;
    adminDayEvents.appendChild(card);
  });
};

const renderAdminDashboardList = () => {
  if (!adminEventsList) return;
  adminEventsList.innerHTML = "";
  if (!adminEvents.length) {
    adminEventsList.innerHTML = "<p>No events yet.</p>";
    return;
  }

  adminEvents.forEach((data) => {
    const eventBox = document.createElement("div");
    eventBox.style.border = "1px solid #ccc";
    eventBox.style.borderRadius = "8px";
    eventBox.style.padding = "10px";
    eventBox.style.background = "#f9f9f9";
    eventBox.style.display = "flex";
    eventBox.style.flexDirection = "column";
    eventBox.style.gap = "5px";

    const timeDisplay = data.time ? formatTime(data.time) : "N/A";
    eventBox.innerHTML = `
        <h3 style="margin:0; color:#2E7D32;">${data.title}</h3>
        <p style="margin:0;">${data.description}</p>
        <p style="margin:0;"><strong>Date:</strong> ${data.date}</p>
        <p style="margin:0;"><strong>Time:</strong> ${timeDisplay}</p>
        <p style="margin:0;"><strong>Location:</strong> ${data.location}</p>
        ${data.imageBase64 ? `<img src="${data.imageBase64}" style="max-width:250px; border-radius:5px;">` : ""}
        <button 
        onclick="deleteEvent('${data.id}')" 
          style="
            margin-top:8px;
            background:red;
            color:white;
            border:none;
            padding:6px 10px;
            border-radius:6px;
            font-weight:600;
            cursor:pointer;
            transition:background 0.3s ease, transform 0.2s ease;
            display:flex;
            align-items:center;
            gap:5px;
            font-size:14px;
            align-self:flex-end;
          "
        >
          <i class='fas fa-trash-alt'></i> Delete
        </button>
      `;
    adminEventsList.appendChild(eventBox);
  });
};

const updateSelectedDayLabel = (dateKey) => {
  if (!selectedDayLabel) return;
  if (!dateKey) {
    selectedDayLabel.textContent = "";
    return;
  }
  const date = new Date(`${dateKey}T00:00:00`);
  selectedDayLabel.textContent = `Selected: ${date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}`;
};

// ---------- Dashboard calendar (read-only) ----------
const renderDashCalendar = () => {
  if (!dashCalendarGrid || !dashMonthLabel) return;

  const start = new Date(dashCurrentMonth.getFullYear(), dashCurrentMonth.getMonth(), 1);
  const end = new Date(dashCurrentMonth.getFullYear(), dashCurrentMonth.getMonth() + 1, 0);
  const startDay = start.getDay();
  const daysInMonth = end.getDate();
  const eventsByDate = buildEventsByDate();

  dashCalendarGrid.innerHTML = "";
  dashMonthLabel.textContent = start.toLocaleString("default", { month: "long", year: "numeric" });

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  weekdays.forEach((day) => {
    const w = document.createElement("div");
    w.className = "calendar-weekday";
    w.textContent = day;
    dashCalendarGrid.appendChild(w);
  });

  for (let i = 0; i < startDay; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-cell empty";
    dashCalendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(dashCurrentMonth.getFullYear(), dashCurrentMonth.getMonth(), day);
    const cellKey = getDateKey(cellDate);
    const cell = document.createElement("div");
    cell.className = "calendar-cell";
    const dayEvents = eventsByDate[cellKey] || [];
    const hasEvents = dayEvents.length > 0;
    const isToday = cellKey === getDateKey(new Date());

    if (hasEvents) cell.classList.add("has-event");
    if (isToday) cell.classList.add("today");
    if (cellKey === dashSelectedDateKey) cell.classList.add("selected");

    cell.innerHTML = `
      <div class="calendar-cell__date">${day}</div>
      ${hasEvents ? '<span class="calendar-cell__dot"></span>' : ""}
      ${dayEvents.slice(0, 2).map(ev => `<div class="calendar-chip" title="${ev.title || "Event"}">${ev.title || "Event"}</div>`).join("")}
      ${dayEvents.length > 2 ? `<div class="calendar-chip more">+${dayEvents.length - 2} more</div>` : ""}
    `;

    cell.addEventListener("click", () => {
      dashSelectedDateKey = cellKey;
      renderDashCalendar();
      renderDashDayEvents();
    });

    dashCalendarGrid.appendChild(cell);
  }
};

const renderDashDayEvents = () => {
  if (!dashDayEvents || !dashSelectedDateLabel) return;
  dashDayEvents.innerHTML = "";

  const eventsForDay = adminEvents.filter((ev) => normalizeDateKey(ev.date) === dashSelectedDateKey);

  const readableDate = dashSelectedDateKey
    ? new Date(`${dashSelectedDateKey}T00:00:00`).toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    })
    : "Select a day to view events";

  dashSelectedDateLabel.textContent = readableDate;

  if (eventsForDay.length === 0) {
    dashDayEvents.innerHTML = `<p class="muted">No events for this day.</p>`;
    return;
  }

  eventsForDay.forEach((ev) => {
    const card = document.createElement("div");
    card.className = "day-event-card";
    const timeDisplay = ev.time ? formatTime(ev.time) : "N/A";
    card.innerHTML = `
      <h4>${ev.title || "Untitled Event"}</h4>
      <p class="meta"><strong>Date:</strong> ${ev.date || "N/A"}</p>
      <p class="meta"><strong>Time:</strong> ${timeDisplay}</p>
      <p class="meta"><strong>Location:</strong> ${ev.location || "N/A"}</p>
      <p>${ev.description || ""}</p>
      ${ev.imageBase64 ? `<img src="${ev.imageBase64}" style="max-width: 100%; border-radius: 8px;">` : ""}
    `;
    dashDayEvents.appendChild(card);
  });
};

const adminEventsQuery = query(eventsCollection, orderBy("timestamp", "desc"));
onSnapshot(adminEventsQuery, (snapshot) => {
  adminEvents = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));

  if (!adminSelectedDateKey) {
    const todayKey = getDateKey(new Date());
    const hasToday = adminEvents.some((ev) => normalizeDateKey(ev.date) === todayKey);
    const firstKey = normalizeDateKey(adminEvents[0]?.date);
    adminSelectedDateKey = hasToday ? todayKey : firstKey || todayKey;
  }

  renderAdminCalendar();
  renderAdminDayEvents();
  renderAdminDashboardList();
  // dashboard calendar defaults
  if (!dashSelectedDateKey) {
    const todayKey = getDateKey(new Date());
    const hasToday = adminEvents.some((ev) => normalizeDateKey(ev.date) === todayKey);
    const firstKey = normalizeDateKey(adminEvents[0]?.date);
    dashSelectedDateKey = hasToday ? todayKey : firstKey || todayKey;
  }
  renderDashCalendar();
  renderDashDayEvents();
});

adminPrevMonth?.addEventListener("click", () => {
  adminCurrentMonth = new Date(adminCurrentMonth.getFullYear(), adminCurrentMonth.getMonth() - 1, 1);
  renderAdminCalendar();
});

adminNextMonth?.addEventListener("click", () => {
  adminCurrentMonth = new Date(adminCurrentMonth.getFullYear(), adminCurrentMonth.getMonth() + 1, 1);
  renderAdminCalendar();
});

dashPrevMonth?.addEventListener("click", () => {
  dashCurrentMonth = new Date(dashCurrentMonth.getFullYear(), dashCurrentMonth.getMonth() - 1, 1);
  renderDashCalendar();
});

dashNextMonth?.addEventListener("click", () => {
  dashCurrentMonth = new Date(dashCurrentMonth.getFullYear(), dashCurrentMonth.getMonth() + 1, 1);
  renderDashCalendar();
});

// ---------- Verify modal ----------
function openVerifyModal(docId) {
  if (!verifyModal || !verifyModalBody) return;
  const reqRef = doc(db, `formSubmissions/${barangay}/submissions/${docId}`);
  getDocs(collection(db, `formSubmissions/${barangay}/submissions`)).then(async (snap) => {
    let targetData = null;
    snap.forEach(s => { if (s.id === docId) targetData = s.data(); });
    if (!targetData) return;

    const nameLine = `${targetData.firstName || ""} ${targetData.lastName || ""}`.trim();
    const formLine = targetData.FormName || "N/A";
    const email = targetData.email || "";
    const contact = targetData.mobile || "";
    const address = targetData.address || "";
    const purpose = targetData.purpose || "";
    const age = targetData.age || "";

    verifyModalBody.innerHTML = `
      <h3>Verify Request</h3>
      <p><strong>Name:</strong> ${nameLine}</p>
      <p><strong>Form:</strong> ${formLine}</p>
      <p><strong>Email:</strong> ${email || "N/A"}</p>
      <p><strong>Contact:</strong> ${contact || "N/A"}</p>
      <p><strong>Address:</strong> ${address || "N/A"}</p>
      <p><strong>Age:</strong> ${age || "N/A"}</p>
      <p><strong>Purpose:</strong> ${purpose || "N/A"}</p>
      <div style="margin:10px 0;">
        <input type="text" id="verifySearchInput" placeholder="Type to search resident..." style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px;" />
      </div>
      <div id="verifyMatches" style="max-height:180px; overflow:auto; display:flex; flex-direction:column; gap:6px;"></div>
      <div style="margin-top:10px;">
        <label for="rejectReasonInput" style="display:block; font-weight:600; margin-bottom:4px;">Rejection Reason (required to reject)</label>
        <textarea id="rejectReasonInput" rows="3" style="width:100%; padding:8px; border:1px solid #ccc; border-radius:6px; resize:vertical;" placeholder="Enter reason for rejection"></textarea>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px;">
        <button id="acceptBtn" style="background:#2e7d32; color:#fff; border:none; padding:8px 12px; border-radius:8px; cursor:pointer;" disabled>Accept</button>
        <button id="rejectBtn" style="background:#d32f2f; color:#fff; border:none; padding:8px 12px; border-radius:8px; cursor:pointer;">Reject</button>
      </div>
    `;

    let verifiedResidentId = null;

    const matchesBox = document.getElementById("verifyMatches");
    const searchInput = document.getElementById("verifySearchInput");
    const acceptBtn = document.getElementById("acceptBtn");
    const rejectBtn = document.getElementById("rejectBtn");
    const rejectReasonInput = document.getElementById("rejectReasonInput");

    // Enable/disable reject button based on reason input
    rejectReasonInput?.addEventListener("input", (e) => {
      const hasReason = (e.target.value || "").trim().length > 0;
      if (rejectBtn) {
        rejectBtn.disabled = !hasReason;
      }
    });

    // Initially disable reject button if reason is empty
    if (rejectBtn && rejectReasonInput) {
      rejectBtn.disabled = !(rejectReasonInput.value || "").trim();
    }

    const renderMatches = (term) => {
      if (!matchesBox) return;
      matchesBox.innerHTML = "";
      const filtered = allResidents.filter(r => {
        const d = r.data;
        const full = `${(d.firstName || "").toLowerCase()} ${(d.middleName || "").toLowerCase()} ${(d.lastName || "").toLowerCase()}`.trim();
        return full.includes(term);
      });
      if (!filtered.length) {
        matchesBox.innerHTML = `<p class="muted" style="margin:0;">No matches.</p>`;
        verifiedResidentId = null;
        acceptBtn.disabled = true;
        return;
      }
      filtered.slice(0, 10).forEach(r => {
        const d = r.data;
        const div = document.createElement("div");
        div.style.border = "1px solid #e1e6f5";
        div.style.padding = "6px";
        div.style.borderRadius = "8px";
        div.style.cursor = "pointer";
        div.textContent = `${d.firstName || ""} ${d.middleName || ""} ${d.lastName || ""}`.trim();
        div.addEventListener("click", () => {
          verifiedResidentId = r.id;
          acceptBtn.disabled = false;
          Array.from(matchesBox.children).forEach(c => c.style.background = "#fff");
          div.style.background = "#eef3ff";
        });
        matchesBox.appendChild(div);
      });
    };

    searchInput?.addEventListener("input", (e) => {
      const term = (e.target.value || "").toLowerCase().trim();
      if (!term) {
        matchesBox.innerHTML = `<p class="muted" style="margin:0;">Start typing to search.</p>`;
        verifiedResidentId = null;
        acceptBtn.disabled = true;
        return;
      }
      renderMatches(term);
    });

    const sendAcceptEmail = async () => {
      if (!email) return;
      await emailjs.send("service_pmxnlus", "template_h5cbetu", {
        to_email: email,
        to_title: formLine,
        to_name: nameLine,
        message: `Hello ${nameLine}, your request has been accepted.`
      });
    };

    const sendRejectEmail = async (reason) => {
      if (!email) return;
      await emailjs.send("service_pmxnlus", "template_ix7rh9v", {
        to_email: email,
        to_title: formLine,
        to_name: nameLine,
        reason: reason,
        message: `Hello ${nameLine}, your request has been rejected for the following reason: ${reason}`
      });
    };

    acceptBtn?.addEventListener("click", async () => {
      if (!verifiedResidentId) {
        showToast("Select a resident match first.", "error");
        return;
      }
      try {
        await updateDoc(reqRef, {
          status: "Accepted",
          verified: true,
          matchedResidentId: verifiedResidentId,
          emailed: true,
          updatedAt: serverTimestamp()
        });
        // Store full request details in archive
        await addDoc(collection(db, `formSubmissions/${barangay}/history`), {
          submissionId: docId,
          action: "Accepted",
          formName: formLine,
          name: nameLine,
          firstName: targetData.firstName || "",
          middleName: targetData.middleName || "",
          lastName: targetData.lastName || "",
          email,
          mobile: contact,
          address,
          purpose,
          age: age,
          status: targetData.status || "",
          submittedAt: targetData.submittedAt || serverTimestamp(),
          timestamp: serverTimestamp()
        });
        await sendAcceptEmail();
        closeVerifyModal();
        showToast("Request accepted successfully!", "success");
        await loadRequests();
        await loadHistory();
      } catch (err) {
        console.error(err);
        showToast("Failed to accept.", "error");
      }
    });

    rejectBtn?.addEventListener("click", async () => {
      const reason = (rejectReasonInput?.value || "").trim();
      if (!reason) {
        showToast("⚠️ Rejection reason is required. Please enter a reason before rejecting.", "error");
        return;
      }
      try {
        await updateDoc(reqRef, {
          status: "Rejected",
          rejected: true,
          verified: !!verifiedResidentId,
          matchedResidentId: verifiedResidentId || null,
          rejectReason: reason,
          updatedAt: serverTimestamp()
        });
        // Store full request details in archive with rejection reason
        await addDoc(collection(db, `formSubmissions/${barangay}/history`), {
          submissionId: docId,
          action: "Rejected",
          formName: formLine,
          name: nameLine,
          firstName: targetData.firstName || "",
          middleName: targetData.middleName || "",
          lastName: targetData.lastName || "",
          email,
          mobile: contact,
          address,
          purpose,
          age: age,
          status: targetData.status || "",
          submittedAt: targetData.submittedAt || serverTimestamp(),
          reason,
          timestamp: serverTimestamp()
        });
        await sendRejectEmail(reason);
        closeVerifyModal();
        showToast("Request rejected successfully!", "success");
        await loadRequests();
        await loadHistory();
      } catch (err) {
        console.error(err);
        showToast("Failed to reject.", "error");
      }
    });

    verifyModal.style.display = "flex";
  });
}

function closeVerifyModal() {
  if (verifyModal) verifyModal.style.display = "none";
}

closeVerifyModalBtn?.addEventListener("click", closeVerifyModal);
verifyModal?.addEventListener("click", (e) => {
  if (e.target === verifyModal) closeVerifyModal();
});

// ---------- History modal ----------
function openHistoryModal(data) {
  if (!historyModal || !historyModalBody) return;
  historyModalBody.innerHTML = `
    <h3>Request Details</h3>
    <div style="display:flex; flex-direction:column; gap:8px; margin-top:12px;">
      <p><strong>Action:</strong> <span style="color:${data.action === 'Accepted' ? '#2e7d32' : '#d32f2f'}; font-weight:600;">${data.action || "N/A"}</span></p>
      <p><strong>Name:</strong> ${data.name || "N/A"}</p>
      ${data.firstName ? `<p><strong>First Name:</strong> ${data.firstName}</p>` : ""}
      ${data.middleName ? `<p><strong>Middle Name:</strong> ${data.middleName}</p>` : ""}
      ${data.lastName ? `<p><strong>Last Name:</strong> ${data.lastName}</p>` : ""}
      <p><strong>Form:</strong> ${data.formName || "N/A"}</p>
      <p><strong>Email:</strong> ${data.email || "N/A"}</p>
      <p><strong>Contact:</strong> ${data.mobile || "N/A"}</p>
      <p><strong>Address:</strong> ${data.address || "N/A"}</p>
      ${data.age ? `<p><strong>Age:</strong> ${data.age}</p>` : ""}
      <p><strong>Purpose:</strong> ${data.purpose || "N/A"}</p>
      ${data.reason ? `<p><strong>Rejection Reason:</strong> <span style="color:#d32f2f;">${data.reason}</span></p>` : ""}
      ${data.submittedAt ? `<p><strong>Date Submitted:</strong> ${data.submittedAt}</p>` : ""}
      <p><strong>Processed At:</strong> ${data.time || "N/A"}</p>
    </div>
  `;
  historyModal.style.display = "flex";
}

function closeHistoryModal() {
  if (historyModal) historyModal.style.display = "none";
}

closeHistoryModalBtn?.addEventListener("click", closeHistoryModal);
historyModal?.addEventListener("click", (e) => {
  if (e.target === historyModal) closeHistoryModal();
});

// History search button
const historySearchBtn = document.getElementById("historySearchBtn");
historySearchBtn?.addEventListener("click", () => {
  loadHistory();
});

// History search on Enter key
historySearchInput?.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    loadHistory();
  }
});
