
/* =====================================================
   TASKMATE 2.0
   File: js/app.js
   Part 1: Core, Navigation, Assignments, Groups, Tasks
===================================================== */

(() => {
    "use strict";

    /* ================================================
       1. STORAGE AND USER
    ================================================ */

    const CURRENT_USER_KEY = "taskmateCurrentUser";
    const LEGACY_DATA_KEY = "taskmateDashboardData";

    let currentUser = null;

    try {
        currentUser = JSON.parse(
            localStorage.getItem(CURRENT_USER_KEY) || "null"
        );
    } catch (error) {
        currentUser = null;
    }

    if (!currentUser || !currentUser.email) {
        window.location.href = "login.html";
        return;
    }

    const userEmail = currentUser.email.toLowerCase();

    const DATA_KEY = "taskmateData_" +
        userEmail.replace(/[^a-z0-9]/g, "_");

    const today = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    const makeId = () =>
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);

    const escapeHTML = (value) => String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );

    const defaultData = () => ({
        assignments: [],
        groups: [],
        tasks: [],
        contributions: [],
        focusSessions: [],
        files: [],
        notifications: [],
        profile: {
            name: currentUser.name || "Student",
            studentId: currentUser.studentId || "",
            email: currentUser.email || ""
        }
    });

    const loadData = () => {
        try {
            const saved = JSON.parse(
                localStorage.getItem(DATA_KEY) || "null"
            );

            if (saved && typeof saved === "object") {
                const defaults = defaultData();

                return {
                    ...defaults,
                    ...saved,
                    assignments: Array.isArray(saved.assignments)
                        ? saved.assignments : [],
                    groups: Array.isArray(saved.groups)
                        ? saved.groups : [],
                    tasks: Array.isArray(saved.tasks)
                        ? saved.tasks : [],
                    contributions: Array.isArray(saved.contributions)
                        ? saved.contributions : [],
                    focusSessions: Array.isArray(saved.focusSessions)
                        ? saved.focusSessions : [],
                    files: Array.isArray(saved.files)
                        ? saved.files : [],
                    notifications: Array.isArray(saved.notifications)
                        ? saved.notifications : [],
                    profile: {
                        ...defaults.profile,
                        ...(saved.profile || {})
                    }
                };
            }
        } catch (error) {
            console.error("Unable to load TaskMate data:", error);
        }

        const data = defaultData();

        // Import old dashboard data once for this account.
        try {
            const legacy = JSON.parse(
                localStorage.getItem(LEGACY_DATA_KEY) || "null"
            );

            if (legacy && Array.isArray(legacy.assignments)) {
                data.assignments = legacy.assignments.map(item => ({
                    id: item.id || makeId(),
                    title: item.title || "Untitled assignment",
                    subject: item.subject || "General",
                    due: item.due || item.dueDate || today(),
                    status: item.status || "To do",
                    priority: item.priority || "Medium"
                }));
            }
        } catch (error) {
            console.warn("Legacy data could not be imported.");
        }

        return data;
    };

    let data = loadData();

    const saveData = () => {
        try {
            localStorage.setItem(DATA_KEY, JSON.stringify(data));
            return true;
        } catch (error) {
            showToast("Unable to save. Browser storage may be full.");
            console.error("TaskMate save error:", error);
            return false;
        }
    };


    /* ================================================
       2. DOM HELPERS
    ================================================ */

    const $ = (selector, parent = document) =>
        parent.querySelector(selector);

    const $$ = (selector, parent = document) =>
        Array.from(parent.querySelectorAll(selector));

    const byId = id => document.getElementById(id);

    const setText = (id, value) => {
        const element = byId(id);
        if (element) element.textContent = value;
    };

    const formatDate = (dateString) => {
        if (!dateString) return "No date";

        const parts = dateString.split("-").map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
            return "Invalid date";
        }

        return new Date(
            parts[0],
            parts[1] - 1,
            parts[2]
        ).toLocaleDateString("en-MY", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    let toastTimeout;

    function showToast(message) {
        const toast = byId("toast");
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 2800);
    }

    function addNotification(title, message) {
        data.notifications.unshift({
            id: makeId(),
            title,
            message,
            date: new Date().toISOString(),
            read: false
        });

        data.notifications = data.notifications.slice(0, 100);
        saveData();
        renderNotifications();
    }


    /* ================================================
       3. NAVIGATION
    ================================================ */

    function navigateTo(viewName) {
        const target = byId(`view-${viewName}`);

        if (!target) return;

        $$(".view-section").forEach(section => {
            section.classList.toggle(
                "active",
                section === target
            );
        });

        $$(".nav-item[data-view]").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.view === viewName
            );
        });

        const sidebar = byId("sidebar");
        const mobileMenu = byId("mobileMenu");

        if (sidebar) sidebar.classList.remove("open");

        if (mobileMenu) {
            mobileMenu.setAttribute("aria-expanded", "false");
        }

        history.replaceState(null, "", `#${viewName}`);

        if (viewName === "calendar") renderCalendar();
        if (viewName === "focus") renderFocus();
        if (viewName === "profile") renderProfile();
        if (viewName === "notifications") renderNotifications();
    }

    function initNavigation() {
        $$(".nav-item[data-view]").forEach(item => {
            item.addEventListener("click", event => {
                event.preventDefault();
                navigateTo(item.dataset.view);
            });
        });

        $$("[data-goto]").forEach(button => {
            button.addEventListener("click", () => {
                navigateTo(button.dataset.goto);
            });
        });

        const mobileMenu = byId("mobileMenu");
        const sidebar = byId("sidebar");

        if (mobileMenu && sidebar) {
            mobileMenu.addEventListener("click", () => {
                const isOpen = sidebar.classList.toggle("open");

                mobileMenu.setAttribute(
                    "aria-expanded",
                    String(isOpen)
                );
            });
        }

        const initialView = location.hash.replace("#", "");
        const validView = byId(`view-${initialView}`)
            ? initialView : "overview";

        navigateTo(validView);
    }


    /* ================================================
       4. HEADER AND ACCOUNT
    ================================================ */

    function renderHeader() {
        const name = data.profile.name || "Student";
        const initial = name.trim().charAt(0).toUpperCase() || "S";

        setText("welcomeTitle", `Welcome back, ${name.split(" ")[0]}!`);
        setText("profileDisplayName", name);
        setText("profileInitial", initial);
        setText("profileLargeInitial", initial);
        setText("profileNameHeading", name);
        setText("profileEmailDisplay", data.profile.email);

        const date = new Date();

        setText(
            "currentDate",
            date.toLocaleDateString("en-MY", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }).toUpperCase()
        );

        const logoutButton = byId("logoutButton");

        if (logoutButton) {
            logoutButton.addEventListener("click", () => {
                if (confirm("Are you sure you want to log out?")) {
                    localStorage.removeItem(CURRENT_USER_KEY);
                    window.location.href = "login.html";
                }
            });
        }
    }


    /* ================================================
       5. ASSIGNMENT MODAL
    ================================================ */

    const assignmentModal = byId("modalBackdrop");
    const assignmentForm = byId("assignmentForm");

    function openAssignmentModal(assignment = null) {
        if (!assignmentModal || !assignmentForm) return;

        assignmentForm.reset();

        setText(
            "modalTitle",
            assignment ? "Edit assignment" : "Add assignment"
        );

        byId("editAssignmentId").value = assignment?.id || "";
        byId("assignmentTitle").value = assignment?.title || "";
        byId("assignmentSubject").value = assignment?.subject || "";
        byId("assignmentDue").value = assignment?.due || "";
        byId("assignmentStatus").value = assignment?.status || "To do";

        const priority = byId("assignmentPriority");
        if (priority) {
            priority.value = assignment?.priority || "Medium";
        }

        assignmentModal.classList.add("show");
        byId("assignmentTitle").focus();
    }

    function closeAssignmentModal() {
        if (assignmentModal) {
            assignmentModal.classList.remove("show");
        }
    }

    function initAssignmentModal() {
        $$("[data-open-add]").forEach(button => {
            button.addEventListener("click", () => {
                openAssignmentModal();
            });
        });

        ["closeModal", "cancelModal"].forEach(id => {
            const button = byId(id);
            if (button) {
                button.addEventListener("click", closeAssignmentModal);
            }
        });

        if (assignmentModal) {
            assignmentModal.addEventListener("click", event => {
                if (event.target === assignmentModal) {
                    closeAssignmentModal();
                }
            });
        }

        if (assignmentForm) {
            assignmentForm.addEventListener("submit", event => {
                event.preventDefault();

                const id = byId("editAssignmentId").value;
                const title = byId("assignmentTitle").value.trim();
                const subject = byId("assignmentSubject").value.trim();
                const due = byId("assignmentDue").value;
                const status = byId("assignmentStatus").value;
                const priority = byId("assignmentPriority").value;

                if (!title || !subject || !due) {
                    showToast("Please complete all required fields.");
                    return;
                }

                const assignment = {
                    id: id || makeId(),
                    title,
                    subject,
                    due,
                    status,
                    priority
                };

                if (id) {
                    const index = data.assignments.findIndex(
                        item => item.id === id
                    );

                    if (index !== -1) {
                        data.assignments[index] = assignment;
                    }
                } else {
                    data.assignments.push(assignment);

                    addNotification(
                        "New assignment added",
                        `${title} has been added to your assignments.`
                    );
                }

                if (!saveData()) return;

                closeAssignmentModal();
                renderAll();
                showToast(id ? "Assignment updated." : "Assignment added.");
            });
        }
    }


    /* ================================================
       6. ASSIGNMENT RENDERING
    ================================================ */

    function statusClass(status) {
        if (status === "Completed") return "completed";
        if (status === "In progress") return "progress";
        return "todo";
    }

    function priorityClass(priority) {
        return String(priority || "Medium").toLowerCase();
    }

    function assignmentCard(item) {
        return `
            <article class="assignment-card">
                <div class="assignment-card-top">
                    <span class="status-badge ${statusClass(item.status)}">
                        ${escapeHTML(item.status)}
                    </span>
                    <span class="priority-badge ${priorityClass(item.priority)}">
                        ${escapeHTML(item.priority || "Medium")}
                    </span>
                </div>

                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.subject)}</p>

                <div class="assignment-card-bottom">
                    <span>Due: ${escapeHTML(formatDate(item.due))}</span>

                    <div class="assignment-card-actions">
                        <button type="button" data-edit-assignment="${escapeHTML(item.id)}">
                            Edit
                        </button>
                        <button type="button" data-delete-assignment="${escapeHTML(item.id)}">
                            Delete
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    function renderAssignments() {
        const search = (
            byId("assignmentSearch")?.value || ""
        ).trim().toLowerCase();

        const status = byId("statusFilter")?.value || "all";
        const priority = byId("priorityFilter")?.value || "all";

        const filtered = data.assignments.filter(item => {
            const matchesSearch =
                `${item.title} ${item.subject}`.toLowerCase().includes(search);

            const matchesStatus =
                status === "all" || item.status === status;

            const matchesPriority =
                priority === "all" || (item.priority || "Medium") === priority;

            return matchesSearch && matchesStatus && matchesPriority;
        });

        const container = byId("allAssignments");

        if (container) {
            container.innerHTML = filtered.length
                ? filtered.map(assignmentCard).join("")
                : '<p class="empty-state">No assignments found.</p>';
        }

        const recent = byId("recentAssignments");

        if (recent) {
            const latest = [...data.assignments]
                .sort((a, b) => (b.due || "").localeCompare(a.due || ""))
                .slice(0, 4);

            recent.innerHTML = latest.length
                ? latest.map(item => `
                    <div class="assignment-list-item">
                        <div>
                            <h4>${escapeHTML(item.title)}</h4>
                            <p>${escapeHTML(item.subject)} · ${escapeHTML(formatDate(item.due))}</p>
                        </div>
                        <span class="status-badge ${statusClass(item.status)}">
                            ${escapeHTML(item.status)}
                        </span>
                    </div>
                `).join("")
                : '<p class="empty-state">Your assignments will appear here.</p>';
        }

        const total = data.assignments.length;
        const completed = data.assignments.filter(
            item => item.status === "Completed"
        ).length;

        const progress = data.assignments.filter(
            item => item.status === "In progress"
        ).length;

        const upcoming = data.assignments.filter(
            item => item.status !== "Completed" && item.due >= today()
        ).length;

        const percentage = total
            ? Math.round((completed / total) * 100)
            : 0;

        setText("statTotal", total);
        setText("statProgress", progress);
        setText("statDone", completed);
        setText("statDue", upcoming);
        setText("completionPercent", `${percentage}%`);

        const ring = byId("completionRing");

        if (ring) {
            ring.style.background =
                `conic-gradient(#526F91 ${percentage * 3.6}deg, #E7ECF4 0deg)`;
        }

        setText(
            "completionCaption",
            total
                ? `${completed} of ${total} assignments completed.`
                : "Add your first assignment to get started."
        );

        renderUpcomingDeadlines();
        renderFocusAssignmentOptions();
    }

    function renderUpcomingDeadlines() {
        const container = byId("upcomingDeadlines");
        if (!container) return;

        const upcoming = data.assignments
            .filter(item => item.status !== "Completed" && item.due >= today())
            .sort((a, b) => a.due.localeCompare(b.due))
            .slice(0, 4);

        container.innerHTML = upcoming.length
            ? upcoming.map(item => `
                <div class="assignment-list-item">
                    <div>
                        <h4>${escapeHTML(item.title)}</h4>
                        <p>${escapeHTML(item.subject)}</p>
                    </div>
                    <span>${escapeHTML(formatDate(item.due))}</span>
                </div>
            `).join("")
            : '<p class="empty-state">No upcoming deadlines.</p>';
    }

    function initAssignmentFilters() {
        ["assignmentSearch", "statusFilter", "priorityFilter"].forEach(id => {
            const element = byId(id);
            if (!element) return;

            element.addEventListener(
                id === "assignmentSearch" ? "input" : "change",
                renderAssignments
            );
        });

        document.addEventListener("click", event => {
            const editButton = event.target.closest("[data-edit-assignment]");
            const deleteButton = event.target.closest("[data-delete-assignment]");

            if (editButton) {
                const item = data.assignments.find(
                    assignment => assignment.id === editButton.dataset.editAssignment
                );

                if (item) openAssignmentModal(item);
            }

            if (deleteButton) {
                const id = deleteButton.dataset.deleteAssignment;
                const item = data.assignments.find(
                    assignment => assignment.id === id
                );

                if (!item) return;

                if (confirm(`Delete "${item.title}"?`)) {
                    data.assignments = data.assignments.filter(
                        assignment => assignment.id !== id
                    );

                    saveData();
                    renderAll();
                    showToast("Assignment deleted.");
                }
            }
        });
    }


    /* ================================================
       7. GENERAL MODAL
    ================================================ */

    const generalBackdrop = byId("generalModalBackdrop");
    const generalForm = byId("generalForm");

    let generalSubmitHandler = null;

    function openGeneralModal(title, fields, submitHandler) {
        if (!generalBackdrop || !generalForm) return;

        setText("generalModalTitle", title);

        const fieldContainer = byId("generalFormFields");

        fieldContainer.innerHTML = fields.map(field => {
            const label = escapeHTML(field.label);
            const id = escapeHTML(field.id);
            const required = field.required === false ? "" : "required";

            if (field.type === "select") {
                return `
                    <label for="${id}">${label}</label>
                    <select id="${id}" ${required}>
                        ${field.options.map(option => `
                            <option value="${escapeHTML(option.value)}">
                                ${escapeHTML(option.label)}
                            </option>
                        `).join("")}
                    </select>
                `;
            }

            if (field.type === "textarea") {
                return `
                    <label for="${id}">${label}</label>
                    <textarea id="${id}" placeholder="${escapeHTML(field.placeholder || "")}"
                        ${required}></textarea>
                `;
            }

            return `
                <label for="${id}">${label}</label>
                <input id="${id}" type="${escapeHTML(field.type || "text")}"
                    placeholder="${escapeHTML(field.placeholder || "")}"
                    ${field.maxlength ? `maxlength="${Number(field.maxlength)}"` : ""}
                    ${required}>
            `;
        }).join("");

        generalSubmitHandler = submitHandler;
        generalBackdrop.classList.add("show");

        const firstInput = $("input, select, textarea", fieldContainer);
        if (firstInput) firstInput.focus();
    }

    function closeGeneralModal() {
        if (generalBackdrop) {
            generalBackdrop.classList.remove("show");
        }

        if (generalForm) generalForm.reset();

        generalSubmitHandler = null;
    }

    function initGeneralModal() {
        ["closeGeneralModal", "cancelGeneralModal"].forEach(id => {
            const button = byId(id);
            if (button) {
                button.addEventListener("click", closeGeneralModal);
            }
        });

        if (generalBackdrop) {
            generalBackdrop.addEventListener("click", event => {
                if (event.target === generalBackdrop) {
                    closeGeneralModal();
                }
            });
        }

        if (generalForm) {
            generalForm.addEventListener("submit", event => {
                event.preventDefault();

                if (typeof generalSubmitHandler === "function") {
                    const fields = $$("#generalFormFields input, #generalFormFields select, #generalFormFields textarea");

                    const values = {};

                    fields.forEach(field => {
                        values[field.id] = field.value.trim();
                    });

                    const result = generalSubmitHandler(values);

                    if (result !== false) {
                        closeGeneralModal();
                    }
                }
            });
        }
    }


    /* ================================================
       8. GROUP WORKSPACE
    ================================================ */

    function renderGroups() {
        const container = byId("groupCards");
        if (!container) return;

        setText("groupCount", `${data.groups.length} groups`);

        container.innerHTML = data.groups.length
            ? data.groups.map(group => `
                <article class="group-card">
                    <h3>${escapeHTML(group.name)}</h3>
                    <p>${escapeHTML(group.description || "Group workspace")}</p>

                    <div class="group-card-meta">
                        <span>Code: <strong>${escapeHTML(group.code)}</strong></span>
                        <span>${group.members.length} member(s)</span>
                    </div>

                    <div class="group-card-actions">
                        <button type="button" data-group-members="${escapeHTML(group.id)}">
                            Members
                        </button>
                        <button type="button" data-group-copy="${escapeHTML(group.id)}">
                            Copy code
                        </button>
                        <button type="button" data-group-delete="${escapeHTML(group.id)}">
                            Delete
                        </button>
                    </div>
                </article>
            `).join("")
            : '<p class="empty-state">You have not created or joined any groups yet.</p>';

        renderGroupFilters();
    }

    function initGroups() {
        const addButton = byId("addGroupButton");

        if (addButton) {
            addButton.addEventListener("click", () => {
                openGeneralModal("Create a group", [
                    {
                        id: "newGroupName",
                        label: "Group name",
                        placeholder: "e.g. IMS560 Project Team",
                        maxlength: 60
                    },
                    {
                        id: "newGroupDescription",
                        label: "Description",
                        placeholder: "What is this group about?",
                        required: false,
                        maxlength: 150
                    }
                ], values => {
                    const group = {
                        id: makeId(),
                        name: values.newGroupName,
                        description: values.newGroupDescription,
                        code: Math.random().toString(36).slice(2, 8).toUpperCase(),
                        members: [{
                            name: data.profile.name,
                            email: userEmail,
                            role: "Leader"
                        }],
                        createdAt: today()
                    };

                    data.groups.push(group);
                    saveData();
                    renderGroups();
                    renderTaskBoard();
                    addNotification("Group created", `${group.name} was created.`);
                    showToast("Group created successfully.");
                });
            });
        }

        const joinForm = byId("joinGroupForm");

        if (joinForm) {
            joinForm.addEventListener("submit", event => {
                event.preventDefault();

                const code = byId("groupJoinCode").value.trim().toUpperCase();

                if (!code) return;

                const group = data.groups.find(
                    item => item.code.toUpperCase() === code
                );

                if (group) {
                    showToast("You are already a member of this group.");
                    return;
                }

                showToast("Group code not found in this browser.");
            });
        }

        document.addEventListener("click", async event => {
            const membersButton = event.target.closest("[data-group-members]");
            const copyButton = event.target.closest("[data-group-copy]");
            const deleteButton = event.target.closest("[data-group-delete]");

            if (membersButton) {
                const group = data.groups.find(
                    item => item.id === membersButton.dataset.groupMembers
                );

                if (group) {
                    const memberText = group.members
                        .map(member => `${member.name} (${member.role})`)
                        .join("\n");

                    alert(`Members of ${group.name}:\n\n${memberText}`);
                }
            }

            if (copyButton) {
                const group = data.groups.find(
                    item => item.id === copyButton.dataset.groupCopy
                );

                if (group) {
                    try {
                        await navigator.clipboard.writeText(group.code);
                        showToast("Group code copied.");
                    } catch (error) {
                        prompt("Copy this group code:", group.code);
                    }
                }
            }

            if (deleteButton) {
                const group = data.groups.find(
                    item => item.id === deleteButton.dataset.groupDelete
                );

                if (!group) return;

                if (confirm(`Delete group "${group.name}"?`)) {
                    data.groups = data.groups.filter(
                        item => item.id !== group.id
                    );

                    data.tasks = data.tasks.filter(
                        task => task.groupId !== group.id
                    );

                    data.contributions = data.contributions.filter(
                        item => item.groupId !== group.id
                    );

                    saveData();
                    renderAll();
                    showToast("Group deleted.");
                }
            }
        });
    }


    /* ================================================
       9. GROUP FILTER OPTIONS
    ================================================ */

    function renderGroupFilters() {
        [
            "boardGroupFilter",
            "contributionGroupFilter"
        ].forEach(id => {
            const select = byId(id);
            if (!select) return;

            const previous = select.value;

            const firstLabel = id === "boardGroupFilter"
                ? "All groups" : "All groups";

            select.innerHTML =
                `<option value="all">${firstLabel}</option>` +
                data.groups.map(group => `
                    <option value="${escapeHTML(group.id)}">
                        ${escapeHTML(group.name)}
                    </option>
                `).join("");

            if ([...select.options].some(option => option.value === previous)) {
                select.value = previous;
            }
        });
    }


    /* ================================================
       10. TASK BOARD
    ================================================ */

    function renderTaskBoard() {
        const groupFilter = byId("boardGroupFilter")?.value || "all";
        const assignmentFilter = byId("boardAssignmentFilter")?.value || "all";

        const assignmentSelect = byId("boardAssignmentFilter");

        if (assignmentSelect) {
            const previous = assignmentSelect.value;

            assignmentSelect.innerHTML =
                '<option value="all">All assignments</option>' +
                data.assignments.map(item => `
                    <option value="${escapeHTML(item.id)}">
                        ${escapeHTML(item.title)}
                    </option>
                `).join("");

            if ([...assignmentSelect.options].some(
                option => option.value === previous
            )) {
                assignmentSelect.value = previous;
            }
        }

        const filtered = data.tasks.filter(task => {
            const matchesGroup =
                groupFilter === "all" || task.groupId === groupFilter;

            const matchesAssignment =
                assignmentFilter === "all" ||
                task.assignmentId === assignmentFilter;

            return matchesGroup && matchesAssignment;
        });

        const columns = [
            { status: "To do", id: "todoTaskList", count: "todoTaskCount" },
            { status: "In progress", id: "progressTaskList", count: "progressTaskCount" },
            { status: "Completed", id: "completedTaskList", count: "completedTaskCount" }
        ];

        columns.forEach(column => {
            const list = byId(column.id);
            const items = filtered.filter(
                task => task.status === column.status
            );

            setText(column.count, items.length);

            if (list) {
                list.innerHTML = items.length
                    ? items.map(task => {
                        const group = data.groups.find(
                            item => item.id === task.groupId
                        );

                        return `
                            <article class="board-task-card">
                                <h4>${escapeHTML(task.title)}</h4>
                                <p>${escapeHTML(task.assignee)}</p>
                                <p>${escapeHTML(group?.name || "No group")}</p>

                                <select data-task-status="${escapeHTML(task.id)}"
                                    aria-label="Change task status">
                                    <option value="To do" ${task.status === "To do" ? "selected" : ""}>To do</option>
                                    <option value="In progress" ${task.status === "In progress" ? "selected" : ""}>In progress</option>
                                    <option value="Completed" ${task.status === "Completed" ? "selected" : ""}>Completed</option>
                                </select>

                                <button type="button" data-task-delete="${escapeHTML(task.id)}">
                                    Delete task
                                </button>
                            </article>
                        `;
                    }).join("")
                    : '<p class="empty-state">No tasks yet.</p>';
            }
        });
    }

    function initTaskBoard() {
        const addButton = byId("addBoardTaskButton");

        if (addButton) {
            addButton.addEventListener("click", () => {
                if (!data.groups.length) {
                    showToast("Create a group before adding a group task.");
                    return;
                }

                openGeneralModal("Add a group task", [
                    {
                        id: "boardTaskTitle",
                        label: "Task title",
                        placeholder: "e.g. Prepare presentation slides"
                    },
                    {
                        id: "boardTaskGroup",
                        label: "Group",
                        type: "select",
                        options: data.groups.map(group => ({
                            value: group.id,
                            label: group.name
                        }))
                    },
                    {
                        id: "boardTaskAssignment",
                        label: "Related assignment",
                        type: "select",
                        required: false,
                        options: [
                            { value: "", label: "No assignment linked" },
                            ...data.assignments.map(item => ({
                                value: item.id,
                                label: item.title
                            }))
                        ]
                    },
                    {
                        id: "boardTaskAssignee",
                        label: "Assigned to",
                        placeholder: "Member name"
                    },
                    {
                        id: "boardTaskDue",
                        label: "Due date",
                        type: "date"
                    }
                ], values => {
                    const group = data.groups.find(
                        item => item.id === values.boardTaskGroup
                    );

                    if (!group) {
                        showToast("Please select a valid group.");
                        return false;
                    }

                    data.tasks.push({
                        id: makeId(),
                        title: values.boardTaskTitle,
                        groupId: group.id,
                        assignmentId: values.boardTaskAssignment,
                        assignee: values.boardTaskAssignee,
                        due: values.boardTaskDue,
                        status: "To do",
                        createdAt: today()
                    });

                    saveData();
                    renderTaskBoard();
                    addNotification(
                        "New group task",
                        `${values.boardTaskTitle} was added.`
                    );
                    showToast("Task added successfully.");
                });
            });
        }

        ["boardGroupFilter", "boardAssignmentFilter"].forEach(id => {
            const select = byId(id);
            if (select) {
                select.addEventListener("change", renderTaskBoard);
            }
        });

        document.addEventListener("change", event => {
            const select = event.target.closest("[data-task-status]");
            if (!select) return;

            const task = data.tasks.find(
                item => item.id === select.dataset.taskStatus
            );

            if (!task) return;

            task.status = select.value;
            saveData();
            renderTaskBoard();
            showToast("Task status updated.");
        });

        document.addEventListener("click", event => {
            const button = event.target.closest("[data-task-delete]");
            if (!button) return;

            const id = button.dataset.taskDelete;

            if (confirm("Delete this task?")) {
                data.tasks = data.tasks.filter(item => item.id !== id);
                saveData();
                renderTaskBoard();
                showToast("Task deleted.");
            }
        });
    }

