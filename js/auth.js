(() => {
  const USERS_KEY = "taskmateUsers";
  const CURRENT_KEY = "taskmateCurrentUser";
  const getUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch (_) { return []; } };
  const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const message = (id, text, success = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = "form-message" + (success ? " success" : "");
  };
  const setCurrent = (user) => localStorage.setItem(CURRENT_KEY, JSON.stringify({ name: user.name, studentId: user.studentId || "", email: user.email }));
  document.addEventListener("DOMContentLoaded", () => {
    const registerForm = document.getElementById("registerForm");
    if (registerForm) registerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = document.getElementById("registerName").value.trim();
      const studentId = document.getElementById("registerStudentId").value.trim();
      const email = document.getElementById("registerEmail").value.trim().toLowerCase();
      const password = document.getElementById("registerPassword").value;
      const confirm = document.getElementById("confirmPassword").value;
      const terms = document.getElementById("agreeTerms").checked;
      if (!name || !studentId || !email || !password || !confirm) return message("registerMessage", "Please complete all fields.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return message("registerMessage", "Please enter a valid email address.");
      if (password.length < 8) return message("registerMessage", "Your password must contain at least 8 characters.");
      if (password !== confirm) return message("registerMessage", "Your passwords do not match.");
      if (!terms) return message("registerMessage", "Please tick the agreement checkbox to continue.");
      const users = getUsers();
      if (users.some(user => user.email === email)) return message("registerMessage", "This email is already registered. Please log in.");
      const user = { id: Date.now().toString(), name, studentId, email, password, createdAt: new Date().toISOString() };
      users.push(user); saveUsers(users); setCurrent(user);
      message("registerMessage", "Account created successfully. Opening your dashboard...", true);
      setTimeout(() => { window.location.href = "dashboard.html"; }, 650);
    });
    const loginForm = document.getElementById("loginForm");
    const login = (email, password) => {
      const user = getUsers().find(item => item.email === email.toLowerCase() && item.password === password);
      if (!user) return message("loginMessage", "Email or password is incorrect. Please try again.");
      setCurrent(user); window.location.href = "dashboard.html";
    };
    if (loginForm) loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      if (!email || !password) return message("loginMessage", "Please enter your email and password.");
      login(email, password);
    });
    const demo = document.getElementById("demoLogin");
    if (demo) demo.addEventListener("click", () => {
      let users = getUsers();
      let user = users.find(item => item.email === "demo@taskmate.test");
      if (!user) {
        user = { id: "demo", name: "Demo Student", studentId: "DEMO001", email: "demo@taskmate.test", password: "taskmate123" };
        users.push(user); saveUsers(users);
      }
      setCurrent(user); window.location.href = "dashboard.html";
    });
  });
})();
