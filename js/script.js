
/* =========================================================
   TASKMATE - DASHBOARD JAVASCRIPT
   File: js/script.js
========================================================= */

/* =========================================================
   1. STORAGE AND INITIAL DATA
========================================================= */

const STORAGE_KEY = "taskmateDashboardData";
const THEME_KEY = "taskmateTheme";

function dateOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function createInitialData() {
    return {
        assignments: [
            {
                id: 1,
                title: "Database Management Assignment",
                subject: "Database Management",
                description: "Complete the database design and documentation.",
                dueDate: dateOffset(2),
                priority: "High",
                status: "In Progress"
            },
            {
                id: 2,
                title: "Project Risk Management Review",
                subject: "Project Management",
                description: "Prepare the literature review.",
                dueDate: dateOffset(4),
                priority: "Medium",
                status: "In Progress"
            },
            {
                id: 3,
                title: "Information Organisation Report",
                subject: "Information Management",
                description: "Complete the report and references.",
                dueDate: dateOffset(6),
                priority: "High",
                status: "Not Started"
            },
            {
                id: 4,
                title: "Mobile Application Analysis",
                subject: "Information Technology",
                description: "Analyse the selected mobile applications.",
                dueDate: dateOffset(8),
                priority: "Medium",
                status: "In Progress"
            },
            {
                id: 5,
                title: "Class Presentation Slides",
                subject: "Communication",
                description: "Prepare presentation slides.",
                dueDate: dateOffset(10),
                priority: "Low",
                status: "Completed"
            },
            {
                id: 6,
                title: "Research Proposal",
                subject: "Research Methods",
                description: "Submit the research proposal.",
                dueDate: dateOffset(14),
                priority: "Medium",
                status: "Completed"
            }
        ],

        groups: [
            {
                id: 1,
                name: "Website Development",
                subject: "Web Design",
                description: "Developing a student website project.",
                members: 5,
                progress: 65
            },
            {
                id: 2,
                name: "Research Report",
                subject: "Project Management",
                description: "Working together on a research report.",
                members: 4,
                progress: 40
            }
        ],

        tasks: [
            {
                id: 1,
                title: "Design homepage layout",
                group: "Website Development",
                assignee: "Ayaa",
                status: "Done",
                dueDate: dateOffset(-1)
            },
            {
                id: 2,
                title: "Create registration page",
                group: "Website Development",
                assignee: "Member 2",
                status: "In Progress",
                dueDate: dateOffset(2)
            },
            {
                id: 3,
                title: "Prepare project documentation",
                group: "Research Report",
                assignee: "Member 3",
                status: "To Do",
                dueDate: dateOffset(4)
            },
            {
                id: 4,
                title: "Review website content",
                group: "Website Development",
                assignee: "Member 4",
                status: "To Do",
                dueDate: dateOffset(5)
            }
        ],

        notices: [
            {
                id: 1,
                title: "Upcoming assignment deadline",
                message: "Database Management Assignment is due soon.",
                type: "deadline",
                date: new Date().toISOString(),
                read: false
            },
            {
                id: 2,
                title: "Group project update",
                message: "Your Website Development project is in progress.",
                type: "group",
                date: new Date(Date.now() - 3600000).toISOString(),
                read: false
            },
            {
                id: 3,
                title: "Task completed",
                message: "A team member completed a project task.",
                type: "task",
                date: new Date(Date.now() - 7200000).toISOString(),
                read: false
            }
        ],

        files: [],

        profile: {
            name: "Ayaa",
            email: "student@example.com",
            studentId: "Student ID"
        }
    };
}

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            const parsed = JSON.parse(saved);
            const defaults = createInitialData();

            return {
                ...defaults,
                ...parsed,
                assignments: Array.isArray(parsed.assignments) ? parsed.assignments : defaults.assignments,
                groups: Array.isArray(parsed.groups) ? parsed.groups : defaults.groups,
                tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
                notices: Array.isArray(parsed.notices) ? parsed.notices : defaults.notices,
                files: Array.isArray(parsed.files) ? parsed.files : defaults.files,
                profile: { ...defaults.profile, ...(parsed.profile || {}) }
            };
        }
    } catch (error) {
        console.error("Unable to load TaskMate data:", error);
    }

    return createInitialData();
}

let appData = loadData();

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (error) {
        console.error("Unable to save TaskMate data:", error);
        toast("Storage is full. Some changes may not be saved.");
    }
}