/* =====================================================
   TASKMATE 2.0
   Part 2: Calendar, Contributions, Timer, Files,
   Notifications, Profile and Initialization
===================================================== */


/* ================================================
   11. CALENDAR
================================================ */

let calendarDate = new Date();
let selectedCalendarDate = today();

function renderCalendar() {
    const grid = byId("calendarGrid");
    if (!grid) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPreviousMonth = new Date(year, month, 0).getDate();

    setText(
        "calendarMonth",
        calendarDate.toLocaleDateString("en-MY", {
            month: "long",
            year: "numeric"
        })
    );

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let html = weekdays.map(day => `
        <div class="calendar-day-heading">${day}</div>
    `).join("");

    for (let i = 0; i < 42; i++) {
        let date;
        let isCurrentMonth = true;

        if (i < firstDay) {
            date = new Date(
                year,
                month - 1,
                daysInPreviousMonth - firstDay + i + 1
            );
            isCurrentMonth = false;
        } else if (i >= firstDay + daysInMonth) {
            date = new Date(
                year,
                month + 1,
                i - firstDay - daysInMonth + 1
            );
            isCurrentMonth = false;
        } else {
            date = new Date(year, month, i - firstDay + 1);
        }

        const dateISO = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

        const hasEvent = data.assignments.some(
            item => item.due === dateISO
        );

        const classes = [
            "calendar-date",
            !isCurrentMonth ? "muted" : "",
            dateISO === today() ? "today" : "",
            dateISO === selectedCalendarDate ? "selected" : "",
            hasEvent ? "has-event" : ""
        ].filter(Boolean).join(" ");

        html += `
            <button type="button" class="${classes}"
                data-calendar-date="${dateISO}"
                aria-label="${escapeHTML(formatDate(dateISO))}">
                ${date.getDate()}
            </button>
        `;
    }

    grid.innerHTML = html;

    renderCalendarEvents();
}

