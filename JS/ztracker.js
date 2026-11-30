
/* =====================================================
   ZTRACKER - SHARED APPLICATION SCRIPT
   Demo login + separate account data
   Course progress + dark/light mode + font size
   Tasks assigned to courses
   Individual profile pictures per account
   ===================================================== */

(() => {
    "use strict";

    const DB_KEY = "ztrackerAccountsV1";
    const SESSION_KEY = "ztrackerSessionV1";
    const LEGACY_KEY = "ztrackerDataV1";

    const DAYS = [
        "Monday", "Tuesday", "Wednesday", "Thursday",
        "Friday", "Saturday", "Sunday"
    ];

    const COLORS = ["blue", "green", "orange"];

    let currentUser = null;
    let data = null;
    let taskFilter = "All";

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        [...root.querySelectorAll(selector)];

    const uid = () =>
        crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    const esc = value =>
        String(value ?? "").replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c]));

    const today = () => {
        const d = new Date();

        return [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, "0"),
            String(d.getDate()).padStart(2, "0")
        ].join("-");
    };

    const dateLabel = value =>
        value
            ? new Date(`${value}T00:00:00`).toLocaleDateString(
                undefined,
                { month: "short", day: "numeric", year: "numeric" }
            )
            : "No deadline";

    const timeLabel = value => {
        if (!value) return "";

        const [h, m] = value.split(":").map(Number);

        return new Date(2000, 0, 1, h, m)
            .toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit"
            });
    };

    function priorityClass(priority) {
        const value = String(priority || "Medium").toLowerCase();
        return ["high", "medium", "low"].includes(value) ? value : "medium";
    }

    function emptyData() {
        return {
            courses: [],
            schedule: [],
            tasks: [],

            profile: {
                name: "",
                program: "",
                section: "",
                year: "",
                pfp: ""
            },

            settings: {
                fontSize: "medium",
                theme: "light"
            }
        };
    }

    /* =====================================================
       ACCOUNT STORAGE
       ===================================================== */

    function getAccounts() {
        try {
            return JSON.parse(localStorage.getItem(DB_KEY)) || {};
        } catch {
            return {};
        }
    }

    function saveAccounts(accounts) {
        localStorage.setItem(DB_KEY, JSON.stringify(accounts));
    }

    function save() {
        if (!currentUser || !data) return;

        const accounts = getAccounts();

        if (!accounts[currentUser]) return;

        accounts[currentUser].data = data;

        saveAccounts(accounts);
    }

    function loadAccount(username) {
        const accounts = getAccounts();

        if (!accounts[username]) return false;

        currentUser = username;

        data = {
            ...emptyData(),
            ...(accounts[username].data || {}),

            profile: {
                ...emptyData().profile,
                ...(accounts[username].data?.profile || {})
            },

            settings: {
                ...emptyData().settings,
                ...(accounts[username].data?.settings || {})
            },

            courses: accounts[username].data?.courses || [],
            schedule: accounts[username].data?.schedule || [],
            tasks: accounts[username].data?.tasks || []
        };

        localStorage.setItem(SESSION_KEY, username);

        return true;
    }

    function createAccount(username, password) {
        const accounts = getAccounts();

        username = username.trim().toLowerCase();

        if (accounts[username]) {
            alert("That username is already registered.");
            return false;
        }

        if (username.length < 3) {
            alert("Username must contain at least 3 characters.");
            return false;
        }

        if (password.length < 4) {
            alert("Password must contain at least 4 characters.");
            return false;
        }

        let startingData = emptyData();

        if (Object.keys(accounts).length === 0) {
            try {
                const oldData = JSON.parse(
                    localStorage.getItem(LEGACY_KEY)
                );

                if (oldData) {
                    startingData = {
                        ...startingData,
                        ...oldData,

                        profile: {
                            ...startingData.profile,
                            ...(oldData.profile || {})
                        },

                        settings: {
                            ...startingData.settings,
                            ...(oldData.settings || {})
                        }
                    };
                }
            } catch {
                // Start with empty data if old data is invalid.
            }
        }

        accounts[username] = {
            password: password,
            data: startingData
        };

        saveAccounts(accounts);

        return loadAccount(username);
    }

    function logout() {
        save();

        currentUser = null;
        data = null;

        localStorage.removeItem(SESSION_KEY);

        showAuthScreen();
    }

    /* =====================================================
       STYLES
       ===================================================== */

    function injectStyles() {
        if ($("#zt-modal-style")) return;

        const style = document.createElement("style");
        style.id = "zt-modal-style";

        style.textContent = `
            .zt-overlay {
                position: fixed;
                inset: 0;
                background: rgba(17,25,38,.58);
                z-index: 9998;
                display: grid;
                place-items: center;
                padding: 18px;
            }

            .zt-modal {
                width: min(520px, 100%);
                max-height: 90vh;
                overflow-y: auto;
                background: white;
                color: #20242b;
                border-radius: 16px;
                padding: 25px;
                box-shadow: 0 20px 70px #0003;
            }

            .zt-modal h2 {
                font-size: 21px;
                margin-bottom: 7px;
            }

            .zt-modal .zt-muted {
                color: #737b87;
                font-size: 12px;
                margin-bottom: 20px;
            }

            .zt-form {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 13px;
            }

            .zt-field {
                display: flex;
                flex-direction: column;
                gap: 6px;
                min-width: 0;
            }

            .zt-field.full {
                grid-column: 1 / -1;
            }

            .zt-field label {
                font-size: 11px;
                font-weight: bold;
                color: #515b69;
            }

            .zt-field input,
            .zt-field select,
            .zt-field textarea {
                width: 100%;
                padding: 11px 12px;
                border: 1px solid #dce1e8;
                border-radius: 8px;
                font: inherit;
                font-size: 13px;
                background: white;
                color: #20242b;
            }

            .zt-field textarea {
                min-height: 76px;
                resize: vertical;
            }

            .zt-field input.zt-invalid,
            .zt-field select.zt-invalid,
            .zt-field textarea.zt-invalid {
                border: 2px solid #dc2626 !important;
                background: #fff5f5 !important;
                outline: none;
            }

            .zt-field-error,
            .zt-profile-error {
                display: block;
                margin-top: 3px;
                color: #dc2626 !important;
                font-size: 11px;
                font-weight: 700;
                line-height: 1.4;
            }

            .zt-profile-error:empty { display: none; }

            body.zt-dark .zt-field input.zt-invalid,
            body.zt-dark .zt-field select.zt-invalid {
                background: #321d22 !important;
                border-color: #f87171 !important;
                color: #fff !important;
            }

            .zt-actions {
                display: flex;
                justify-content: flex-end;
                gap: 9px;
                margin-top: 20px;
                flex-wrap: wrap;
            }

            .zt-btn {
                border: 0;
                border-radius: 8px;
                padding: 10px 15px;
                font-weight: bold;
                cursor: pointer;
                font-size: 12px;
            }

            .zt-primary {
                background: #4778d9;
                color: white;
            }

            .zt-secondary {
                background: #eef1f5;
                color: #3f4855;
            }

            .zt-danger {
                background: #fff0f0;
                color: #b33b3b;
            }

            .zt-small {
                border: 1px solid #dfe4eb;
                background: white;
                border-radius: 7px;
                padding: 6px 9px;
                cursor: pointer;
                font-size: 11px;
                color: #465264;
            }

            .zt-small:hover {
                background: #edf3ff;
            }

            .zt-item-actions {
                display: flex;
                gap: 7px;
                flex-wrap: wrap;
                margin-top: 12px;
            }

            .zt-empty {
                grid-column: 1 / -1;
                padding: 24px;
                text-align: center;
                color: #8993a1;
                font-size: 13px;
            }

            .zt-task {
                background: white;
                border: 1px solid #e7eaf0;
                border-radius: 11px;
                padding: 15px;
                margin: 10px 0;
                display: flex;
                gap: 12px;
                align-items: flex-start;
            }

            .zt-task.done {
                opacity: .7;
            }

            .zt-task.done .zt-task-title {
                text-decoration: line-through;
            }

            .zt-task-main {
                flex: 1;
                min-width: 0;
            }

            .zt-task-title {
                font-weight: bold;
                font-size: 13px;
            }

            .zt-meta {
                font-size: 11px;
                color: #7b8491;
                margin-top: 5px;
                line-height: 1.5;
            }

            .zt-task input[type=checkbox] {
                width: 17px;
                height: 17px;
                accent-color: #269b78;
            }

            .zt-class {
                background: #edf3ff;
                border-left: 3px solid #4778d9;
                border-radius: 7px;
                padding: 10px 12px;
                margin: 7px 0;
                display: flex;
                justify-content: space-between;
                gap: 10px;
                align-items: center;
                font-size: 12px;
            }

            .zt-class strong {
                display: block;
                margin-bottom: 4px;
            }

            .zt-course-actions {
                display: flex;
                gap: 7px;
                flex-wrap: wrap;
                margin-top: 14px;
            }

            .zt-progress-track {
                height: 10px;
                background: #e9edf2;
                border-radius: 20px;
                overflow: hidden;
                margin: 12px 0;
            }

            .zt-progress-fill {
                height: 100%;
                background: #269b78;
                border-radius: 20px;
            }

            .zt-detail-section {
                margin-top: 20px;
            }

            .zt-detail-section h3 {
                font-size: 14px;
                margin-bottom: 10px;
            }

            .zt-detail-item {
                padding: 10px 0;
                border-bottom: 1px solid #edf0f4;
                font-size: 12px;
                line-height: 1.6;
            }

            .zt-account-bar {
                margin-top: 12px;
                padding: 10px;
                color: #aab3bf;
                font-size: 11px;
                text-align: center;
                overflow-wrap: anywhere;
            }

            .zt-account-bar button {
                display: block;
                width: 100%;
                margin-top: 9px;
                padding: 9px;
                border: 1px solid #566273;
                background: transparent;
                color: white;
                border-radius: 7px;
                cursor: pointer;
            }

            .zt-auth-card {
                width: min(420px, 100%);
                background: white;
                color: #20242b;
                border-radius: 16px;
                padding: 30px;
                box-shadow: 0 20px 70px #0003;
            }

            .zt-auth-card h1 {
                font-size: 25px;
                margin-bottom: 8px;
            }

            .zt-auth-card p {
                font-size: 12px;
                color: #737b87;
                line-height: 1.6;
                margin-bottom: 20px;
            }

            .zt-auth-card form {
                display: grid;
                gap: 13px;
            }

            .zt-auth-card label {
                display: grid;
                gap: 6px;
                font-size: 12px;
                font-weight: bold;
            }

            .zt-auth-card input {
                width: 100%;
                padding: 12px;
                border: 1px solid #dce1e8;
                border-radius: 8px;
                font-size: 13px;
            }

            .zt-auth-card button {
                padding: 12px;
                border: 0;
                border-radius: 8px;
                background: #4778d9;
                color: white;
                font-weight: bold;
                cursor: pointer;
            }

            .zt-auth-switch {
                margin-top: 17px;
                text-align: center;
                font-size: 12px;
            }

            .zt-auth-switch button {
                padding: 0;
                background: transparent;
                color: #4778d9;
            }

            /* HOME PAGE - UPCOMING TASKS GROUPED BY COURSE */

            .zt-upcoming-group {
                margin-bottom: 16px;
            }

            .zt-upcoming-course {
                font-size: 12px;
                font-weight: bold;
                margin-bottom: 8px;
                padding-bottom: 7px;
                border-bottom: 1px solid #e7eaf0;
            }

            .zt-upcoming {
                padding: 9px 0;
                border-bottom: 1px solid #edf0f4;
            }

            .zt-upcoming:last-child {
                border-bottom: none;
            }

            .zt-upcoming strong {
                display: block;
                font-size: 12px;
                margin-bottom: 4px;
            }

            /* =================================================
               DARK MODE - GLOBAL COLORS
               ================================================= */

            body.zt-dark {
                --page: #151b24;
                --white: #202833;
                --ink: #edf1f7;
                --muted: #b4bdc9;
                --line: #35404d;

                background: #151b24 !important;
                color: #edf1f7 !important;
                color-scheme: dark;
            }

            body.zt-dark h1,
            body.zt-dark h2,
            body.zt-dark h3,
            body.zt-dark h4,
            body.zt-dark h5,
            body.zt-dark h6,
            body.zt-dark p,
            body.zt-dark span,
            body.zt-dark label,
            body.zt-dark li,
            body.zt-dark strong,
            body.zt-dark b,
            body.zt-dark small,
            body.zt-dark td,
            body.zt-dark th,
            body.zt-dark dt,
            body.zt-dark dd,
            body.zt-dark figcaption {
                color: #edf1f7;
            }

            body.zt-dark .panel,
            body.zt-dark .stat-card,
            body.zt-dark .profile-card,
            body.zt-dark .summary-card,
            body.zt-dark .summary-item,
            body.zt-dark .course-card,
            body.zt-dark .task-container,
            body.zt-dark .schedule-card,
            body.zt-dark .right-sidebar,
            body.zt-dark .sidebar,
            body.zt-dark .main-content,
            body.zt-dark .content,
            body.zt-dark .dashboard-card,
            body.zt-dark .card,
            body.zt-dark .task-card,
            body.zt-dark .schedule-item,
            body.zt-dark .profile-section {
                background: #202833;
                color: #edf1f7;
                border-color: #35404d;
            }

            body.zt-dark nav,
            body.zt-dark .navbar,
            body.zt-dark .nav,
            body.zt-dark .sidebar,
            body.zt-dark .sidebar a,
            body.zt-dark .sidebar li,
            body.zt-dark .sidebar span {
                color: #edf1f7;
            }

            body.zt-dark a {
                color: #9dbdff;
            }

            body.zt-dark a:hover {
                color: #c3d6ff;
            }

            body.zt-dark .sidebar a {
                color: #d5dce7;
            }

            body.zt-dark .sidebar a:hover,
            body.zt-dark .sidebar a.active {
                color: #ffffff;
            }

            body.zt-dark .course-code,
            body.zt-dark .course-description,
            body.zt-dark .course-details,
            body.zt-dark .profile-course,
            body.zt-dark .profile-tags,
            body.zt-dark .day-name,
            body.zt-dark .summary-label,
            body.zt-dark .stat-label {
                color: #d0d8e4;
            }

            body.zt-dark .zt-muted,
            body.zt-dark .zt-meta,
            body.zt-dark .empty-day,
            body.zt-dark .empty-tasks,
            body.zt-dark .zt-empty,
            body.zt-dark .zt-account-bar,
            body.zt-dark .course-description,
            body.zt-dark .profile-course {
                color: #b4bdc9;
            }

            body.zt-dark .zt-modal {
                background: #202833;
                color: #edf1f7;
                border: 1px solid #35404d;
            }

            /* Distinct top navigation surface in dark mode. */
            body.zt-dark .sidebar {
                background: #0d141d !important;
                border-bottom: 1px solid #3b4a5c !important;
                box-shadow: 0 5px 18px rgba(0,0,0,.28);
            }

            body.zt-dark .zt-modal h2,
            body.zt-dark .zt-modal h3,
            body.zt-dark .zt-modal p,
            body.zt-dark .zt-modal strong,
            body.zt-dark .zt-modal span {
                color: #edf1f7;
            }

            body.zt-dark .zt-modal .zt-muted {
                color: #b4bdc9;
            }

            body.zt-dark .zt-detail-item {
                border-color: #35404d;
                color: #edf1f7;
            }

            body.zt-dark .zt-field label,
            body.zt-dark .zt-auth-card label {
                color: #dce4ef;
            }

            body.zt-dark input,
            body.zt-dark select,
            body.zt-dark textarea {
                background-color: #151b24;
                color: #edf1f7;
                border-color: #465363;
            }

            body.zt-dark input::placeholder,
            body.zt-dark textarea::placeholder {
                color: #9ba8b8;
                opacity: 1;
            }

            body.zt-dark select option {
                background: #202833;
                color: #edf1f7;
            }

            body.zt-dark input:focus,
            body.zt-dark select:focus,
            body.zt-dark textarea:focus {
                outline: 2px solid #6b98ed;
                outline-offset: 1px;
            }

            body.zt-dark .zt-task {
                background: #202833;
                border-color: #35404d;
                color: #edf1f7;
            }

            body.zt-dark .zt-task-title {
                color: #ffffff;
            }

            body.zt-dark .zt-task.done {
                opacity: .85;
            }

            body.zt-dark .zt-task.done .zt-task-title {
                color: #c0c9d6;
            }

            body.zt-dark .zt-meta {
                color: #b4bdc9;
            }

            body.zt-dark .zt-class {
                background: #27364b;
                color: #edf1f7;
                border-left-color: #6b98ed;
            }

            body.zt-dark .zt-class strong,
            body.zt-dark .zt-class span {
                color: #edf1f7;
            }

            body.zt-dark .zt-small {
                background: #27313e;
                color: #edf1f7;
                border-color: #465363;
            }

            body.zt-dark .zt-small:hover {
                background: #35465d;
                color: #ffffff;
            }

            body.zt-dark .zt-secondary {
                background: #35404d;
                color: #edf1f7;
            }

            body.zt-dark .zt-primary {
                background: #4778d9;
                color: #ffffff;
            }

            body.zt-dark .zt-danger {
                background: #482d32;
                color: #ffb6b6;
            }

            body.zt-dark button {
                color: inherit;
            }

            body.zt-dark .zt-primary,
            body.zt-dark .zt-auth-card button {
                color: #ffffff;
            }

            body.zt-dark .zt-progress-track {
                background: #35404d;
            }

            body.zt-dark .progress-ring {
                color: #ffffff;
            }

            body.zt-dark .zt-empty,
            body.zt-dark .empty-day,
            body.zt-dark .empty-tasks,
            body.zt-dark .upcoming-empty,
            body.zt-dark .empty-progress,
            body.zt-dark .next-class-empty {
                color: #b4bdc9;
            }

            body.zt-dark .zt-account-bar {
                color: #b4bdc9;
            }

            body.zt-dark .zt-account-bar strong {
                color: #ffffff;
            }

            body.zt-dark .zt-account-bar button {
                color: #edf1f7;
                border-color: #566273;
            }

            body.zt-dark .zt-auth-card {
                background: #202833;
                color: #edf1f7;
                border: 1px solid #35404d;
            }

            body.zt-dark .zt-auth-card h1,
            body.zt-dark .zt-auth-card h2 {
                color: #ffffff;
            }

            body.zt-dark .zt-auth-card p {
                color: #b4bdc9;
            }

            body.zt-dark .zt-auth-card input {
                background: #151b24;
                color: #edf1f7;
                border-color: #465363;
            }

            body.zt-dark .zt-auth-switch {
                color: #edf1f7;
            }

            body.zt-dark .zt-auth-switch button {
                color: #9dbdff;
            }

            /* AUTH SCREEN - LOGO IN THE PAGE BACKGROUND, BEHIND THE FORM */
            .zt-overlay {
                position: fixed;
                isolation: isolate;
                overflow: hidden;
                background: rgba(17,25,38,.78);
            }
            .zt-overlay::before {
                content: "";
                position: absolute;
                z-index: -1;
                inset: 0;
                background-image: url("ASSETS/LogoSMINI.png");
                background-repeat: no-repeat;
                background-position: center;
                background-size: clamp(280px, 58vw, 650px);
                opacity: .48;
                filter: saturate(1.12) contrast(1.05);
                pointer-events: none;
            }
            .zt-auth-card {
                position: relative;
                z-index: 1;
                background: rgba(255,255,255,.78);
                backdrop-filter: blur(5px);
                -webkit-backdrop-filter: blur(5px);
                border: 1px solid rgba(71,120,217,.35);
                box-shadow: 0 24px 80px rgba(0, 20, 50, .32);
            }
            body.zt-dark .zt-overlay { background: rgba(8,13,21,.70); }
            body.zt-dark .zt-overlay::before { opacity: .38; }
            body.zt-dark .zt-auth-card {
                background: rgba(32,40,51,.80);
                backdrop-filter: blur(5px);
                -webkit-backdrop-filter: blur(5px);
                border-color: rgba(120,165,220,.48);
            }
            @media (max-width: 560px) {
                .zt-overlay::before { background-size: min(88vw, 430px); }
            }

            /* DARK MODE - STUDENT PROFILE SECTION AND YEAR LEVEL */

            body.zt-dark .profile-details .profile-tags,
            body.zt-dark .profile-details .profile-tags span,
            body.zt-dark .profile-tags,
            body.zt-dark .profile-tags span {
                color: #edf1f7 !important;
            }

            body.zt-dark .profile-details .profile-tags span,
            body.zt-dark .profile-tags span {
                background-color: #354253 !important;
                border-color: #536174 !important;
            }

            body.zt-dark .profile-details .profile-course,
            body.zt-dark .profile-course {
                color: #c5d0df !important;
            }

            /* DARK MODE - UPCOMING TASK GROUPS */

            body.zt-dark .zt-upcoming-course {
                color: #ffffff !important;
                border-color: #465363;
            }

            body.zt-dark .zt-upcoming {
                border-color: #35404d;
            }

            body.zt-dark .zt-upcoming strong {
                color: #ffffff !important;
            }

            body.zt-dark .zt-upcoming .zt-meta {
                color: #c5d0df !important;
            }

            /* =================================================
               ADDITIONAL DARK MODE FIXES
               ================================================= */

            /* HOME - TASK PROGRESS TEXT */

            body.zt-dark .empty-progress,
            body.zt-dark .empty-progress h1,
            body.zt-dark .empty-progress h2,
            body.zt-dark .empty-progress h3,
            body.zt-dark .empty-progress h4,
            body.zt-dark .empty-progress p,
            body.zt-dark .empty-progress span,
            body.zt-dark .empty-progress strong {
                color: #edf1f7 !important;
            }

            /* HOME - PROGRESS RING */

            body.zt-dark .progress-ring {
                color: #ffffff !important;
                border-color: #35404d !important;
            }

            /* HOME - NEXT CLASS TEXT AND BACKGROUND */

            body.zt-dark .next-class-empty {
                background: #202833 !important;
                color: #edf1f7 !important;
                border-color: #35404d !important;
            }

            body.zt-dark .next-class-empty h1,
            body.zt-dark .next-class-empty h2,
            body.zt-dark .next-class-empty h3,
            body.zt-dark .next-class-empty h4,
            body.zt-dark .next-class-empty p,
            body.zt-dark .next-class-empty span,
            body.zt-dark .next-class-empty strong {
                color: #edf1f7 !important;
            }

            /* HOME - PROFILE PICTURE BORDER */

            body.zt-dark .profile-avatar,
            body.zt-dark .profile-avatar img,
            body.zt-dark .profile-avatar picture,
            body.zt-dark .profile-avatar picture img {
                border-color: #465363 !important;
                outline-color: #465363 !important;
            }

            /* COURSE PAGE - COURSE OVERVIEW */

            body.zt-dark .course-overview,
            body.zt-dark .course-overview-card,
            body.zt-dark .course-overview-section,
            body.zt-dark .overview-card,
            body.zt-dark .overview-section,
            body.zt-dark .course-summary,
            body.zt-dark .course-overview-container {
                background: #202833 !important;
                color: #edf1f7 !important;
                border-color: #35404d !important;
            }

            body.zt-dark .course-overview h1,
            body.zt-dark .course-overview h2,
            body.zt-dark .course-overview h3,
            body.zt-dark .course-overview h4,
            body.zt-dark .course-overview p,
            body.zt-dark .course-overview span,
            body.zt-dark .course-overview strong,
            body.zt-dark .course-overview label,
            body.zt-dark .course-overview-card h1,
            body.zt-dark .course-overview-card h2,
            body.zt-dark .course-overview-card h3,
            body.zt-dark .course-overview-card h4,
            body.zt-dark .course-overview-card p,
            body.zt-dark .course-overview-card span,
            body.zt-dark .course-overview-card strong,
            body.zt-dark .course-summary h1,
            body.zt-dark .course-summary h2,
            body.zt-dark .course-summary h3,
            body.zt-dark .course-summary p,
            body.zt-dark .course-summary span {
                color: #edf1f7 !important;
            }

            /* Also fix white inner panels inside Course Overview. */

            body.zt-dark .course-overview *,
            body.zt-dark .course-overview-card *,
            body.zt-dark .course-overview-section *,
            body.zt-dark .overview-card *,
            body.zt-dark .overview-section * {
                border-color: #35404d;
            }

            /* SCHEDULE - WEEKLY TIMETABLE */

            body.zt-dark .schedule-card,
            body.zt-dark .weekly-timetable,
            body.zt-dark .timetable,
            body.zt-dark .day-row,
            body.zt-dark .day-name,
            body.zt-dark .day-content {
                background: #202833 !important;
                color: #edf1f7 !important;
                border-color: #35404d !important;
            }

            /* Schedule day labels */

            body.zt-dark .day-name,
            body.zt-dark .day-name span,
            body.zt-dark .day-name strong,
            body.zt-dark .day-name h3,
            body.zt-dark .day-name h4 {
                color: #ffffff !important;
            }

            /* Schedule headings and labels */

            body.zt-dark .schedule-card h1,
            body.zt-dark .schedule-card h2,
            body.zt-dark .schedule-card h3,
            body.zt-dark .schedule-card h4,
            body.zt-dark .schedule-card p,
            body.zt-dark .schedule-card span,
            body.zt-dark .weekly-timetable h1,
            body.zt-dark .weekly-timetable h2,
            body.zt-dark .weekly-timetable h3,
            body.zt-dark .weekly-timetable h4,
            body.zt-dark .weekly-timetable p,
            body.zt-dark .weekly-timetable span,
            body.zt-dark .timetable h1,
            body.zt-dark .timetable h2,
            body.zt-dark .timetable h3,
            body.zt-dark .timetable h4,
            body.zt-dark .timetable p,
            body.zt-dark .timetable span {
                color: #edf1f7 !important;
            }

            /* Schedule day content and empty messages */

            body.zt-dark .day-content,
            body.zt-dark .day-content p,
            body.zt-dark .day-content span,
            body.zt-dark .day-content strong,
            body.zt-dark .empty-day {
                color: #c5d0df !important;
            }

            /* GENERAL - UPCOMING TASKS SIDEBAR REMINDER TEXT */

            body.zt-dark .right-sidebar .upcoming-empty,
            body.zt-dark .right-sidebar .upcoming-empty h1,
            body.zt-dark .right-sidebar .upcoming-empty h2,
            body.zt-dark .right-sidebar .upcoming-empty h3,
            body.zt-dark .right-sidebar .upcoming-empty h4,
            body.zt-dark .right-sidebar .upcoming-empty p,
            body.zt-dark .right-sidebar .upcoming-empty span,
            body.zt-dark .right-sidebar .upcoming-empty small,
            body.zt-dark .right-sidebar .upcoming-empty strong {
                color: #edf1f7 !important;
            }

            body.zt-dark .right-sidebar .upcoming-empty p,
            body.zt-dark .right-sidebar .upcoming-empty .zt-meta {
                color: #c5d0df !important;
            }

            body.zt-dark .right-sidebar .upcoming-empty {
                background-color: #202833 !important;
                border-color: #35404d !important;
            }

            /* Dark mode reminder text on other pages */

            body.zt-dark .upcoming-empty p,
            body.zt-dark .upcoming-empty .zt-meta {
                color: #c5d0df !important;
            }

            body.zt-dark .zt-upcoming-course,
            body.zt-dark .zt-upcoming strong {
                color: #ffffff !important;
            }

            body.zt-dark .zt-upcoming .zt-meta {
                color: #c5d0df !important;
            }

            /* =================================================
               FINAL DARK MODE FIXES
               ================================================= */

            /* A LITTLE REMINDER - SIDEBAR TEXT */

            body.zt-dark .right-sidebar .upcoming-empty,
            body.zt-dark .right-sidebar .upcoming-empty *,
            body.zt-dark .upcoming-empty,
            body.zt-dark .upcoming-empty * {
                color: #edf1f7 !important;
            }

            body.zt-dark .right-sidebar .upcoming-empty p,
            body.zt-dark .right-sidebar .upcoming-empty small,
            body.zt-dark .upcoming-empty p {
                color: #c5d0df !important;
            }

            /* HOME - NEXT CLASS PLUS ICON */

            body.zt-dark .next-class-empty .calendar-icon,
            body.zt-dark .next-class-empty .calendar-icon *,
            body.zt-dark .next-class-empty .calendar-icon::before,
            body.zt-dark .next-class-empty .calendar-icon::after {
                color: #edf1f7 !important;
                fill: #edf1f7 !important;
                stroke: #edf1f7 !important;
                border-color: #edf1f7 !important;
                opacity: 1 !important;
            }

            /* SCHEDULE - TABLE HEADER TEXT AND BACKGROUND */

            body.zt-dark .schedule-card .day-row:first-child,
            body.zt-dark .schedule-card .day-row:first-child *,
            body.zt-dark .schedule-card .day-header,
            body.zt-dark .schedule-card .day-header *,
            body.zt-dark .schedule-card .schedule-header,
            body.zt-dark .schedule-card .schedule-header *,
            body.zt-dark .schedule-card .table-header,
            body.zt-dark .schedule-card .table-header *,
            body.zt-dark .schedule-card thead,
            body.zt-dark .schedule-card thead *,
            body.zt-dark .schedule-card th,
            body.zt-dark .schedule-card .day-name,
            body.zt-dark .schedule-card .day-name *,
            body.zt-dark .schedule-card .day-row > * {
                background-color: #27313e !important;
                color: #edf1f7 !important;
                border-color: #465363 !important;
            }

            /* Additional timetable heading selectors */

            body.zt-dark .schedule-card .schedule-title,
            body.zt-dark .schedule-card .schedule-heading,
            body.zt-dark .schedule-card .day-label,
            body.zt-dark .schedule-card .class-label,
            body.zt-dark .schedule-card .header-label,
            body.zt-dark .weekly-timetable th,
            body.zt-dark .timetable th {
                color: #ffffff !important;
                background-color: #27313e !important;
            }

            /* =================================================
               EXTRA FIXES - SIDEBAR REMINDER AND NEXT CLASS
               ================================================= */

            /* Make all sidebar text readable in dark mode.
               This also covers reminder text outside
               the .upcoming-empty element. */

            body.zt-dark .right-sidebar,
            body.zt-dark .right-sidebar h1,
            body.zt-dark .right-sidebar h2,
            body.zt-dark .right-sidebar h3,
            body.zt-dark .right-sidebar h4,
            body.zt-dark .right-sidebar p,
            body.zt-dark .right-sidebar span,
            body.zt-dark .right-sidebar strong,
            body.zt-dark .right-sidebar small,
            body.zt-dark .right-sidebar label,
            body.zt-dark .right-sidebar div {
                color: #edf1f7 !important;
            }

            /* Keep secondary sidebar descriptions softer. */

            body.zt-dark .right-sidebar p,
            body.zt-dark .right-sidebar small,
            body.zt-dark .right-sidebar .zt-meta {
                color: #c5d0df !important;
            }

            /* Keep the sidebar background dark. */

            body.zt-dark .right-sidebar {
                background-color: #202833 !important;
                border-color: #35404d !important;
            }

            /* DARK MODE - TODAY CHIP AND DOT */

body.zt-dark .today-chip {
    background-color: #202833 !important;
    border-color: #35404d !important;
    color: #ffffff !important;
}

body.zt-dark .today-dot {
    background-color: #00aeff !important;
}


/* DARK MODE - STUDENT PROFILE PICTURE BORDER */

body.zt-dark .profile-avatar {
    border-color: #35404d !important;
}

body.zt-dark .profile-avatar img {
    border-color: #35404d !important;
}

            /* FIX - A LITTLE REMINDER CARD BACKGROUND */

            body.zt-dark .right-sidebar .reminder-card {
                background-color: #27313e !important;
                color: #edf1f7 !important;
                border-color: #465363 !important;
                box-shadow: none !important;
            }

            body.zt-dark .right-sidebar .reminder-card h3,
            body.zt-dark .right-sidebar .reminder-card p,
            body.zt-dark .right-sidebar .reminder-card span,
            body.zt-dark .right-sidebar .reminder-card div {
                color: #edf1f7 !important;
            }

            body.zt-dark .right-sidebar .reminder-card p {
                color: #c5d0df !important;
            }

            /* Make the Next Class icon visible. */

            body.zt-dark .next-class-empty .calendar-icon {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                min-width: 38px;
                min-height: 38px;
                color: #ffffff !important;
                -webkit-text-fill-color: #ffffff !important;
                background-color: #35465d !important;
                border-color: #6b98ed !important;
                opacity: 1 !important;
                visibility: visible !important;
                filter: none !important;
            }

            body.zt-dark .next-class-empty .calendar-icon *,
            body.zt-dark .next-class-empty .calendar-icon svg,
            body.zt-dark .next-class-empty .calendar-icon svg *,
            body.zt-dark .next-class-empty .calendar-icon::before,
            body.zt-dark .next-class-empty .calendar-icon::after {
                color: #ffffff !important;
                -webkit-text-fill-color: #ffffff !important;
                fill: #ffffff !important;
                stroke: #ffffff !important;
                border-color: #ffffff !important;
                opacity: 1 !important;
                visibility: visible !important;
                filter: none !important;
            }

            /* Keep the Next Class card readable. */

            body.zt-dark .next-class-empty {
                background-color: #202833 !important;
                color: #edf1f7 !important;
                border-color: #35404d !important;
            }

            /* Make schedule header cells consistent. */

            body.zt-dark .schedule-card .day-row,
            body.zt-dark .schedule-card .day-row > *,
            body.zt-dark .schedule-card .day-name,
            body.zt-dark .schedule-card .day-name *,
            body.zt-dark .schedule-card .day-header,
            body.zt-dark .schedule-card .day-header *,
            body.zt-dark .schedule-card th,
            body.zt-dark .schedule-card thead,
            body.zt-dark .schedule-card thead * {
                background-color: #27313e !important;
                color: #ffffff !important;
                border-color: #465363 !important;
            }

            /* FONT SIZE SETTINGS */

            body.zt-font-small {
                zoom: .90;
            }

            body.zt-font-medium {
                zoom: 1;
            }

            body.zt-font-large {
                zoom: 1.10;
            }

            /* UPCOMING TASKS - PRIORITY COLOR SYSTEM */
            .zt-upcoming {
                position: relative;
                margin: 8px 0;
                padding: 11px 12px 11px 14px;
                border: 1px solid #e6ebf2;
                border-left: 4px solid #d99a36;
                border-radius: 10px;
                background: #fffaf1;
                box-shadow: 0 3px 10px rgba(28,39,56,.045);
            }
            .zt-upcoming.priority-high { border-left-color: #dc5555; background: #fff3f2; }
            .zt-upcoming.priority-medium { border-left-color: #d99a36; background: #fff9ed; }
            .zt-upcoming.priority-low { border-left-color: #269b78; background: #effaf5; }
            .zt-priority-label {
                display: inline-flex;
                margin: 2px 0 4px;
                padding: 3px 7px;
                border-radius: 20px;
                font-size: 9px;
                font-weight: 800;
                letter-spacing: .3px;
                color: #8b5a1d;
                background: #f8e7c7;
            }
            .priority-high .zt-priority-label { color: #a72f2f; background: #f9dada; }
            .priority-medium .zt-priority-label { color: #8b5a1d; background: #f8e7c7; }
            .priority-low .zt-priority-label { color: #176b50; background: #d8f1e5; }
            body.zt-dark .zt-upcoming { background: #252f3b; border-color: #3a4858; border-left-width: 4px; }
            body.zt-dark .zt-upcoming.priority-high { background: #38282d; border-left-color: #f07878; }
            body.zt-dark .zt-upcoming.priority-medium { background: #383326; border-left-color: #e3b45c; }
            body.zt-dark .zt-upcoming.priority-low { background: #23372f; border-left-color: #58bd91; }
            body.zt-dark .zt-priority-label { color: #f4d39a; background: #57452b; }
            body.zt-dark .priority-high .zt-priority-label { color: #ffc0c0; background: #63383d; }
            body.zt-dark .priority-low .zt-priority-label { color: #b7f0d5; background: #285541; }


            @media(max-width:560px) {
                .zt-form {
                    grid-template-columns: 1fr;
                }

                .zt-field.full {
                    grid-column: auto;
                }

                .zt-modal {
                    padding: 20px;
                }
            }
        `;

        document.head.append(style);
    }

    /* =====================================================
       LOGIN AND SIGN-UP SCREEN
       ===================================================== */

    function showAuthScreen(mode = "login") {
        injectStyles();

        document.body.innerHTML = `
            <div class="zt-overlay">
                <section class="zt-auth-card">
                    <h1>S'MINI</h1>

                    <p>
                        Your personal academic organizer.
                        Log in or create an account to continue.
                    </p>

                    <h2 id="zt-auth-title">
                        ${mode === "login" ? "Welcome back!" : "Create an account"}
                    </h2>

                    <form id="zt-auth-form">

                        <label>
                            Username
                            <input
                                name="username"
                                type="text"
                                required
                                minlength="3"
                                autocomplete="username"
                                placeholder="Enter your username"
                            >
                        </label>

                        <label>
                            Password
                            <input
                                name="password"
                                type="password"
                                required
                                minlength="4"
                                autocomplete="${mode === "login" ? "current-password" : "new-password"}"
                                placeholder="Enter your password"
                            >
                        </label>

                        <button type="submit">
                            ${mode === "login" ? "Log In" : "Sign Up"}
                        </button>
                    </form>

                    <div class="zt-auth-switch">
                        ${
                            mode === "login"
                                ? `Don't have an account?
                                   <button type="button" id="zt-switch">Sign Up</button>`
                                : `Already have an account?
                                   <button type="button" id="zt-switch">Log In</button>`
                        }
                    </div>

                    <p style="margin-top:18px;font-size:10px;">
                        Demo accounts are stored locally in this browser.
                        Do not use a real password.
                    </p>
                </section>
            </div>
        `;

        $("#zt-switch").onclick = () =>
            showAuthScreen(mode === "login" ? "signup" : "login");

        $("#zt-auth-form").onsubmit = e => {
            e.preventDefault();

            const form = new FormData(e.target);

            const username = String(form.get("username"))
                .trim()
                .toLowerCase();

            const password = String(form.get("password"));

            if (mode === "signup") {
                if (!createAccount(username, password)) return;
            } else {
                const accounts = getAccounts();

                if (
                    !accounts[username] ||
                    accounts[username].password !== password
                ) {
                    alert("Incorrect username or password.");
                    return;
                }

                loadAccount(username);
            }

            startApplication();
        };
    }

    /* =====================================================
       GENERAL MODAL
       ===================================================== */

    function openModal(
        title,
        subtitle,
        fields,
        values = {},
        onSave,
        onDelete
    ) {
        injectStyles();

        const overlay = document.createElement("div");
        overlay.className = "zt-overlay";

        const fieldHTML = fields.map(f => {
            const value = values[f.name] ?? f.value ?? "";

            const common = `
                name="${esc(f.name)}"
                ${f.required ? "required" : ""}
                ${f.min ? `min="${esc(f.min)}"` : ""}
                ${f.step ? `step="${esc(f.step)}"` : ""}
            `;

            let control;

            if (f.type === "select") {
                control = `
                    <select ${common}>
                        ${(f.options || []).map(o => `
                            <option
                                value="${esc(o.value)}"
                                ${String(value) === String(o.value) ? "selected" : ""}
                            >
                                ${esc(o.label)}
                            </option>
                        `).join("")}
                    </select>
                `;
            } else if (f.type === "textarea") {
                control = `
                    <textarea
                        ${common}
                        placeholder="${esc(f.placeholder || "")}"
                    >${esc(value)}</textarea>
                `;
            } else {
                control = `
                    <input
                        type="${f.type || "text"}"
                        ${common}
                        value="${esc(value)}"
                        placeholder="${esc(f.placeholder || "")}"
                    >
                `;
            }

            return `
                <div class="zt-field ${f.full ? "full" : ""}">
                    <label>${esc(f.label)}</label>
                    ${control}
                </div>
            `;
        }).join("");

        overlay.innerHTML = `
            <section class="zt-modal" role="dialog" aria-modal="true">
                <h2>${esc(title)}</h2>
                <p class="zt-muted">${esc(subtitle || "")}</p>

                <form class="zt-form">
                    ${fieldHTML}
                </form>
                <p id="zt-profile-general-error" class="zt-profile-error" role="alert" aria-live="polite"></p>

                <div class="zt-actions">
                    ${
                        onDelete
                            ? `<button type="button" class="zt-btn zt-danger" data-delete>Delete</button>`
                            : ""
                    }

                    <button type="button" class="zt-btn zt-secondary" data-cancel>
                        Cancel
                    </button>

                    <button type="button" class="zt-btn zt-primary" data-save>
                        Save
                    </button>
                </div>
            </section>
        `;

        document.body.append(overlay);

        const close = () => overlay.remove();

        overlay.addEventListener("click", e => {
            if (e.target === overlay) close();
        });

        $("[data-cancel]", overlay).onclick = close;

        $("[data-save]", overlay).onclick = () => {
            const form = $("form", overlay);

            if (!form.reportValidity()) return;

            const result = Object.fromEntries(
                new FormData(form).entries()
            );

            const successful = onSave(result);

            if (successful !== false) close();
        };

        if (onDelete) {
            $("[data-delete]", overlay).onclick = () => {
                if (confirm("Delete this item?")) {
                    onDelete();
                    close();
                }
            };
        }

        $("input,select,textarea", overlay)?.focus();
    }

    function addActions(container, edit, remove) {
        const actions = document.createElement("div");
        actions.className = "zt-item-actions";

        actions.innerHTML = `
            <button class="zt-small" type="button" data-edit>Edit</button>
            <button class="zt-small" type="button" data-remove>Delete</button>
        `;

        $("[data-edit]", actions).onclick = edit;

        $("[data-remove]", actions).onclick = () => {
            if (confirm("Delete this item?")) remove();
        };

        container.append(actions);
    }

    /* =====================================================
       COURSE HELPERS
       ===================================================== */

    function courseOptions() {
        return [
            {
                value: "",
                label: "Select a course"
            },

            ...data.courses.map(c => ({
                value: c.id,
                label: `${c.code} - ${c.name}`
            }))
        ];
    }

    function findCourse(id) {
        return data.courses.find(c => c.id === id);
    }

    function getTaskCourse(task) {
        if (task.courseId) {
            const linked = findCourse(task.courseId);

            if (linked) return linked;
        }

        if (task.course) {
            const oldCourse = String(task.course).trim().toLowerCase();

            return data.courses.find(c =>
                c.name?.trim().toLowerCase() === oldCourse ||
                c.code?.trim().toLowerCase() === oldCourse ||
                `${c.code} - ${c.name}`.trim().toLowerCase() === oldCourse
            ) || null;
        }

        return null;
    }

    function courseName(item) {
        const course = getTaskCourse(item) ||
            (item.courseId ? findCourse(item.courseId) : null);

        if (course) return `${course.code} - ${course.name}`;

        return item.course || "No course";
    }

    function tasksForCourse(course) {
        return data.tasks.filter(t => {
            const linkedCourse = getTaskCourse(t);
            return linkedCourse?.id === course.id;
        });
    }

    /* =====================================================
       COURSE FORM
       ===================================================== */

    function courseForm(item, done, del) {
        openModal(
            item ? "Edit course" : "Add course",
            "Keep your enrolled subjects organized.",

            [
                {
                    name: "code",
                    label: "Course code",
                    required: true,
                    placeholder: "e.g. IT 101"
                },
                {
                    name: "name",
                    label: "Course name",
                    required: true,
                    placeholder: "e.g. Introduction to Computing"
                },
                {
                    name: "instructor",
                    label: "Instructor",
                    placeholder: "Teacher name"
                },
                {
                    name: "description",
                    label: "Description",
                    type: "textarea",
                    full: true,
                    placeholder: "Short description"
                }
            ],

            item || {},

            done,
            del
        );
    }

    /* =====================================================
       SCHEDULE FORM
       ===================================================== */

    function scheduleForm(item, done) {
        const options = courseOptions().filter(o => o.value !== "");

        if (!options.length) {
            alert("Please add a course before adding a class.");
            return;
        }

        openModal(
            item ? "Edit class" : "Add class",
            "Add a class to your weekly timetable.",

            [
                {
                    name: "courseId",
                    label: "Course",
                    type: "select",
                    required: true,
                    options: courseOptions()
                },
                {
                    name: "day",
                    label: "Day",
                    type: "select",
                    required: true,
                    options: DAYS.map(d => ({
                        value: d,
                        label: d
                    }))
                },
                {
                    name: "start",
                    label: "Start time",
                    type: "time",
                    required: true
                },
                {
                    name: "end",
                    label: "End time",
                    type: "time",
                    required: true
                },
                {
                    name: "room",
                    label: "Room / location",
                    placeholder: "e.g. Lab 2"
                },
                {
                    name: "instructor",
                    label: "Instructor",
                    placeholder: "Optional"
                }
            ],

            item || {},

            values => {
                if (values.end <= values.start) {
                    alert("End time must be later than start time.");
                    return false;
                }

                const course = findCourse(values.courseId);

                if (!course) {
                    alert("Please select a valid course.");
                    return false;
                }

                values.course = course.name;

                done(values);
            }
        );
    }

    /* =====================================================
       TASK FORM
       ===================================================== */

    function taskForm(item, done) {
        const options = courseOptions();

        if (data.courses.length === 0) {
            alert("Please add a course before adding a task.");
            return;
        }

        const existingCourse = item ? getTaskCourse(item) : null;

        const startingValues = {
            ...(item || {}),
            courseId: item
                ? (existingCourse?.id || "")
                : "",
            priority: item?.priority || "Medium"
        };

        openModal(
            item ? "Edit task" : "Add task",
            "Track assignments, activities, and deadlines.",

            [
                {
                    name: "title",
                    label: "Task title",
                    required: true,
                    placeholder: "e.g. Java activity",
                    full: true
                },
                {
                    name: "courseId",
                    label: "Course",
                    type: "select",
                    required: true,
                    options
                },
                {
                    name: "due",
                    label: "Due date",
                    type: "date"
                },
                {
                    name: "priority",
                    label: "Priority",
                    type: "select",
                    options: [
                        { value: "Low", label: "Low" },
                        { value: "Medium", label: "Medium" },
                        { value: "High", label: "High" }
                    ]
                },
                {
                    name: "notes",
                    label: "Notes",
                    type: "textarea",
                    full: true,
                    placeholder: "Additional details"
                }
            ],

            startingValues,

            values => {
                const course = findCourse(values.courseId);

                if (!course) {
                    alert("Please select a course for this task.");
                    return false;
                }

                values.course = course.name;

                done(values);
            }
        );
    }

    /* =====================================================
       COURSE DETAILS AND PROGRESS
       ===================================================== */

    function showCourseDetails(course) {
        const tasks = tasksForCourse(course);

        const classes = data.schedule.filter(s =>
            s.courseId === course.id
        );

        const completed = tasks.filter(t => t.completed).length;
        const pending = tasks.length - completed;

        const percent = tasks.length
            ? Math.round((completed / tasks.length) * 100)
            : 0;

        const overdue = tasks.filter(t =>
            !t.completed && t.due && t.due < today()
        ).length;

        const overlay = document.createElement("div");
        overlay.className = "zt-overlay";

        overlay.innerHTML = `
            <section class="zt-modal" role="dialog" aria-modal="true">

                <h2>${esc(course.name)}</h2>

                <p class="zt-muted">
                    ${esc(course.code)} · ${esc(course.instructor || "No instructor specified")}
                </p>

                <p style="font-size:12px;line-height:1.6;">
                    ${esc(course.description || "No course description added.")}
                </p>

                <div class="zt-detail-section">
                    <h3>Task progress</h3>

                    <div style="display:flex;justify-content:space-between;font-size:12px;">
                        <strong>${percent}% completed</strong>
                        <span>${completed} of ${tasks.length} tasks</span>
                    </div>

                    <div class="zt-progress-track">
                        <div class="zt-progress-fill" style="width:${percent}%"></div>
                    </div>

                    <div class="zt-detail-item">
                        Completed tasks: <strong>${completed}</strong>
                    </div>

                    <div class="zt-detail-item">
                        Pending tasks: <strong>${pending}</strong>
                    </div>

                    <div class="zt-detail-item">
                        Overdue tasks: <strong>${overdue}</strong>
                    </div>
                </div>

                <div class="zt-detail-section">
                    <h3>Tasks</h3>

                    ${
                        tasks.length
                            ? tasks.map(t => `
                                <div class="zt-detail-item">
                                    <strong>${esc(t.title)}</strong>

                                    <div class="zt-meta">
                                        ${t.completed ? "Completed" : "Pending"}
                                        · Due: ${dateLabel(t.due)}
                                        · ${esc(t.priority || "Medium")} priority
                                    </div>
                                </div>
                            `).join("")
                            : `<p class="zt-meta">No tasks assigned to this course yet.</p>`
                    }
                </div>

                <div class="zt-detail-section">
                    <h3>Class schedule</h3>

                    ${
                        classes.length
                            ? classes
                                .sort((a, b) =>
                                    DAYS.indexOf(a.day) - DAYS.indexOf(b.day) ||
                                    a.start.localeCompare(b.start)
                                )
                                .map(s => `
                                    <div class="zt-detail-item">
                                        <strong>${esc(s.day)}</strong>

                                        <div class="zt-meta">
                                            ${timeLabel(s.start)} – ${timeLabel(s.end)}
                                            ${s.room ? ` · ${esc(s.room)}` : ""}
                                        </div>
                                    </div>
                                `).join("")
                            : `<p class="zt-meta">No classes scheduled for this course yet.</p>`
                    }
                </div>

                <div class="zt-actions">
                    <button class="zt-btn zt-secondary" data-close>
                        Close
                    </button>
                </div>

            </section>
        `;

        document.body.append(overlay);

        $("[data-close]", overlay).onclick = () => overlay.remove();

        overlay.onclick = e => {
            if (e.target === overlay) overlay.remove();
        };
    }

    /* =====================================================
       RENDER COURSES
       ===================================================== */

    function renderCourses() {
        const grid = $(".course-grid");

        if (!grid) return;

        grid.innerHTML = "";

        const count = $(".course-summary h2");

        if (count) {
            count.textContent = data.courses.length;
        }

        if (!data.courses.length) {
            grid.innerHTML = `
                <div class="zt-empty">
                    No courses added yet.
                    Select "Add course" to get started.
                </div>
            `;
        }

        data.courses.forEach((c, i) => {
            const card = document.createElement("article");
            card.className = "course-card";

            const tasks = tasksForCourse(c);

            const completed = tasks.filter(t => t.completed).length;

            const percent = tasks.length
                ? Math.round(completed / tasks.length * 100)
                : 0;

            card.innerHTML = `
                <div class="course-icon ${COLORS[i % 3]}">▤</div>

                <p class="course-code">${esc(c.code)}</p>

                <h3>${esc(c.name)}</h3>

                <p class="course-description">
                    ${esc(c.description || "No description added.")}
                </p>

                <div class="course-details">
                    <span>Instructor</span>
                    <strong>${esc(c.instructor || "Not specified")}</strong>
                </div>

                <div style="margin-top:14px;font-size:11px;">
                    <strong>${percent}%</strong> task progress

                    <div class="zt-progress-track">
                        <div class="zt-progress-fill" style="width:${percent}%"></div>
                    </div>

                    <span>${completed} of ${tasks.length} tasks completed</span>
                </div>

                <a href="#" class="course-link">View details →</a>
            `;

            $(".course-link", card).onclick = e => {
                e.preventDefault();
                showCourseDetails(c);
            };

            const editButton = document.createElement("div");
            editButton.className = "zt-course-actions";

            editButton.innerHTML = `
                <button class="zt-small" type="button">Edit</button>
                <button class="zt-small" type="button">Delete</button>
            `;

            editButton.children[0].onclick = () =>
                courseForm(c, values => {
                    Object.assign(c, values);

                    save();
                    refresh();
                });

            editButton.children[1].onclick = () => {
                if (!confirm("Delete this course?")) return;

                data.tasks.forEach(t => {
                    const linkedCourse = getTaskCourse(t);

                    if (linkedCourse?.id === c.id) {
                        t.courseId = "";
                        t.course = "";
                    }
                });

                data.schedule.forEach(s => {
                    if (s.courseId === c.id) {
                        s.courseId = "";
                        s.course = "";
                    }
                });

                data.courses = data.courses.filter(x => x.id !== c.id);

                save();
                refresh();
            };

            card.append(editButton);
            grid.append(card);
        });

        const aside = $(".right-sidebar .upcoming-empty");

        if (aside) {
            aside.innerHTML = data.courses.length
                ? `
                    <span class="empty-icon">▤</span>
                    <h3>${data.courses.length} course${data.courses.length === 1 ? "" : "s"} organized</h3>
                    <p>Your enrolled courses are ready to manage.</p>
                `
                : `
                    <span class="empty-icon">▤</span>
                    <h3>No courses yet</h3>
                    <p>Your added courses will appear here.</p>
                `;
        }
    }

    /* =====================================================
       RENDER SCHEDULE
       ===================================================== */

    function renderSchedule() {
        const card = $(".schedule-card");

        if (!card) return;

        const rows = $$(".day-row", card);

        data.schedule.sort((a, b) =>
            a.start.localeCompare(b.start)
        );

        rows.forEach(row => {
            const day = $(".day-name span", row)?.textContent.trim();
            const content = $(".day-content", row);

            if (!content) return;

            const entries = data.schedule
                .filter(x => x.day === day)
                .sort((a, b) => a.start.localeCompare(b.start));

            content.innerHTML = "";

            if (!entries.length) {
                content.innerHTML = `
                    <div class="empty-day">No classes scheduled</div>
                `;

                return;
            }

            entries.forEach(item => {
                const block = document.createElement("div");
                block.className = "zt-class";

                block.innerHTML = `
                    <div>
                        <strong>${esc(courseName(item))}</strong>

                        <span>
                            ${timeLabel(item.start)} – ${timeLabel(item.end)}
                            ${item.room ? ` · ${esc(item.room)}` : ""}
                            ${item.instructor ? ` · ${esc(item.instructor)}` : ""}
                        </span>
                    </div>
                `;

                const actions = document.createElement("div");
                actions.className = "zt-item-actions";

                actions.innerHTML = `
                    <button class="zt-small" type="button">Edit</button>
                    <button class="zt-small" type="button">Delete</button>
                `;

                actions.children[0].onclick = () =>
                    scheduleForm(item, values => {
                        Object.assign(item, values);

                        save();
                        refresh();
                    });

                actions.children[1].onclick = () => {
                    if (!confirm("Delete this class?")) return;

                    data.schedule = data.schedule.filter(
                        x => x.id !== item.id
                    );

                    save();
                    refresh();
                };

                block.append(actions);
                content.append(block);
            });
        });

        const summary = $$(".schedule-summary .summary-item h2");

        if (summary.length) {
            summary[0].textContent = data.schedule.length;

            const days = new Set(data.schedule.map(x => x.day));

            summary[1].textContent = days.size;
            summary[2].textContent = 7 - days.size;
        }

        const aside = $(".right-sidebar .upcoming-empty");

        if (aside) {
            const next = data.schedule[0];

            aside.innerHTML = next
                ? `
                    <span class="empty-icon">▦</span>
                    <h3>${esc(courseName(next))}</h3>
                    <p>
                        ${esc(next.day)} ·
                        ${timeLabel(next.start)}–${timeLabel(next.end)}
                    </p>
                `
                : `
                    <span class="empty-icon">▦</span>
                    <h3>No upcoming classes</h3>
                    <p>Your next classes will appear here.</p>
                `;
        }
    }

    /* =====================================================
       RENDER TASKS
       ===================================================== */

    function renderTasks() {
        const list = $(".task-list");

        if (!list) return;

        const pending = data.tasks.filter(t => !t.completed);
        const completed = data.tasks.filter(t => t.completed);

        const overdue = pending.filter(t =>
            t.due && t.due < today()
        );

        const nums = $$(".task-summary .summary-card h2");

        if (nums.length) {
            nums[0].textContent = pending.length;
            nums[1].textContent = completed.length;
            nums[2].textContent = overdue.length;
        }

        list.innerHTML = "";

        const shown = data.tasks
            .filter(t =>
                taskFilter === "All" ||
                (taskFilter === "Pending" ? !t.completed : t.completed)
            )
            .sort((a, b) =>
                (a.due || "9999").localeCompare(b.due || "9999")
            );

        if (!shown.length) {
            list.innerHTML = `
                <div class="empty-tasks">
                    <span class="empty-task-icon">✓</span>
                    <h3>No ${taskFilter.toLowerCase()} tasks</h3>
                    <p>Your tasks will appear here once added.</p>
                    <button class="add-button" type="button">+ Add task</button>
                </div>
            `;

            $(".empty-tasks .add-button", list).onclick = () =>
                taskForm(null, values => {
                    data.tasks.push({
                        ...values,
                        id: uid(),
                        completed: false
                    });

                    save();
                    refresh();
                });
        }

        shown.forEach(t => {
            const item = document.createElement("article");

            item.className = `zt-task ${t.completed ? "done" : ""}`;

            item.innerHTML = `
                <input
                    type="checkbox"
                    aria-label="Mark task complete"
                    ${t.completed ? "checked" : ""}
                >

                <div class="zt-task-main">
                    <div class="zt-task-title">${esc(t.title)}</div>

                    <div class="zt-meta">
                        ${esc(courseName(t))}
                        · Due: ${dateLabel(t.due)}
                        · ${esc(t.priority || "Medium")} priority

                        ${
                            t.due && t.due < today() && !t.completed
                                ? ' · <strong style="color:#c65b45">Overdue</strong>'
                                : ""
                        }

                        ${t.notes ? `<br>${esc(t.notes)}` : ""}
                    </div>
                </div>
            `;

            $("input", item).onchange = e => {
                t.completed = e.target.checked;

                save();
                refresh();
            };

            addActions(
                item,

                () => taskForm(t, values => {
                    Object.assign(t, values);

                    save();
                    refresh();
                }),

                () => {
                    data.tasks = data.tasks.filter(
                        x => x.id !== t.id
                    );

                    save();
                    refresh();
                }
            );

            list.append(item);
        });

        $$(".task-filter button").forEach(btn => {
            const label = btn.textContent.trim();

            btn.classList.toggle(
                "filter-active",
                label === taskFilter
            );

            btn.onclick = () => {
                taskFilter = label;
                renderTasks();
            };
        });

        const important = $(".right-sidebar .upcoming-empty");

        if (important) {
            const upcoming = pending
                .filter(t => t.due)
                .sort((a, b) => a.due.localeCompare(b.due))
                .slice(0, 4);

            important.innerHTML = upcoming.length
                ? upcoming.map(t => `
                    <div class="zt-upcoming priority-${priorityClass(t.priority)}">
                        <strong>${esc(t.title)}</strong>
                        <span class="zt-priority-label">${esc(t.priority || "Medium")} priority</span>
                        <div class="zt-meta">
                            ${esc(courseName(t))} · ${dateLabel(t.due)}
                        </div>
                    </div>
                `).join("")
                : `
                    <span class="empty-icon">✓</span>
                    <h3>All caught up!</h3>
                    <p>Your upcoming tasks will appear here.</p>
                `;
        }
    }

    /* =====================================================
       HOME PAGE
       ===================================================== */

    function renderHome() {
        const stats = $$(".stat-number");

        if (stats.length >= 3) {
            stats[0].textContent = data.courses.length;

            stats[1].textContent =
                data.tasks.filter(t => !t.completed).length;

            stats[2].textContent =
                data.tasks.filter(t => t.completed).length;
        }

        const total = data.tasks.length;

        const done = data.tasks.filter(
            t => t.completed
        ).length;

        const percent = total
            ? Math.round(done / total * 100)
            : 0;

        const ring = $(".progress-ring");

        if (ring) {
            ring.innerHTML = `<span>${percent}%</span>`;

            ring.style.background =
                `conic-gradient(#269b78 ${percent * 3.6}deg, ${data.settings.theme === "dark" ? "#35404d" : "#e9edf2"} 0deg)`;
        }

        const progress = $(".empty-progress");

        if (progress) {
            const heading = $("h4", progress);
            const p = $("p", progress);

            if (heading) {
                heading.textContent = total
                    ? "Your task progress"
                    : "Your progress starts here";
            }

            if (p) {
                p.textContent = total
                    ? `${done} of ${total} tasks completed.`
                    : "Add tasks and mark them complete to see your progress.";
            }
        }

        // UPDATE THE LOGGED-IN USER'S PROFILE PICTURE.
        const profileImage = $(".profile-avatar img");

        if (profileImage) {
            profileImage.src =
                data.profile.pfp || "ASSETS/ProfileImage.jpg";

            profileImage.alt =
                `${data.profile.name}'s profile picture`;
        }

        // UPDATE THE STUDENT PROFILE DETAILS.
        const profile = $(".profile-details");

        if (profile) {
            const h = $("h3", profile);

            if (h) {
                h.textContent = data.profile.name;
            }

            const p = $(".profile-course", profile);

            if (p) {
                p.textContent = data.profile.program;
            }

            const tags = $$(".profile-tags span", profile);

            if (tags[0]) {
                tags[0].textContent = `Section: ${data.profile.section}`;
            }

            if (tags[1]) {
                tags[1].textContent = `Year Level: ${data.profile.year}`;
            }
        }

        const nextBox = $(".next-class-empty");

        if (nextBox) {
            const dayNow = (new Date().getDay() + 6) % 7;

            const ordered = [...data.schedule].sort((a, b) =>
                ((DAYS.indexOf(a.day) - dayNow + 7) % 7) -
                ((DAYS.indexOf(b.day) - dayNow + 7) % 7) ||
                a.start.localeCompare(b.start)
            );

            const next = ordered[0];

            nextBox.innerHTML = next
                ? `
                    <span class="calendar-icon">▦</span>
                    <h4>${esc(courseName(next))}</h4>
                    <p>
                        ${esc(next.day)} ·
                        ${timeLabel(next.start)}–${timeLabel(next.end)}
                    </p>
                `
                : `
                    <span class="calendar-icon">＋</span>
                    <h4>No class added yet</h4>
                    <p>Your upcoming class schedule will appear here.</p>
                `;
        }

        /* =============================================
           UPCOMING TASKS - GROUPED BY COURSE
           ============================================= */

        const upcoming = $(".right-sidebar .upcoming-empty");

        if (upcoming) {
            const items = data.tasks
                .filter(t => !t.completed && t.due)
                .sort((a, b) => a.due.localeCompare(b.due))
                .slice(0, 4);

            if (items.length) {
                const groupedTasks = new Map();

                items.forEach(task => {
                    const groupName = courseName(task);

                    if (!groupedTasks.has(groupName)) {
                        groupedTasks.set(groupName, []);
                    }

                    groupedTasks.get(groupName).push(task);
                });

                upcoming.innerHTML = [...groupedTasks.entries()]
                    .map(([course, tasks]) => `
                        <div class="zt-upcoming-group">

                            <div class="zt-upcoming-course">
                                ${esc(course)}
                            </div>

                            ${tasks.map(task => `
                                <div class="zt-upcoming priority-${priorityClass(task.priority)}">
                                    <strong>${esc(task.title)}</strong>
                                    <span class="zt-priority-label">${esc(task.priority || "Medium")} priority</span>
                                    <div class="zt-meta">
                                        ${dateLabel(task.due)}
                                    </div>
                                </div>
                            `).join("")}

                        </div>
                    `).join("");
            } else {
                upcoming.innerHTML = `
                    <span class="empty-icon">✓</span>
                    <h3>You're all caught up!</h3>
                    <p>When you add tasks, your upcoming deadlines will show here.</p>
                `;
            }
        }
    }

    /* =====================================================
       PROFILE WITH PICTURE UPLOAD
       ===================================================== */

    function isProfileComplete() {
        if (!data?.profile) return false;
        const nameCount = (String(data.profile.name || "").match(/[\p{L}]/gu) || []).length;
        const programCount = (String(data.profile.program || "").match(/[\p{L}\p{N}]/gu) || []).length;
        const sectionCount = (String(data.profile.section || "").match(/[\p{L}\p{N}]/gu) || []).length;
        const program = String(data.profile.program || "").trim();
        const section = String(data.profile.section || "").trim();
        const allowed = /^[\p{L}\p{N}\s&()./-]+$/u;
        return nameCount >= 3 &&
            programCount >= 3 && sectionCount >= 3 &&
            allowed.test(program) && allowed.test(section) &&
            program !== "Your Course / Program" && section !== "Your Section";
    }

    function profileModal(required = false) {
        injectStyles();

        const overlay = document.createElement("div");
        overlay.className = "zt-overlay";

        const currentPicture =
            data.profile.pfp || "ASSETS/ProfileImage.jpg";

        overlay.innerHTML = `
            <section class="zt-modal" role="dialog" aria-modal="true">

                <h2>Student profile</h2>

                <p class="zt-muted">
                    Update your profile information and profile picture.
                </p>

                <div style="
                    display:flex;
                    flex-direction:column;
                    align-items:center;
                    gap:12px;
                    margin-bottom:22px;
                ">

                    <img
                        id="zt-profile-preview"
                        src="${esc(currentPicture)}"
                        alt="Profile picture preview"
                        style="
                            width:110px;
                            height:110px;
                            border-radius:50%;
                            object-fit:cover;
                            border:3px solid #e7eaf0;
                        "
                    >

                    <label
                        for="zt-profile-upload"
                        class="zt-btn zt-primary"
                        style="cursor:pointer;"
                    >
                        Choose profile picture
                    </label>

                    <input
                        type="file"
                        id="zt-profile-upload"
                        accept="image/*"
                        style="display:none;"
                    >

                    <button
                        type="button"
                        class="zt-btn zt-danger"
                        id="zt-remove-picture"
                    >
                        Remove picture
                    </button>

                    <p style="
                        font-size:10px;
                        color:#8993a1;
                        text-align:center;
                    ">
                        Select an image up to 1 MB.
                    </p>
                    <p id="zt-picture-error" class="zt-profile-error" role="alert" aria-live="polite"></p>

                </div>

                <p id="zt-profile-general-error" class="zt-profile-error" role="alert" aria-live="polite"></p>

                <form class="zt-form" id="zt-profile-form" novalidate>

                    <div class="zt-field full">
                        <label>Full name</label>
                        <input
                            name="name"
                            type="text"
                            required
                            minlength="3"
                            pattern="[\p{L}\s.'-]+"
                            title="Use letters only (spaces, apostrophes, periods, and hyphens are allowed), with at least 3 letters."
                            value="${esc(data.profile.name)}"
                            aria-describedby="zt-name-error"
                        >
                        <small id="zt-name-error" class="zt-field-error" role="alert" aria-live="polite"></small>
                    </div>

                    <div class="zt-field full">
                        <label>Course / Program</label>
                        <input
                            name="program"
                            type="text"
                            required
                            minlength="3"
                            value="${esc(data.profile.program)}"
                            aria-describedby="zt-program-error"
                        >
                        <small id="zt-program-error" class="zt-field-error" role="alert" aria-live="polite"></small>
                    </div>

                    <div class="zt-field">
                        <label>Section</label>
                        <input
                            name="section"
                            type="text"
                            required
                            minlength="3"
                            value="${esc(data.profile.section)}"
                            aria-describedby="zt-section-error"
                        >
                        <small id="zt-section-error" class="zt-field-error" role="alert" aria-live="polite"></small>
                    </div>

                    <div class="zt-field">
                        <label>Year level</label>
                        <input
                            name="year"
                            type="text"
                            inputmode="numeric"
                            pattern="[0-9]*"
                            title="Enter numbers only."
                            value="${esc(data.profile.year)}"
                            aria-describedby="zt-year-error"
                        >
                        <small id="zt-year-error" class="zt-field-error" role="alert" aria-live="polite"></small>
                    </div>

                </form>

                <div class="zt-actions">

                    ${required ? "" : `
                    <button
                        type="button"
                        class="zt-btn zt-secondary"
                        id="zt-profile-cancel"
                    >
                        Cancel
                    </button>
                    `}

                    <button
                        type="button"
                        class="zt-btn zt-primary"
                        id="zt-profile-save"
                    >
                        Save changes
                    </button>

                </div>

            </section>
        `;

        document.body.append(overlay);

        const preview = $("#zt-profile-preview", overlay);
        const upload = $("#zt-profile-upload", overlay);
        const nameInput = $("[name=\"name\"]", overlay);
        const yearInput = $("[name=\"year\"]", overlay);

        const programInput = $("[name=\"program\"]", overlay);
        const sectionInput = $("[name=\"section\"]", overlay);
        const fieldError = (field, message) => {
            const error = $("#zt-" + field.name + "-error", overlay);
            field.classList.toggle("zt-invalid", Boolean(message));
            field.setAttribute("aria-invalid", message ? "true" : "false");
            if (error) error.textContent = message || "";
        };

        // Keep profile name letters-only and year level numbers-only.
        nameInput.addEventListener("input", () => {
            nameInput.value = nameInput.value.replace(/[^\p{L}\s.'-]/gu, "");
            validateName();
        });
        yearInput.addEventListener("input", () => {
            yearInput.value = yearInput.value.replace(/\D/g, "");
            validateYear();
        });
        programInput.addEventListener("input", validateProgram);
        sectionInput.addEventListener("input", validateSection);

        function validateName() {
            const count = (nameInput.value.match(/\p{L}/gu) || []).length;
            const message = !nameInput.value.trim()
                ? "Please enter your full name."
                : count < 3 ? "Your name must contain at least 3 letters." : "";
            fieldError(nameInput, message);
            return !message;
        }
        function validateProgram() {
            const count = (programInput.value.match(/[\p{L}\p{N}]/gu) || []).length;
            const message = !programInput.value.trim()
                ? "Please enter your course or program."
                : count < 3
                    ? "Course / Program must contain at least 3 letters or numbers."
                    : /[^\p{L}\p{N}\s&()./-]/u.test(programInput.value)
                        ? "Use letters and numbers only (spaces and basic separators are allowed)."
                        : "";
            fieldError(programInput, message);
            return !message;
        }
        function validateSection() {
            const count = (sectionInput.value.match(/[\p{L}\p{N}]/gu) || []).length;
            const message = !sectionInput.value.trim()
                ? "Please enter your section."
                : count < 3
                    ? "Section must contain at least 3 letters or numbers."
                    : /[^\p{L}\p{N}\s&()./-]/u.test(sectionInput.value)
                        ? "Use letters and numbers only (spaces and basic separators are allowed)."
                        : "";
            fieldError(sectionInput, message);
            return !message;
        }
        function validateYear() {
            const message = yearInput.value && !/^\d+$/.test(yearInput.value)
                ? "Year level must contain numbers only." : "";
            fieldError(yearInput, message);
            return !message;
        }

        let selectedPicture = data.profile.pfp || "";

        // Select and preview a new image.
        upload.addEventListener("change", () => {
            const file = upload.files[0];

            if (!file) return;

            const pictureError = $("#zt-picture-error", overlay);
            pictureError.textContent = "";
            if (!file.type.startsWith("image/")) {
                pictureError.textContent = "Please choose a valid image file.";
                upload.value = "";
                return;
            }

            if (file.size > 1024 * 1024) {
                pictureError.textContent = "Image must be 1 MB or smaller.";
                upload.value = "";
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                selectedPicture = reader.result;
                preview.src = selectedPicture;
            };

            reader.onerror = () => {
                $("#zt-picture-error", overlay).textContent = "Unable to read this image. Please try another one.";
            };

            reader.readAsDataURL(file);
        });

        // Restore the default picture.
        $("#zt-remove-picture", overlay).onclick = () => {
            selectedPicture = "";
            preview.src = "ASSETS/ProfileImage.jpg";
            upload.value = "";
        };

        // A required first-time profile cannot be dismissed.
        const cancelButton = $("#zt-profile-cancel", overlay);
        if (cancelButton) {
            cancelButton.onclick = () => {
                if (!required) overlay.remove();
            };
        }

        overlay.addEventListener("click", e => {
            if (e.target === overlay && !required) {
                overlay.remove();
            }
        });

        // Save profile information and picture.
        $("#zt-profile-save", overlay).onclick = () => {
            const form = $("#zt-profile-form", overlay);

            const generalError = $("#zt-profile-general-error", overlay);
            generalError.textContent = "";

            const isValid = [validateName(), validateProgram(), validateSection(), validateYear()].every(Boolean);
            if (!isValid) {
                const firstInvalid = $(".zt-invalid", form);
                if (firstInvalid) firstInvalid.focus();
                return;
            }

            const values = Object.fromEntries(
                new FormData(form).entries()
            );

            data.profile = {
                ...data.profile,
                ...values,
                pfp: selectedPicture
            };

            try {
                save();
                refresh();
                overlay.remove();
            } catch (error) {
                generalError.textContent =
                    "Your profile could not be saved. Please try a smaller profile picture or free some browser storage, then try again.";
                console.error("S'MINI profile save failed:", error);
            }
        };
    }

    /* =====================================================
       SETTINGS
       ===================================================== */

    function settingsModal() {
        openModal(
            "Settings",
            "Customize your appearance and text size.",

            [
                {
                    name: "theme",
                    label: "Appearance",
                    type: "select",
                    options: [
                        { value: "light", label: "Light mode" },
                        { value: "dark", label: "Dark mode" }
                    ]
                },
                {
                    name: "fontSize",
                    label: "Font size",
                    type: "select",
                    options: [
                        { value: "small", label: "Small" },
                        { value: "medium", label: "Medium" },
                        { value: "large", label: "Large" }
                    ]
                }
            ],

            data.settings,

            values => {
                data.settings.theme = values.theme;
                data.settings.fontSize = values.fontSize;

                save();

                applyTheme();
                applyFontSize();
                refresh();
            }
        );
    }

    /* =====================================================
       APPLY FONT SIZE
       ===================================================== */

    function applyFontSize() {
        document.body.classList.remove(
            "zt-font-small",
            "zt-font-medium",
            "zt-font-large"
        );

        const size = data?.settings?.fontSize || "medium";

        document.body.classList.add(`zt-font-${size}`);
    }

    /* =====================================================
       APPLY THEME
       ===================================================== */

    function applyTheme() {
        const theme = data?.settings?.theme || "light";

        document.body.classList.toggle(
            "zt-dark",
            theme === "dark"
        );
    }

    /* =====================================================
       ACCOUNT BAR
       ===================================================== */

    function addAccountBar() {
        const sidebar = $(".sidebar");

        if (!sidebar || $(".zt-account-bar")) return;

        const bar = document.createElement("div");
        bar.className = "zt-account-bar";

        bar.innerHTML = `
            Logged in as
            <strong>${esc(currentUser)}</strong>

            <button type="button">Log Out</button>
        `;

        $("button", bar).onclick = logout;

        sidebar.append(bar);
    }

    /* =====================================================
       PAGE REFRESH
       ===================================================== */

    function refresh() {
        if (!data) return;

        renderCourses();
        renderSchedule();
        renderTasks();
        renderHome();
    }

    /* =====================================================
       START APPLICATION
       ===================================================== */

    function startApplication() {
        injectStyles();

        if (window.ZTrackerOriginalHTML) {
            document.body.innerHTML = window.ZTrackerOriginalHTML;
        }

        injectStyles();

        applyTheme();
        applyFontSize();

        refresh();

        // Settings buttons.
        $$(".settings-button").forEach(button => {
            button.addEventListener("click", settingsModal);
        });

        // Edit profile button.
        const edit = $(".edit-profile");

        if (edit) {
            edit.addEventListener("click", e => {
                e.preventDefault();
                profileModal();
            });
        }

        const page = document.body.dataset.ztPage;

        // Courses page.
        if (page === "courses") {
            $$(".add-button").forEach(button => {
                button.addEventListener("click", () => {
                    courseForm(null, values => {
                        data.courses.push({
                            ...values,
                            id: uid()
                        });

                        save();
                        refresh();
                    });
                });
            });
        }

        // Schedule page.
        if (page === "schedule") {
            $$(".add-button").forEach(button => {
                button.addEventListener("click", () => {
                    scheduleForm(null, values => {
                        data.schedule.push({
                            ...values,
                            id: uid()
                        });

                        save();
                        refresh();
                    });
                });
            });
        }

        // Tasks page.
        if (page === "tasks") {
            $$(".add-button").forEach(button => {
                button.addEventListener("click", () => {
                    taskForm(null, values => {
                        data.tasks.push({
                            ...values,
                            id: uid(),
                            completed: false
                        });

                        save();
                        refresh();
                    });
                });
            });
        }

        addAccountBar();

        // Require a complete student profile before the user can use the website.
        if (!isProfileComplete()) {
            profileModal(true);
        }
    }

    /* =====================================================
       INITIALIZATION
       ===================================================== */

    function init(page) {
        injectStyles();

        if (!window.ZTrackerOriginalHTML) {
            window.ZTrackerOriginalHTML = document.body.innerHTML;
        }

        document.body.dataset.ztPage = page;

        const savedSession = localStorage.getItem(SESSION_KEY);

        if (savedSession && loadAccount(savedSession)) {
            startApplication();
        } else {
            showAuthScreen("login");
        }

        window.addEventListener("storage", e => {
            if (e.key === DB_KEY && currentUser) {
                loadAccount(currentUser);

                applyTheme();
                applyFontSize();

                refresh();
            }
        });
    }

    /* =====================================================
       GLOBAL ACCESS
       ===================================================== */

    window.ZTracker = {
        init,
        refresh,
        logout
    };

    /* =====================================================
       AUTOMATIC PAGE DETECTION
       ===================================================== */

    function boot() {
        const filename = location.pathname
            .split("/")
            .pop()
            .toLowerCase();

        let page = "home";

        if (filename.includes("courses")) {
            page = "courses";
        }

        if (filename.includes("schedule")) {
            page = "schedule";
        }

        if (filename.includes("tasks")) {
            page = "tasks";
        }

        init(page);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
        boot();
    }

})();