/* =========================================================
   2. GENERAL HELPERS
========================================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function formatDate(dateString) {
    if (!dateString) return "No date";

    const date = new Date(dateString + "T00:00:00");

    if (isNaN(date.getTime())) return "No date";

    return date.toLocaleDateString("en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatShortDate(dateString) {
    if (!dateString) return "";

    const date = new Date(dateString + "T00:00:00");

    if (isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-MY", {
        day: "numeric",
        month: "short"
    });
}

function getDateDifference(dateString) {
    if (!dateString) return 9999;

    const target = new Date(dateString + "T00:00:00");
    const current = new Date();

    current.setHours(0, 0, 0, 0);

    return Math.ceil((target - current) / 86400000);
}

function generateId(collection) {
    if (!collection.length) return 1;

    return Math.max(...collection.map(item => Number(item.id) || 0)) + 1;
}

function getInitials(name) {
    return String(name || "Student")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join("")
        .toUpperCase();
}

function emptyState(message) {
    return `
        <div class="empty-state">
            <div style="font-size:32px;">📂</div>
            <p>${escapeHTML(message)}</p>
        </div>
    `;
}


/* =========================================================
   3. TOAST
========================================================= */

let toastTimeout;

function toast(message) {
    const element = document.getElementById("toast");

    if (!element) {
        console.log(message);
        return;
    }

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        element.classList.remove("show");
    }, 2800);
}


/* =========================================================
   4. NAVIGATION
========================================================= */

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById("page-" + pageName);

    if (!selectedPage) {
        console.warn("Page not found:", pageName);
        return;
    }

    selectedPage.classList.add("active");

    document.querySelectorAll(".nav button[data-page]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    const labels = {
        dashboard: "Dashboard",
        assignments: "My Assignments",
        groups: "Group Projects",
        tasks: "Task Board",
        contributions: "Contribution Tracker",
        calendar: "Calendar",
        files: "File Vault",
        notifications: "Notifications",
        profile: "Profile & Settings"
    };

    setText("crumb", labels[pageName] || "Dashboard");

    const sidebar = document.getElementById("sidebar");
    if (sidebar) sidebar.classList.remove("open");

    const renderers = {
        dashboard: renderDashboard,
        assignments: renderAssignments,
        groups: renderGroups,
        tasks: renderTasks,
        contributions: renderContributions,
        calendar: renderCalendar,
        files: renderFiles,
        notifications: renderNotices,
        profile: renderProfile
    };

    if (renderers[pageName]) renderers[pageName]();
}

function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    if (sidebar) sidebar.classList.toggle("open");
}


/* =========================================================
   5. DARK MODE
========================================================= */

function applyTheme(theme) {
    const isDark = theme === "dark";

    document.body.classList.toggle("darkmode", isDark);

    const toggle = document.getElementById("darkToggle");

    if (toggle) {
        toggle.classList.toggle("on", isDark);
    }

    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
}

function toggleDark() {
    const isDark = document.body.classList.contains("darkmode");
    applyTheme(isDark ? "light" : "dark");
}


/* =========================================================
   6. DASHBOARD
========================================================= */

function renderDashboard() {
    const assignments = appData.assignments;

    const total = assignments.length;
    const completed = assignments.filter(item => item.status === "Completed").length;
    const inProgress = assignments.filter(item => item.status === "In Progress").length;
    const notStarted = assignments.filter(item => item.status === "Not Started").length;

    const upcoming = assignments.filter(item => {
        const difference = getDateDifference(item.dueDate);
        return difference >= 0 && difference <= 7 && item.status !== "Completed";
    }).length;

    const percentage = total ? Math.round((completed / total) * 100) : 0;

    setText("statTotal", String(total).padStart(2, "0"));
    setText("statProgress", String(inProgress).padStart(2, "0"));
    setText("statDone", String(completed).padStart(2, "0"));
    setText("statDue", String(upcoming).padStart(2, "0"));

    setText("progressPercent", percentage + "%");
    setText("legendDone", completed);
    setText("legendProgress", inProgress);
    setText("legendTodo", notStarted);

    const ring = document.querySelector(".ring");

    if (ring) {
        ring.style.background =
            `conic-gradient(var(--primary, #4778df) ${percentage * 3.6}deg, #e8edf5 0deg)`;
    }

    renderDashboardDeadlines();
    renderRecentActivity();
}

function renderDashboardDeadlines() {
    const container = document.getElementById("dashboardDeadlines");
    if (!container) return;

    const upcoming = [...appData.assignments]
        .filter(item => item.status !== "Completed")
        .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
        .slice(0, 4);

    if (!upcoming.length) {
        container.innerHTML = emptyState("No upcoming deadlines. Great work!");
        return;
    }

    container.innerHTML = upcoming.map(item => {
        const difference = getDateDifference(item.dueDate);

        let label = formatShortDate(item.dueDate);

        if (difference === 0) label = "Due today";
        else if (difference === 1) label = "Tomorrow";
        else if (difference < 0) label = "Overdue";

        return `
            <div class="deadline-item">
                <div class="deadline-date">
                    <b>${escapeHTML(label)}</b>
                </div>

                <div class="deadline-info">
                    <b>${escapeHTML(item.title)}</b>
                    <small>${escapeHTML(item.subject)}</small>
                </div>

                <span class="priority ${(item.priority || "low").toLowerCase()}">
                    ${escapeHTML(item.priority)}
                </span>
            </div>
        `;
    }).join("");
}