function renderCalendarEvents() {
    const container = byId("calendarEvents");
    if (!container) return;

    const events = data.assignments.filter(
        item => item.due === selectedCalendarDate
    );

    container.innerHTML = `
        <h4>${escapeHTML(formatDate(selectedCalendarDate))}</h4>
        ${
            events.length
                ? events.map(item => `
                    <div class="assignment-list-item">
                        <div>
                            <h4>${escapeHTML(item.title)}</h4>
                            <p>${escapeHTML(item.subject)}</p>
                        </div>
                        <span class="status-badge ${statusClass(item.status)}">
                            ${escapeHTML(item.status)}
                        </span>
                    </div>
                `).join("")
                : '<p>No assignment deadlines on this date.</p>'
        }
    `;
}

function initCalendar() {
    const previous = byId("prevMonth");
    const next = byId("nextMonth");

    if (previous) {
        previous.addEventListener("click", () => {
            calendarDate.setMonth(calendarDate.getMonth() - 1);
            renderCalendar();
        });
    }

    if (next) {
        next.addEventListener("click", () => {
            calendarDate.setMonth(calendarDate.getMonth() + 1);
            renderCalendar();
        });
    }

    const grid = byId("calendarGrid");

    if (grid) {
        grid.addEventListener("click", event => {
            const button = event.target.closest("[data-calendar-date]");
            if (!button) return;

            selectedCalendarDate = button.dataset.calendarDate;

            const parts = selectedCalendarDate.split("-").map(Number);
            calendarDate = new Date(parts[0], parts[1] - 1, 1);

            renderCalendar();
        });
    }

    renderCalendar();
}


