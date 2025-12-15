import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Your web app's Firebase configuration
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

    let isToastShowing = false;

    function ShowToast() {
      const input = document.getElementById("freedomWallInput");
      if (!input.value.trim()) return;
      if (isToastShowing) return;

      const toast = document.getElementById("toast");
      isToastShowing = true;
      toast.className = "show";

      setTimeout(function () {
        toast.className = "";
        setTimeout(() => {
          isToastShowing = false;
        }, 500);
      }, 3000);
    }
 


    // Service card click functionality
    document.addEventListener('DOMContentLoaded', function () {
      const services = document.querySelectorAll('.services-card');

      services.forEach(service => {
        service.addEventListener('click', function () {
          // Only handle clicks on mobile/tablet
          if (window.innerWidth <= 991) {
            // Remove flipped class from all other services
            services.forEach(s => {
              if (s !== service) {
                s.classList.remove('flipped');
              }
            });

            // Toggle flipped class on clicked service
            this.classList.toggle('flipped');
          }
        });
      });
    });