function renderRecentActivity() {
    const container = document.getElementById("recentActivity");
    if (!container) return;

    const recent = [...appData.notices]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 4);

    if (!recent.length) {
        container.innerHTML = emptyState("No recent activity yet.");
        return;
    }

    container.innerHTML = recent.map(item => `
        <div class="notice-item">
            <div class="notice-icon">✦</div>
            <div class="notice-content">
                <b>${escapeHTML(item.title)}</b>
                <p>${escapeHTML(item.message)}</p>
                <small>${new Date(item.date).toLocaleString()}</small>
            </div>
        </div>
    `).join("");
}


/* =========================================================
   7. ASSIGNMENTS
========================================================= */

function renderAssignments() {
    const container = document.getElementById("assignmentGrid");
    if (!container) return;

    const search = (document.getElementById("assignmentSearch")?.value || "").toLowerCase();
    const status = document.getElementById("statusFilter")?.value || "all";
    const priority = document.getElementById("priorityFilter")?.value || "all";

    const filtered = appData.assignments.filter(item => {
        const matchesSearch =
            (item.title || "").toLowerCase().includes(search) ||
            (item.subject || "").toLowerCase().includes(search);

        const matchesStatus = status === "all" || item.status === status;
        const matchesPriority = priority === "all" || item.priority === priority;

        return matchesSearch && matchesStatus && matchesPriority;
    });

    if (!filtered.length) {
        container.innerHTML = emptyState("No assignments found.");
        return;
    }

    container.innerHTML = filtered.map(item => `
        <div class="card assignment-card">
            <div class="assignment-card-top">
                <span class="pill p-blue">${escapeHTML(item.subject)}</span>
                <span class="priority ${(item.priority || "low").toLowerCase()}">
                    ${escapeHTML(item.priority)}
                </span>
            </div>

            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.description || "No description provided.")}</p>

            <div class="assignment-meta">
                <span>◷ ${formatDate(item.dueDate)}</span>
                <span class="status ${(item.status || "").toLowerCase().replace(" ", "-")}">
                    ${escapeHTML(item.status)}
                </span>
            </div>

            <div class="assignment-actions">
                <button type="button" class="btn secondary"
                    onclick="editItem('assignment', ${Number(item.id)})">Edit</button>

                <button type="button" class="btn danger"
                    onclick="deleteItem('assignment', ${Number(item.id)})">Delete</button>
            </div>
        </div>
    `).join("");
}

function resetFilters() {
    const search = document.getElementById("assignmentSearch");
    const status = document.getElementById("statusFilter");
    const priority = document.getElementById("priorityFilter");

    if (search) search.value = "";
    if (status) status.value = "all";
    if (priority) priority.value = "all";

    renderAssignments();
}


/* =========================================================
   8. GROUP PROJECTS
========================================================= */

function renderGroups() {
    const container = document.getElementById("groupGrid");
    if (!container) return;

    if (!appData.groups.length) {
        container.innerHTML = emptyState("You have not created a group yet.");
        return;
    }

    container.innerHTML = appData.groups.map(group => `
        <div class="card group-card">
            <div class="group-icon">♧</div>
            <h3>${escapeHTML(group.name)}</h3>
            <p>${escapeHTML(group.description || group.subject)}</p>

            <div class="group-meta">
                <span>♧ ${escapeHTML(group.members)} members</span>
                <span>${escapeHTML(group.subject)}</span>
            </div>

            <div class="progress-track">
                <div class="progress-fill"
                    style="width:${Math.min(100, Math.max(0, Number(group.progress) || 0))}%">
                </div>
            </div>

            <small>${Number(group.progress) || 0}% completed</small>

            <div class="assignment-actions">
                <button type="button" class="btn secondary"
                    onclick="editItem('group', ${Number(group.id)})">Edit</button>

                <button type="button" class="btn danger"
                    onclick="deleteItem('group', ${Number(group.id)})">Delete</button>
            </div>
        </div>
    `).join("");
}


/* =========================================================
   9. TASK BOARD
========================================================= */