/* ================================================
   12. CONTRIBUTION TRACKER
================================================ */

function renderContributions() {
    const tbody = byId("contributionRows");
    if (!tbody) return;

    const filter = byId("contributionGroupFilter")?.value || "all";

    const records = data.contributions.filter(item =>
        filter === "all" || item.groupId === filter
    );

    const completed = data.contributions.filter(
        item => item.status === "Completed"
    ).length;

    setText("totalContributions", data.contributions.length);
    setText("completedContributions", completed);
    setText(
        "pendingContributions",
        data.contributions.length - completed
    );

    tbody.innerHTML = records.length
        ? records.map(item => {
            const group = data.groups.find(
                groupItem => groupItem.id === item.groupId
            );

            return `
                <tr>
                    <td>${escapeHTML(item.member)}</td>
                    <td>${escapeHTML(item.description)}</td>
                    <td>${escapeHTML(group?.name || "Unknown group")}</td>
                    <td>${escapeHTML(formatDate(item.date))}</td>
                    <td>
                        <span class="status-badge ${statusClass(item.status)}">
                            ${escapeHTML(item.status)}
                        </span>
                    </td>
                    <td>
                        <button type="button"
                            data-delete-contribution="${escapeHTML(item.id)}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("")
        : '<tr><td colspan="6">No contribution records yet.</td></tr>';
}

function initContributions() {
    const addButton = byId("addContributionButton");

    if (addButton) {
        addButton.addEventListener("click", () => {
            if (!data.groups.length) {
                showToast("Create a group before recording contributions.");
                return;
            }

            openGeneralModal("Add contribution", [
                {
                    id: "contributionMember",
                    label: "Member name",
                    placeholder: "Enter member name"
                },
                {
                    id: "contributionDescription",
                    label: "Task / contribution",
                    placeholder: "Describe the work completed"
                },
                {
                    id: "contributionGroup",
                    label: "Group",
                    type: "select",
                    options: data.groups.map(group => ({
                        value: group.id,
                        label: group.name
                    }))
                },
                {
                    id: "contributionDate",
                    label: "Date",
                    type: "date"
                },
                {
                    id: "contributionStatus",
                    label: "Status",
                    type: "select",
                    options: [
                        { value: "To do", label: "To do" },
                        { value: "In progress", label: "In progress" },
                        { value: "Completed", label: "Completed" }
                    ]
                }
            ], values => {
                data.contributions.push({
                    id: makeId(),
                    member: values.contributionMember,
                    description: values.contributionDescription,
                    groupId: values.contributionGroup,
                    date: values.contributionDate,
                    status: values.contributionStatus
                });

                saveData();
                renderContributions();

                addNotification(
                    "Contribution recorded",
                    `${values.contributionMember}'s contribution was recorded.`
                );

                showToast("Contribution added.");
            });

            byId("contributionDate").value = today();
        });
    }

    const filter = byId("contributionGroupFilter");

    if (filter) {
        filter.addEventListener("change", renderContributions);
    }

    document.addEventListener("click", event => {
        const button = event.target.closest("[data-delete-contribution]");
        if (!button) return;

        const id = button.dataset.deleteContribution;

        if (confirm("Delete this contribution record?")) {
            data.contributions = data.contributions.filter(
                item => item.id !== id
            );

            saveData();
            renderContributions();
            showToast("Contribution deleted.");
        }
    });
}


