import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const barangay = "Kapatagan"; // ✅ must match admin dashboard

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

// Validation functions
function isValidName(name) {
  if (!name || name.trim().length < 2) return false;
  // Only letters, spaces, hyphens, and apostrophes allowed
  const nameRegex = /^[a-zA-Z\s\-']+$/;
  if (!nameRegex.test(name)) return false;
  // Check for repeated characters (like "aaaa")
  const repeatedCharRegex = /(.)\1{3,}/;
  if (repeatedCharRegex.test(name)) return false;
  // Check if name has at least one vowel
  const hasVowel = /[aeiouAEIOU]/.test(name);
  if (!hasVowel) return false;
  return true;
}

function isValidNumber(value) {
  if (!value || value.trim() === "") return false;
  // Only digits allowed
  const numberRegex = /^\d+$/;
  return numberRegex.test(value.trim());
}

function isValidPhone(phone) {
  if (!phone || phone.trim() === "") return false;
  // Remove common phone formatting characters
  const cleaned = phone.replace(/[\s\-\(\)]/g, "");
  // Should be 10-11 digits (Philippine phone numbers)
  const phoneRegex = /^0?\d{10,11}$/;
  return phoneRegex.test(cleaned);
}

function isValidEmail(email) {
  if (!email || email.trim() === "") return false;
  // Standard email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

// Get all form input fields
const submitBtn = document.getElementById("submit-btn");

submitBtn.addEventListener("click", async (e) => {
  e.preventDefault();

  const inputs = document.querySelectorAll(".input, .input-email");
  const formData = Array.from(inputs).map(input => input.value.trim());

  if (formData.some(val => val === "")) {
    showToast("Please fill out all fields!", "error");
    return;
  }

  // Order now: first, middle, last, address, age, yearsStay, status, mobile, email, purpose
  const [
    firstName, middleName, lastName,
    address, age, yearsStay, status,
    mobile, email, purpose
  ] = formData;

  // Validate names (letters only, no numbers)
  if (!isValidName(firstName)) {
    showToast("Please enter a valid first name. Names should contain only letters.", "error");
    return;
  }

  if (middleName && !isValidName(middleName)) {
    showToast("Please enter a valid middle name. Names should contain only letters.", "error");
    return;
  }

  if (!isValidName(lastName)) {
    showToast("Please enter a valid last name. Names should contain only letters.", "error");
    return;
  }

  // Validate age (numbers only)
  if (!isValidNumber(age)) {
    showToast("Please enter a valid age. Age should contain only numbers.", "error");
    return;
  }

  // Validate years of stay (numbers only)
  if (!isValidNumber(yearsStay)) {
    showToast("Please enter a valid years of stay. Should contain only numbers.", "error");
    return;
  }

  // Validate phone (numbers only)
  if (!isValidPhone(mobile)) {
    showToast("Please enter a valid mobile number. Phone should contain only numbers (10-11 digits).", "error");
    return;
  }

  // Validate email (proper email format)
  if (!isValidEmail(email)) {
    showToast("Please enter a valid email address (e.g., example@gmail.com).", "error");
    return;
  }

  try {
    await addDoc(collection(db, `formSubmissions/${barangay}/submissions`), {
      FormName: "Certificate of Indigency",
      firstName,
      middleName,
      lastName,
      age,
      status,
      email,
      mobile,
      yearsStay,
      purpose,
      address,
      submittedAt: serverTimestamp(),
      status: "Pending"
    });

    showToast("✅ Form submitted successfully! Please wait for approval.Please check your email for the status of your request.", "success");
    inputs.forEach(i => (i.value = ""));
  } catch (error) {
    console.error("Error saving form:", error);
    showToast("❌ Failed to submit form. Please try again.", "error");
  }
});
