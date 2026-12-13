/* ZENVO ACADEMY - public site configuration (safe to be public; real protection = Firestore rules + Firebase Auth).
   NEVER put a Razorpay *Key Secret*, passwords, service-account files or private API keys in this file. */
window.ZV_CONFIG = Object.freeze({
  firebase: {
    apiKey: "AIzaSyCl-uOugWuDZNNyaWm3aoZkdau_zawbms4",
    authDomain: "zenvo-academy-c7f30.firebaseapp.com",
    projectId: "zenvo-academy-c7f30",
    storageBucket: "zenvo-academy-c7f30.firebasestorage.app",
    messagingSenderId: "697170012835",
    appId: "1:697170012835:web:4f81ac771a462da0f22d16",
    measurementId: "G-SCGZ1MMZ9X"
  },
  // SDK versions are tried in this order, so one missing version never breaks the site
  sdkVersions: ["13.5.0", "13.4.0", "12.6.0", "11.10.0"],

  // Firebase App Check (free, blocks bots/scripts from writing to your database).
  // Paste your reCAPTCHA v3 SITE key here after following the guide, otherwise leave "".
  appCheckSiteKey: "",

  razorpay: {
    key: "rzp_live_U9zp5x2nSCUCsQ",   // Key ID only (public). Never the secret.
    // Optional, most tamper-proof: fixed-amount Razorpay Payment Page links (https://rzp.io/... or https://pages.razorpay.com/...)
    // If a link is filled, that plan opens the hosted page instead of the popup. Leave "" to use the popup.
    links: { video: "", live: "" }
  },
  whatsapp: "919345010384"
});