/* ================================================
   13. FOCUS TIMER
================================================ */

let timerInterval = null;
let timerRemaining = 25 * 60;
let timerMode = "focus";
let timerRunning = false;

function getTimerDuration(mode) {
    if (mode === "short") {
        return Number(byId("shortBreakDuration")?.value || 5) * 60;
    }

    if (mode === "long") {
        return Number(byId("longBreakDuration")?.value || 15) * 60;
    }

    return Number(byId("focusDuration")?.value || 25) * 60;
}

function formatTimer(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function updateTimerDisplay() {
    setText("timerDisplay", formatTimer(timerRemaining));

    const labels = {
        focus: "Focus session",
        short: "Short break",
        long: "Long break"
    };

    setText("timerModeLabel", labels[timerMode]);

    const button = byId("startTimerButton");

    if (button) {
        button.textContent = timerRunning ? "Pause" : "Start";
    }

    const circle = byId("timerCircle");

    if (circle) {
        const total = getTimerDuration(timerMode);
        const progress = total > 0
            ? ((total - timerRemaining) / total) * 360
            : 0;

        circle.style.background =
            `conic-gradient(#526F91 ${progress}deg, #E7ECF4 ${progress}deg)`;
    }
}

function selectTimerMode(mode) {
    if (!["focus", "short", "long"].includes(mode)) return;

    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;
    timerMode = mode;
    timerRemaining = getTimerDuration(mode);

    $$(".focus-mode").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.focusMode === mode
        );
    });

    updateTimerDisplay();
}

