/**
 * script.js — Production Login Version
 */

function showToast(message, type = "info", duration = 3500) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove("show"), duration);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ===============================
   LOGIN SUBMIT
================================= */

document
  .getElementById("login-form")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const remember = document.getElementById("remember").checked;

    if (!email || !isValidEmail(email)) {
      showToast("Enter valid email", "error");
      return;
    }

    if (!password) {
      showToast("Enter password", "error");
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });

      if (!res.ok) {
        throw new Error("Invalid credentials");
      }

      const data = await res.json();

      // Store token
      localStorage.setItem("token", data.token);

      showToast("Login successful", "success");

      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1200);
    } catch (err) {
      console.error(err);
      showToast("Invalid email or password", "error");
    }
  });

/* ===============================
   PASSWORD TOGGLE
================================= */

document.getElementById("toggle-pw").addEventListener("click", () => {
  const input = document.getElementById("password");
  input.type = input.type === "password" ? "text" : "password";
});