function renderTasks() {
    const container = document.getElementById("kanban");
    if (!container) return;

    const filter = document.getElementById("taskGroupFilter");
    const selectedGroup = filter?.value || "all";

    const tasks = appData.tasks.filter(task =>
        selectedGroup === "all" || task.group === selectedGroup
    );

    const columns = [
        { name: "To Do", title: "To do" },
        { name: "In Progress", title: "In progress" },
        { name: "Done", title: "Completed" }
    ];

    container.innerHTML = columns.map(column => {
        const columnTasks = tasks.filter(task => task.status === column.name);

        return `
            <div class="kanban-column"
                ondragover="allowDrop(event)"
                ondrop="dropTask(event, '${column.name}')">

                <div class="kanban-head">
                    <b>${column.title}</b>
                    <span>${columnTasks.length}</span>
                </div>

                <div class="kanban-cards">
                    ${columnTasks.map(task => `
                        <div class="kanban-card"
                            draggable="true"
                            ondragstart="dragTask(event, ${Number(task.id)})">

                            <small>${escapeHTML(task.group)}</small>
                            <h4>${escapeHTML(task.title)}</h4>
                            <p>Assigned to: ${escapeHTML(task.assignee)}</p>
                            <small>Due: ${formatShortDate(task.dueDate)}</small>

                            <div class="assignment-actions">
                                <button type="button" class="btn secondary"
                                    onclick="editItem('task', ${Number(task.id)})">Edit</button>

                                <button type="button" class="btn danger"
                                    onclick="deleteItem('task', ${Number(task.id)})">Delete</button>
                            </div>
                        </div>
                    `).join("")}
                </div>
            </div>
        `;
    }).join("");
}

function allowDrop(event) {
    event.preventDefault();
}

function dragTask(event, taskId) {
    event.dataTransfer.setData("text/plain", String(taskId));
}

function dropTask(event, newStatus) {
    event.preventDefault();

    const taskId = Number(event.dataTransfer.getData("text/plain"));
    const task = appData.tasks.find(item => Number(item.id) === taskId);

    if (!task) return;

    task.status = newStatus;

    saveData();
    addNotice("Task status updated", `${task.title} moved to ${newStatus}.`, "task");
    renderAll();

    toast("Task status updated!");
}


/* =========================================================
   10. CONTRIBUTION TRACKER
========================================================= */

function renderContributions() {
    const memberContainer = document.getElementById("memberList");
    const activityContainer = document.getElementById("contribActivity");

    const completedTasks = appData.tasks.filter(task => task.status === "Done");

    setText("contribDone", completedTasks.length);

    const overdue = appData.tasks.filter(task =>
        getDateDifference(task.dueDate) < 0 && task.status !== "Done"
    ).length;

    setText("overdueCount", overdue);

    if (memberContainer) {
        const members = {};

        appData.tasks.forEach(task => {
            const name = task.assignee || "Unassigned";

            if (!members[name]) {
                members[name] = { total: 0, done: 0 };
            }

            members[name].total++;

            if (task.status === "Done") {
                members[name].done++;
            }
        });

        const names = Object.keys(members);

        memberContainer.innerHTML = names.length
            ? names.map(name => {
                const member = members[name];
                const percentage = Math.round((member.done / member.total) * 100);

                return `
                    <div class="member-row">
                        <div class="member-avatar">${escapeHTML(getInitials(name))}</div>

                        <div class="member-info">
                            <b>${escapeHTML(name)}</b>
                            <small>${member.done} of ${member.total} tasks completed</small>
                        </div>

                        <div class="member-progress">
                            <div class="progress-track">
                                <div class="progress-fill" style="width:${percentage}%"></div>
                            </div>
                            <small>${percentage}%</small>
                        </div>
                    </div>
                `;
            }).join("")
            : emptyState("No contribution records yet.");
    }

    if (activityContainer) {
        const recent = [...completedTasks].reverse().slice(0, 5);

        activityContainer.innerHTML = recent.length
            ? recent.map(task => `
                <div class="notice-item">
                    <div class="notice-icon">✓</div>
                    <div class="notice-content">
                        <b>${escapeHTML(task.title)}</b>
                        <p>Completed by ${escapeHTML(task.assignee)}</p>
                    </div>
                </div>
            `).join("")
            : emptyState("No completed tasks yet.");
    }
}