function completeFocusSession() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;

    if (timerMode === "focus") {
        const assignmentId = byId("focusAssignment")?.value || "";
        const assignment = data.assignments.find(
            item => item.id === assignmentId
        );

        data.focusSessions.unshift({
            id: makeId(),
            minutes: Math.round(getTimerDuration("focus") / 60),
            assignmentId,
            assignmentTitle: assignment?.title || "General study",
            date: today(),
            completedAt: new Date().toISOString()
        });

        saveData();

        addNotification(
            "Focus session completed",
            "Well done! You completed a focus session."
        );

        showToast("Focus session completed. Well done!");
        renderFocus();
    } else {
        showToast("Break completed. Ready for another session?");
    }

    timerRemaining = 0;
    updateTimerDisplay();
}

function startTimer() {
    if (timerRunning) {
        clearInterval(timerInterval);
        timerInterval = null;
        timerRunning = false;
        updateTimerDisplay();
        return;
    }

    if (timerRemaining <= 0) {
        timerRemaining = getTimerDuration(timerMode);
    }

    timerRunning = true;
    updateTimerDisplay();

    timerInterval = setInterval(() => {
        timerRemaining--;

        if (timerRemaining <= 0) {
            completeFocusSession();
            return;
        }

        updateTimerDisplay();
    }, 1000);
}

function renderFocusAssignmentOptions() {
    const select = byId("focusAssignment");
    if (!select) return;

    const previous = select.value;

    select.innerHTML =
        '<option value="">No assignment selected</option>' +
        data.assignments.map(item => `
            <option value="${escapeHTML(item.id)}">
                ${escapeHTML(item.title)}
            </option>
        `).join("");

    if ([...select.options].some(option => option.value === previous)) {
        select.value = previous;
    }
}

function renderFocus() {
    const sessions = data.focusSessions || [];
    const todaySessions = sessions.filter(
        item => item.date === today()
    );

    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - 6);

    const weeklySessions = sessions.filter(item => {
        const parts = item.date.split("-").map(Number);
        const sessionDate = new Date(parts[0], parts[1] - 1, parts[2]);
        return sessionDate >= weekStart;
    });

    const todayMinutes = todaySessions.reduce(
        (sum, item) => sum + Number(item.minutes || 0), 0
    );

    const weeklyMinutes = weeklySessions.reduce(
        (sum, item) => sum + Number(item.minutes || 0), 0
    );

    setText("focusTodayMinutes", `${todayMinutes} min`);
    setText("focusTodayTotal", `${todayMinutes} min`);
    setText("focusTodaySessions", todaySessions.length);
    setText("focusWeeklyTotal", `${weeklyMinutes} min`);
    setText(
        "focusSessionCount",
        `${todaySessions.length} focus sessions completed`
    );

    const history = byId("focusHistory");

    if (history) {
        history.innerHTML = sessions.length
            ? sessions.slice(0, 8).map(session => `
                <div class="focus-history-item">
                    <span>${escapeHTML(session.assignmentTitle)}</span>
                    <strong>${Number(session.minutes)} min</strong>
                </div>
            `).join("")
            : '<p class="empty-state">Your completed sessions will appear here.</p>';
    }

    renderFocusAssignmentOptions();
    updateTimerDisplay();
}

function initFocusTimer() {
    $$(".focus-mode").forEach(button => {
        button.addEventListener("click", () => {
            selectTimerMode(button.dataset.focusMode);
        });
    });

    const startButton = byId("startTimerButton");

    if (startButton) {
        startButton.addEventListener("click", startTimer);
    }

    const resetButton = byId("resetTimerButton");

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            clearInterval(timerInterval);
            timerInterval = null;
            timerRunning = false;
            timerRemaining = getTimerDuration(timerMode);
            updateTimerDisplay();
        });
    }

    [
        "focusDuration",
        "shortBreakDuration",
        "longBreakDuration"
    ].forEach(id => {
        const input = byId(id);

        if (input) {
            input.addEventListener("change", () => {
                const value = Number(input.value);

                if (!Number.isFinite(value) || value < 1 || value > 120) {
                    input.value = id === "focusDuration" ? 25 :
                        id === "shortBreakDuration" ? 5 : 15;
                }

                if (!timerRunning) {
                    timerRemaining = getTimerDuration(timerMode);
                    updateTimerDisplay();
                }
            });
        }
    });

    selectTimerMode("focus");
    renderFocus();
}



/* ================================================
   14. FILE VAULT
================================================ */

function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderFiles() {
    const container = byId("fileList");
    if (!container) return;

    setText("fileCount", `${data.files.length} files`);

    container.innerHTML = data.files.length
        ? data.files.map(file => `
            <article class="file-item">
                <div class="file-item-icon">▱</div>

                <div class="file-item-info">
                    <strong title="${escapeHTML(file.name)}">
                        ${escapeHTML(file.name)}
                    </strong>

                    <span>${escapeHTML(formatFileSize(file.size))}</span>
                </div>

                <div class="file-item-actions">
                    <button
                        type="button"
                        data-file-download="${escapeHTML(file.id)}">
                        Download
                    </button>

                    <button
                        type="button"
                        data-file-delete="${escapeHTML(file.id)}">
                        Delete
                    </button>
                </div>
            </article>
        `).join("")
        : '<p class="empty-state">No files uploaded yet.</p>';
}