function exportReport() {
    const rows = [
        ["Task", "Project", "Assigned To", "Status", "Due Date"]
    ];

    appData.tasks.forEach(task => {
        rows.push([
            task.title,
            task.group,
            task.assignee,
            task.status,
            task.dueDate
        ]);
    });

    const csv = rows.map(row =>
        row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "taskmate-contribution-report.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    toast("Contribution report exported!");
}


/* =========================================================
   11. CALENDAR
========================================================= */

let calendarDate = new Date();
let selectedDate = dateOffset(0);

function changeMonth(direction) {
    calendarDate.setMonth(calendarDate.getMonth() + direction);
    renderCalendar();
}

function renderCalendar() {
    const grid = document.getElementById("calendarGrid");
    if (!grid) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    setText("monthLabel", calendarDate.toLocaleDateString("en-MY", {
        month: "long",
        year: "numeric"
    }));

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let html = weekdays.map(day => `<div class="cal-weekday">${day}</div>`).join("");

    for (let i = 0; i < firstDay; i++) {
        html += `<div class="cal-day empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const date = [
            year,
            String(month + 1).padStart(2, "0"),
            String(day).padStart(2, "0")
        ].join("-");

        const hasDeadline = appData.assignments.some(item => item.dueDate === date);
        const isToday = date === dateOffset(0);
        const isSelected = date === selectedDate;

        html += `
            <button type="button"
                class="cal-day ${isToday ? "today" : ""} ${isSelected ? "selected" : ""} ${hasDeadline ? "has-event" : ""}"
                onclick="selectCalendarDate('${date}')">
                ${day}
                ${hasDeadline ? '<span class="cal-dot"></span>' : ""}
            </button>
        `;
    }

    grid.innerHTML = html;
    renderSelectedEvents();
}

function selectCalendarDate(date) {
    selectedDate = date;
    renderCalendar();
}

function renderSelectedEvents() {
    const container = document.getElementById("selectedEvents");
    if (!container) return;

    setText("selectedDateTitle", formatDate(selectedDate));

    const events = appData.assignments.filter(item => item.dueDate === selectedDate);

    if (!events.length) {
        container.innerHTML = emptyState("No deadlines for this date.");
        return;
    }

    container.innerHTML = events.map(item => `
        <div class="deadline-item">
            <div class="deadline-info">
                <b>${escapeHTML(item.title)}</b>
                <small>${escapeHTML(item.subject)} · ${escapeHTML(item.status)}</small>
            </div>
        </div>
    `).join("");
}


/* =========================================================
   12. FILE VAULT
========================================================= */

function handleFiles(fileList) {
    const files = Array.from(fileList || []);

    if (!files.length) return;

    files.forEach(file => {
        const fileRecord = {
            id: generateId(appData.files),
            name: file.name,
            size: file.size,
            type: file.type,
            date: new Date().toISOString(),
            data: null
        };

        if (file.size <= 1500000) {
            const reader = new FileReader();

            reader.onload = event => {
                fileRecord.data = event.target.result;
                appData.files.push(fileRecord);
                saveData();
                renderFiles();
            };

            reader.onerror = () => {
                appData.files.push(fileRecord);
                saveData();
                renderFiles();
            };

            reader.readAsDataURL(file);
        } else {
            appData.files.push(fileRecord);
            saveData();
            renderFiles();
        }
    });

    const input = document.getElementById("fileInput");
    if (input) input.value = "";

    toast("File upload processed!");
}

function getFileCategory(file) {
    const type = (file.type || "").toLowerCase();
    const name = (file.name || "").toLowerCase();

    if (type.includes("pdf") || name.endsWith(".pdf")) return "pdf";

    if (type.startsWith("image/") || /\.(png|jpg|jpeg|gif|webp)$/i.test(name)) {
        return "img";
    }

    return "doc";
}

function formatFileSize(bytes) {
    if (!bytes) return "0 KB";

    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + " KB";
    }

    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function renderFiles() {
    const container = document.getElementById("fileList");
    if (!container) return;

    const search = (document.getElementById("fileSearch")?.value || "").toLowerCase();
    const type = document.getElementById("fileType")?.value || "all";

    const filtered = appData.files.filter(file =>
        file.name.toLowerCase().includes(search) &&
        (type === "all" || getFileCategory(file) === type)
    );

    if (!filtered.length) {
        container.innerHTML = emptyState("No files found. Upload your first file!");
        return;
    }

    container.innerHTML = filtered.map(file => `
        <div class="file-row">
            <div class="file-emoji">
                ${getFileCategory(file) === "pdf" ? "📕" :
                  getFileCategory(file) === "img" ? "🖼️" : "📄"}
            </div>

            <div class="file-info">
                <b>${escapeHTML(file.name)}</b>
                <small>${formatFileSize(file.size)} · ${new Date(file.date).toLocaleDateString()}</small>
            </div>

            <div class="file-actions">
                ${file.data ? `
                    <button type="button" class="btn secondary"
                        onclick="downloadFile(${Number(file.id)})">Download</button>
                ` : `<span class="small muted">Details saved only</span>`}

                <button type="button" class="btn danger"
                    onclick="deleteItem('file', ${Number(file.id)})">Delete</button>
            </div>
        </div>
    `).join("");
}

function filterFiles() {
    renderFiles();
}

function downloadFile(id) {
    const file = appData.files.find(item => Number(item.id) === Number(id));

    if (!file || !file.data) {
        toast("The original file is not stored in this browser.");
        return;
    }

    const link = document.createElement("a");
    link.href = file.data;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
}


/* =========================================================
   13. NOTIFICATIONS
========================================================= */

let currentNoticeFilter = "all";

function addNotice(title, message, type) {
    appData.notices.unshift({
        id: generateId(appData.notices),
        title,
        message,
        type,
        date: new Date().toISOString(),
        read: false
    });

    saveData();
    renderRecentActivity();
    updateNotificationCount();
}

function renderNotices() {
    const container = document.getElementById("noticeList");
    if (!container) return;

    const notices = appData.notices.filter(item =>
        currentNoticeFilter === "all" || item.type === currentNoticeFilter
    );

    if (!notices.length) {
        container.innerHTML = emptyState("No notifications in this category.");
        return;
    }

    container.innerHTML = notices.map(item => `
        <div class="notice-item ${item.read ? "read" : "unread"}">
            <div class="notice-icon">
                ${item.type === "deadline" ? "◷" :
                  item.type === "group" ? "♧" : "✓"}
            </div>

            <div class="notice-content">
                <b>${escapeHTML(item.title)}</b>
                <p>${escapeHTML(item.message)}</p>
                <small>${new Date(item.date).toLocaleString()}</small>
            </div>

            <div class="notice-actions">
                ${!item.read ? `
                    <button type="button" class="btn secondary"
                        onclick="markNoticeRead(${Number(item.id)})">Mark read</button>
                ` : ""}
            </div>
        </div>
    `).join("");
}

function filterNotices(type) {
    currentNoticeFilter = type;
    renderNotices();
}

function markNoticeRead(id) {
    const notice = appData.notices.find(item => Number(item.id) === Number(id));
    if (!notice) return;

    notice.read = true;
    saveData();
    renderNotices();
    updateNotificationCount();
}

function markAllRead() {
    appData.notices.forEach(item => {
        item.read = true;
    });

    saveData();
    renderNotices();
    updateNotificationCount();

    toast("All notifications marked as read.");
}

function updateNotificationCount() {
    const count = appData.notices.filter(item => !item.read).length;

    const notificationButton = document.querySelector(
        '.nav button[data-page="notifications"] .count'
    );

    if (notificationButton) {
        notificationButton.textContent = count;
    }
}


/* =========================================================
   14. PROFILE
========================================================= */

function renderProfile() {
    const profile = appData.profile || {};

    setText("profileName", profile.name || "Student");
    setText("profileEmail", profile.email || "No email");
    setText("profileStudentId", profile.studentId || "Student ID");

    const avatar = document.querySelector(".big-avatar");
    if (avatar) avatar.textContent = getInitials(profile.name);

    const topAvatar = document.querySelector(".avatar");
    if (topAvatar) topAvatar.textContent = getInitials(profile.name);
}


/* =========================================================
   15. GLOBAL SEARCH
========================================================= */

function globalFind() {
    const input = document.getElementById("globalSearch");
    if (!input) return;

    const query = input.value.trim().toLowerCase();

    if (!query) {
        toast("Please enter something to search.");
        return;
    }

    const assignmentMatch = appData.assignments.some(item =>
        (item.title || "").toLowerCase().includes(query) ||
        (item.subject || "").toLowerCase().includes(query)
    );

    const groupMatch = appData.groups.some(item =>
        (item.name || "").toLowerCase().includes(query) ||
        (item.subject || "").toLowerCase().includes(query)
    );

    const taskMatch = appData.tasks.some(item =>
        (item.title || "").toLowerCase().includes(query)
    );

    const fileMatch = appData.files.some(item =>
        (item.name || "").toLowerCase().includes(query)
    );

    if (assignmentMatch) {
        showPage("assignments");

        const search = document.getElementById("assignmentSearch");
        if (search) {
            search.value = query;
            renderAssignments();
        }
        return;
    }

    if (groupMatch) {
        showPage("groups");
        toast("Matching group projects found.");
        return;
    }

    if (taskMatch) {
        showPage("tasks");
        toast("Matching tasks found.");
        return;
    }

    if (fileMatch) {
        showPage("files");

        const search = document.getElementById("fileSearch");
        if (search) {
            search.value = query;
            renderFiles();
        }
        return;
    }

    toast("No matching results found.");
}


/* =========================================================
   16. ADD / EDIT MODAL
========================================================= */

let currentModalType = "";
let editingId = null;

function openModal(type, itemId = null) {
    const backdrop = document.getElementById("modalBackdrop");
    const title = document.getElementById("modalTitle");
    const fields = document.getElementById("formFields");

    if (!backdrop || !title || !fields) {
        console.error("Modal elements are missing from index.html.");
        return;
    }

    const collections = {
        assignment: appData.assignments,
        group: appData.groups,
        task: appData.tasks
    };

    if (!collections[type]) {
        toast("This form is not available.");
        return;
    }

    const existing = itemId !== null
        ? collections[type].find(item => Number(item.id) === Number(itemId))
        : null;

    if (itemId !== null && !existing) {
        toast("Item not found.");
        return;
    }

    currentModalType = type;
    editingId = itemId !== null ? Number(itemId) : null;

    const isEditing = Boolean(existing);

    const titles = {
        assignment: isEditing ? "Edit assignment" : "Add assignment",
        group: isEditing ? "Edit group project" : "Create group project",
        task: isEditing ? "Edit task" : "Add task"
    };

    title.textContent = titles[type];

    if (type === "assignment") {
        fields.innerHTML = `
            <div class="field">
                <label>Assignment title</label>
                <input name="title" required
                    value="${escapeHTML(existing?.title || "")}"
                    placeholder="Enter assignment title">
            </div>

            <div class="field">
                <label>Subject</label>
                <input name="subject" required
                    value="${escapeHTML(existing?.subject || "")}"
                    placeholder="Enter subject">
            </div>

            <div class="field">
                <label>Description</label>
                <textarea name="description"
                    placeholder="Describe your assignment">${escapeHTML(existing?.description || "")}</textarea>
            </div>

            <div class="field">
                <label>Due date</label>
                <input type="date" name="dueDate" required
                    value="${escapeHTML(existing?.dueDate || dateOffset(7))}">
            </div>

            <div class="field">
                <label>Priority</label>
                <select name="priority">
                    ${["High", "Medium", "Low"].map(value =>
                        `<option value="${value}" ${existing?.priority === value ? "selected" : ""}>${value}</option>`
                    ).join("")}
                </select>
            </div>

            <div class="field">
                <label>Status</label>
                <select name="status">
                    ${["Not Started", "In Progress", "Completed"].map(value =>
                        `<option value="${value}" ${existing?.status === value ? "selected" : ""}>${value}</option>`
                    ).join("")}
                </select>
            </div>
        `;
    }

    if (type === "group") {
        fields.innerHTML = `
            <div class="field">
                <label>Group name</label>
                <input name="name" required
                    value="${escapeHTML(existing?.name || "")}"
                    placeholder="e.g. Website Development">
            </div>

            <div class="field">
                <label>Subject / Course</label>
                <input name="subject" required
                    value="${escapeHTML(existing?.subject || "")}"
                    placeholder="Enter subject">
            </div>

            <div class="field">
                <label>Project description</label>
                <textarea name="description"
                    placeholder="Describe your project">${escapeHTML(existing?.description || "")}</textarea>
            </div>

            <div class="field">
                <label>Number of members</label>
                <input type="number" name="members" min="1" max="100" required
                    value="${escapeHTML(existing?.members ?? 5)}">
            </div>

            <div class="field">
                <label>Project progress (%)</label>
                <input type="number" name="progress" min="0" max="100"
                    value="${escapeHTML(existing?.progress ?? 0)}">
            </div>
        `;
    }

    if (type === "task") {
        if (!appData.groups.length) {
            fields.innerHTML = `
                <p>Please create a group project before adding a task.</p>
            `;
        } else {
            const groupOptions = appData.groups.map(group => `
                <option value="${escapeHTML(group.name)}"
                    ${existing?.group === group.name ? "selected" : ""}>
                    ${escapeHTML(group.name)}
                </option>
            `).join("");

            fields.innerHTML = `
                <div class="field">
                    <label>Task title</label>
                    <input name="title" required
                        value="${escapeHTML(existing?.title || "")}"
                        placeholder="Enter task title">
                </div>

                <div class="field">
                    <label>Group project</label>
                    <select name="group" required>${groupOptions}</select>
                </div>

                <div class="field">
                    <label>Assigned to</label>
                    <input name="assignee" required
                        value="${escapeHTML(existing?.assignee || "")}"
                        placeholder="Enter member name">
                </div>

                <div class="field">
                    <label>Due date</label>
                    <input type="date" name="dueDate" required
                        value="${escapeHTML(existing?.dueDate || dateOffset(7))}">
                </div>

                <div class="field">
                    <label>Status</label>
                    <select name="status">
                        ${["To Do", "In Progress", "Done"].map(value =>
                            `<option value="${value}" ${existing?.status === value ? "selected" : ""}>${value}</option>`
                        ).join("")}
                    </select>
                </div>
            `;
        }
    }

    backdrop.classList.add("show");
}

function closeModal() {
    const backdrop = document.getElementById("modalBackdrop");

    if (backdrop) backdrop.classList.remove("show");

    currentModalType = "";
    editingId = null;
}

function saveForm(event) {
    event.preventDefault();

    const form = document.getElementById("mainForm");
    if (!form) return;

    if (!form.reportValidity()) return;

    const values = Object.fromEntries(new FormData(form).entries());
    const type = currentModalType;

    const collections = {
        assignment: appData.assignments,
        group: appData.groups,
        task: appData.tasks
    };

    const collection = collections[type];
    if (!collection) return;

    const wasEditing = editingId !== null;

    if (type === "group") {
        values.members = Number(values.members);
        values.progress = Math.min(100, Math.max(0, Number(values.progress) || 0));
    }

    if (wasEditing) {
        const index = collection.findIndex(item => Number(item.id) === Number(editingId));

        if (index !== -1) {
            collection[index] = {
                ...collection[index],
                ...values
            };
        }
    } else {
        collection.push({
            id: generateId(collection),
            ...values
        });

        const noticeType = type === "group" ? "group" : "task";
        const noticeTitle = type === "assignment"
            ? "New assignment added"
            : type === "group"
                ? "New group created"
                : "New task added";

        addNotice(
            noticeTitle,
            values.title || values.name || "A new item was added.",
            noticeType
        );
    }

    saveData();
    closeModal();
    renderAll();

    toast(wasEditing ? "Changes saved successfully!" : "Successfully added!");
}


/* =========================================================
   17. EDIT AND DELETE
========================================================= */

function editItem(type, id) {
    openModal(type, id);
}

function deleteItem(type, id) {
    const collections = {
        assignment: appData.assignments,
        group: appData.groups,
        task: appData.tasks,
        file: appData.files
    };

    const collection = collections[type];
    if (!collection) return;

    const index = collection.findIndex(item => Number(item.id) === Number(id));
    if (index === -1) return;

    if (!confirm("Are you sure you want to delete this item?")) return;

    collection.splice(index, 1);

    saveData();
    renderAll();

    toast("Item deleted successfully.");
}


/* =========================================================
   18. FOCUS ROOM
========================================================= */

let focusInterval = null;
let focusSeconds = 25 * 60;
let focusRunning = false;

function openFocus() {
    let overlay = document.getElementById("focusOverlay");

    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "focusOverlay";
        overlay.className = "modal-backdrop";

        overlay.innerHTML = `
            <div class="modal focus-modal">
                <div class="modal-head">
                    <h2>Focus Room ✨</h2>
                    <button type="button" class="close" onclick="closeFocus()">✕</button>
                </div>

                <div style="text-align:center;padding:25px 10px;">
                    <div style="font-size:48px;">⏳</div>

                    <h1 id="focusTimer" style="font-size:52px;margin:15px 0;">25:00</h1>

                    <p class="muted">Focus on one task at a time.</p>

                    <div style="display:flex;gap:10px;justify-content:center;margin-top:20px;">
                        <button type="button" class="btn primary" onclick="startFocus()">Start</button>
                        <button type="button" class="btn secondary" onclick="pauseFocus()">Pause</button>
                        <button type="button" class="btn secondary" onclick="resetFocus()">Reset</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.addEventListener("click", event => {
            if (event.target === overlay) closeFocus();
        });
    }

    overlay.classList.add("show");
    updateFocusDisplay();
}

function updateFocusDisplay() {
    const timer = document.getElementById("focusTimer");
    if (!timer) return;

    const minutes = Math.floor(focusSeconds / 60);
    const seconds = focusSeconds % 60;

    timer.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function startFocus() {
    if (focusRunning) return;

    focusRunning = true;

    focusInterval = setInterval(() => {
        focusSeconds--;
        updateFocusDisplay();

        if (focusSeconds <= 0) {
            pauseFocus();
            toast("Focus session completed! Well done!");

            focusSeconds = 25 * 60;
            updateFocusDisplay();
        }
    }, 1000);
}

function pauseFocus() {
    clearInterval(focusInterval);
    focusInterval = null;
    focusRunning = false;
}

function resetFocus() {
    pauseFocus();
    focusSeconds = 25 * 60;
    updateFocusDisplay();
}

function closeFocus() {
    pauseFocus();

    const overlay = document.getElementById("focusOverlay");
    if (overlay) overlay.classList.remove("show");
}


/* =========================================================
   19. RENDER EVERYTHING
========================================================= */

function renderAll() {
    renderDashboard();
    renderAssignments();
    renderGroups();
    renderTasks();
    renderContributions();
    renderCalendar();
    renderFiles();
    renderNotices();
    renderProfile();
    updateNotificationCount();
}


/* =========================================================
   20. INITIALISE TASKMATE
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    // Load saved theme.
    applyTheme(localStorage.getItem(THEME_KEY) || "light");

    // Navigation buttons.
    document.querySelectorAll(".nav button[data-page]").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });

    // Initial dashboard content.
    renderAll();

    // Welcome message.
    const currentUser = (() => {
        try {
            return JSON.parse(localStorage.getItem("taskmateCurrentUser"));
        } catch (error) {
            return null;
        }
    })();

    const profile = appData.profile || {};

    const userName = currentUser?.name || profile.name || "Student";

    const welcomeHeading = document.querySelector(".hero h2");

    if (welcomeHeading) {
        welcomeHeading.textContent =
            `Hey, ${userName}! Ready to make progress? ✨`;
    }

    // Today's date.
    const todayLabel = document.getElementById("todayLabel");

    if (todayLabel) {
        todayLabel.textContent = new Date().toLocaleDateString("en-MY", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    // Modal backdrop.
    const backdrop = document.getElementById("modalBackdrop");

    if (backdrop) {
        backdrop.addEventListener("click", event => {
            if (event.target === backdrop) {
                closeModal();
            }
        });
    }

    console.log("TaskMate Dashboard JavaScript loaded successfully.");
});