function initFiles() {
    const input = byId("fileInput");

    // Upload file
    if (input) {
        input.addEventListener("change", () => {
            const file = input.files?.[0];
            if (!file) return;

            const maximumSize = 1024 * 1024;

            if (file.size > maximumSize) {
                showToast("Please choose a file smaller than 1 MB.");
                input.value = "";
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                const newFile = {
                    id: makeId(),
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    content: reader.result,
                    uploadedAt: new Date().toISOString()
                };

                data.files.push(newFile);

                if (saveData()) {
                    renderFiles();
                    showToast("File added to your vault.");
                } else {
                    data.files = data.files.filter(
                        item => item.id !== newFile.id
                    );
                }

                input.value = "";
            };

            reader.onerror = () => {
                showToast("Unable to read this file.");
                input.value = "";
            };

            reader.readAsDataURL(file);
        });
    }

    // Download and delete files
    document.addEventListener("click", event => {
        const downloadButton = event.target.closest(
            "[data-file-download]"
        );

        const deleteButton = event.target.closest(
            "[data-file-delete]"
        );

        // Download
        if (downloadButton) {
            const fileId = downloadButton.dataset.fileDownload;

            const file = data.files.find(
                item => item.id === fileId
            );

            if (!file || !file.content) {
                showToast("File unavailable. Please upload it again.");
                return;
            }

            try {
                const link = document.createElement("a");

                link.href = file.content;
                link.download = file.name || "taskmate-file";
                link.style.display = "none";

                document.body.appendChild(link);
                link.click();
                link.remove();

                showToast("File download started.");
            } catch (error) {
                console.error("File download error:", error);
                showToast("Unable to download this file.");
            }

            return;
        }

        // Delete
        if (deleteButton) {
            const fileId = deleteButton.dataset.fileDelete;

            const file = data.files.find(
                item => item.id === fileId
            );

            if (!file) return;

            if (confirm(`Delete "${file.name}" from your vault?`)) {
                const previousFiles = [...data.files];

                data.files = data.files.filter(
                    item => item.id !== fileId
                );

                if (saveData()) {
                    renderFiles();
                    showToast("File deleted.");
                } else {
                    data.files = previousFiles;
                    renderFiles();
                }
            }
        }
    });
}


/* ================================================
   15. NOTIFICATIONS
================================================ */

function renderNotifications() {
    const container = byId("notificationList");

    const unread = data.notifications.filter(
        item => !item.read
    ).length;

    setText("notificationBadge", unread);

    const dot = byId("headerNotificationDot");

    if (dot) {
        dot.style.display = unread ? "block" : "none";
    }

    if (!container) return;

    container.innerHTML = data.notifications.length
        ? data.notifications.map(item => `
            <article class="notification-item ${item.read ? "" : "unread"}">
                <div>
                    <h4>${escapeHTML(item.title)}</h4>
                    <p>${escapeHTML(item.message)}</p>
                    <small>${escapeHTML(new Date(item.date).toLocaleString("en-MY"))}</small>
                </div>

                <button type="button"
                    data-notification-read="${escapeHTML(item.id)}">
                    ${item.read ? "Read" : "Mark read"}
                </button>
            </article>
        `).join("")
        : '<p class="empty-state">You are all caught up.</p>';
}

function initNotifications() {
    const button = byId("markAllReadButton");

    if (button) {
        button.addEventListener("click", () => {
            data.notifications.forEach(item => {
                item.read = true;
            });

            saveData();
            renderNotifications();
            showToast("All notifications marked as read.");
        });
    }

    document.addEventListener("click", event => {
        const button = event.target.closest("[data-notification-read]");
        if (!button) return;

        const item = data.notifications.find(
            notification => notification.id === button.dataset.notificationRead
        );

        if (!item) return;

        item.read = true;
        saveData();
        renderNotifications();
    });
}


/* ================================================
   16. PROFILE
================================================ */

function renderProfile() {
    const profile = data.profile;

    if (byId("profileName")) {
        byId("profileName").value = profile.name || "";
    }

    if (byId("profileStudentId")) {
        byId("profileStudentId").value = profile.studentId || "";
    }

    if (byId("profileEmail")) {
        byId("profileEmail").value = profile.email || "";
    }

    renderHeader();
}

function initProfile() {
    const form = byId("profileForm");
    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = byId("profileName").value.trim();
        const studentId = byId("profileStudentId").value.trim();

        if (!name) {
            setText("profileMessage", "Please enter your name.");
            return;
        }

        data.profile.name = name;
        data.profile.studentId = studentId;

        currentUser.name = name;
        currentUser.studentId = studentId;

        try {
            localStorage.setItem(
                CURRENT_USER_KEY,
                JSON.stringify(currentUser)
            );
        } catch (error) {
            showToast("Unable to update account information.");
            return;
        }

        if (!saveData()) return;

        renderHeader();
        setText("profileMessage", "Profile updated successfully.");

        const message = byId("profileMessage");
        if (message) message.classList.add("success");

        showToast("Profile updated.");
    });
}


/* ================================================
   17. GLOBAL SEARCH
================================================ */

function initGlobalSearch() {
    const search = byId("globalSearch");
    if (!search) return;

    search.addEventListener("keydown", event => {
        if (event.key !== "Enter") return;

        const query = search.value.trim().toLowerCase();
        if (!query) return;

        const assignment = data.assignments.find(item =>
            `${item.title} ${item.subject}`.toLowerCase().includes(query)
        );

        const group = data.groups.find(item =>
            `${item.name} ${item.description}`.toLowerCase().includes(query)
        );

        const task = data.tasks.find(item =>
            `${item.title} ${item.assignee}`.toLowerCase().includes(query)
        );

        if (assignment) {
            navigateTo("assignments");

            const assignmentSearch = byId("assignmentSearch");
            if (assignmentSearch) {
                assignmentSearch.value = query;
                renderAssignments();
            }

            return;
        }

        if (group) {
            navigateTo("groups");
            showToast(`Found group: ${group.name}`);
            return;
        }

        if (task) {
            navigateTo("taskboard");
            showToast(`Found task: ${task.title}`);
            return;
        }

        showToast("No matching assignment, group or task found.");
    });
}


/* ================================================
   18. RENDER ALL
================================================ */

function renderAll() {
    renderHeader();
    renderAssignments();
    renderGroups();
    renderTaskBoard();
    renderCalendar();
    renderContributions();
    renderFocus();
    renderFiles();
    renderNotifications();
    renderProfile();
}


/* ================================================
   19. INITIALIZATION
================================================ */

function initTaskMate() {
    // Save the initial account-specific data.
    saveData();

    initNavigation();
    initAssignmentModal();
    initAssignmentFilters();
    initGeneralModal();
    initGroups();
    initTaskBoard();
    initCalendar();
    initContributions();
    initFocusTimer();
    initFiles();
    initNotifications();
    initProfile();
    initGlobalSearch();

    renderAll();

    console.info("TaskMate 2.0 initialized successfully.");
}


if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTaskMate);
} else {
    initTaskMate();
}



})();
