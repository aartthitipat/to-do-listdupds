/**
 * Daily Checklist App with Username/Password Authentication
 * เว็บแอปเช็กลิสต์รายวัน พร้อมระบบล็อกอินด้วย Username/Password
 * 
 * Features:
 * - สมัครสมาชิก + ล็อกอินด้วย Username/Password
 * - ข้อมูลแยกตาม user (เก็บใน LocalStorage)
 * - เพิ่ม/แก้ไข/ลบงาน
 * - ติ๊กเสร็จงาน
 * - แยกตามวัน (Today/Yesterday/Other)
 * - Progress bar
 * - Dark/Light mode
 * - สถิติย้อนหลัง 7 วัน
 */

// ================================================
// User Authentication (LocalStorage)
// ================================================

// โหลดข้อมูลผู้ใช้ทั้งหมด
function loadUsers() {
    const saved = localStorage.getItem('dailyChecklist_users');
    return saved ? JSON.parse(saved) : {};
}

// บันทึกข้อมูลผู้ใช้
function saveUsers(users) {
    localStorage.setItem('dailyChecklist_users', JSON.stringify(users));
}

// โหลด session ปัจจุบัน
function loadCurrentSession() {
    const saved = localStorage.getItem('dailyChecklist_session');
    return saved ? JSON.parse(saved) : null;
}

// บันทึก session
function saveCurrentSession(username) {
    localStorage.setItem('dailyChecklist_session', JSON.stringify({ username }));
}

// ลบ session
function clearCurrentSession() {
    localStorage.removeItem('dailyChecklist_session');
}

// สมัครสมาชิก
function registerUser(username, password) {
    const users = loadUsers();

    // ตรวจสอบว่า username มีอยู่แล้วหรือไม่
    if (users[username.toLowerCase()]) {
        return { success: false, error: 'ชื่อผู้ใช้นี้มีอยู่แล้ว' };
    }

    // สร้างผู้ใช้ใหม่
    users[username.toLowerCase()] = {
        username: username,
        password: btoa(password), // encode password (not secure, but simple)
        createdAt: new Date().toISOString()
    };

    saveUsers(users);
    return { success: true };
}

// ล็อกอิน
function loginUser(username, password) {
    const users = loadUsers();
    const user = users[username.toLowerCase()];

    if (!user) {
        return { success: false, error: 'ไม่พบชื่อผู้ใช้นี้' };
    }

    if (user.password !== btoa(password)) {
        return { success: false, error: 'รหัสผ่านไม่ถูกต้อง' };
    }

    return { success: true, user };
}

// Current user
let currentUser = null;

// ================================================
// Data Management
// ================================================

// สร้าง key สำหรับ LocalStorage ที่ unique ต่อ user
function getUserStorageKey() {
    if (!currentUser) return 'dailyChecklist_tasks';
    return `dailyChecklist_tasks_${currentUser.toLowerCase()}`;
}

// โหลดข้อมูลจาก LocalStorage
function loadTasks() {
    const saved = localStorage.getItem(getUserStorageKey());
    return saved ? JSON.parse(saved) : [];
}

// บันทึกข้อมูลลง LocalStorage
function saveTasks(tasks) {
    localStorage.setItem(getUserStorageKey(), JSON.stringify(tasks));
}

// โหลด Theme
function loadTheme() {
    return localStorage.getItem('dailyChecklist_theme') || 'light';
}

// บันทึก Theme
function saveTheme(theme) {
    localStorage.setItem('dailyChecklist_theme', theme);
}

// ตัวแปร Global
let tasks = [];
let currentEditId = null;

// ================================================
// UI State Management
// ================================================

function showLoginScreen() {
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('mainHeader').classList.add('hidden');
    document.getElementById('mainContent').classList.add('hidden');
    document.getElementById('mainFooter').classList.add('hidden');
}

function showMainApp() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('mainHeader').classList.remove('hidden');
    document.getElementById('mainContent').classList.remove('hidden');
    document.getElementById('mainFooter').classList.remove('hidden');
}

function updateUserInfo() {
    if (currentUser) {
        const userAvatarText = document.getElementById('userAvatarText');
        const userName = document.getElementById('userName');

        userAvatarText.textContent = currentUser.charAt(0).toUpperCase();
        userName.textContent = currentUser;
    }
}

function switchAuthTab(tab) {
    const loginTab = document.getElementById('loginTab');
    const registerTab = document.getElementById('registerTab');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (tab === 'login') {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    } else {
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
    }

    // Clear errors
    document.getElementById('loginError').textContent = '';
    document.getElementById('registerError').textContent = '';
}

// ================================================
// Authentication Handlers
// ================================================

function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');

    if (!username || !password) {
        errorEl.textContent = 'กรุณากรอกข้อมูลให้ครบ';
        return;
    }

    const result = loginUser(username, password);

    if (result.success) {
        currentUser = username;
        tasks = loadTasks();
        saveCurrentSession(username);
        updateUserInfo();
        showMainApp();
        renderAll();

        // Clear form
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
        errorEl.textContent = '';
    } else {
        errorEl.textContent = result.error;
    }
}

function handleRegister(e) {
    e.preventDefault();

    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const errorEl = document.getElementById('registerError');

    if (!username || !password || !confirmPassword) {
        errorEl.textContent = 'กรุณากรอกข้อมูลให้ครบ';
        return;
    }

    if (username.length < 3) {
        errorEl.textContent = 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร';
        return;
    }

    if (password.length < 4) {
        errorEl.textContent = 'รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร';
        return;
    }

    if (password !== confirmPassword) {
        errorEl.textContent = 'รหัสผ่านไม่ตรงกัน';
        return;
    }

    const result = registerUser(username, password);

    if (result.success) {
        // Auto login after register
        currentUser = username;
        tasks = [];
        saveTasks(tasks);
        saveCurrentSession(username);
        updateUserInfo();
        showMainApp();
        renderAll();

        // Clear form
        document.getElementById('registerUsername').value = '';
        document.getElementById('registerPassword').value = '';
        document.getElementById('confirmPassword').value = '';
        errorEl.textContent = '';
    } else {
        errorEl.textContent = result.error;
    }
}

function handleLogout() {
    if (confirm('ต้องการออกจากระบบหรือไม่?')) {
        currentUser = null;
        tasks = [];
        clearCurrentSession();
        showLoginScreen();
    }
}

// Check existing session on page load
function checkExistingSession() {
    const session = loadCurrentSession();

    if (session && session.username) {
        const users = loadUsers();
        if (users[session.username.toLowerCase()]) {
            currentUser = session.username;
            tasks = loadTasks();
            updateUserInfo();
            showMainApp();
            renderAll();
            return true;
        }
    }

    showLoginScreen();
    return false;
}

// ================================================
// Date Utilities
// ================================================

function getToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function getYesterday() {
    const today = getToday();
    return new Date(today.getTime() - 24 * 60 * 60 * 1000);
}

function isSameDay(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
}

function isToday(date) {
    return isSameDay(date, getToday());
}

function isYesterday(date) {
    return isSameDay(date, getYesterday());
}

function formatDate(date) {
    const d = new Date(date);
    const options = { day: 'numeric', month: 'short' };
    return d.toLocaleDateString('th-TH', options);
}

function getDayName(date) {
    const d = new Date(date);
    const days = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
    return days[d.getDay()];
}

// ================================================
// Task Operations
// ================================================

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function addTask(text) {
    const task = {
        id: generateId(),
        text: text.trim(),
        completed: false,
        createdAt: new Date().toISOString()
    };
    tasks.unshift(task);
    saveTasks(tasks);
    renderAll();
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks(tasks);
        renderAll();
    }
}

function editTask(id, newText) {
    const task = tasks.find(t => t.id === id);
    if (task && newText.trim()) {
        task.text = newText.trim();
        saveTasks(tasks);
        renderAll();
    }
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks(tasks);
    renderAll();
}

function resetToday() {
    if (confirm('คุณแน่ใจหรือไม่ที่จะลบงานวันนี้ทั้งหมด?')) {
        tasks = tasks.filter(t => !isToday(t.createdAt));
        saveTasks(tasks);
        renderAll();
    }
}

function clearOldTasks() {
    if (confirm('คุณแน่ใจหรือไม่ที่จะลบงานเก่าทั้งหมด?')) {
        tasks = tasks.filter(t => isToday(t.createdAt) || isYesterday(t.createdAt));
        saveTasks(tasks);
        renderAll();
    }
}

// ================================================
// Filter Tasks by Date
// ================================================

function getTodayTasks() {
    return tasks.filter(t => isToday(t.createdAt));
}

function getYesterdayTasks() {
    return tasks.filter(t => isYesterday(t.createdAt));
}

function getOtherTasks() {
    return tasks.filter(t => !isToday(t.createdAt) && !isYesterday(t.createdAt));
}

// ================================================
// Render Functions
// ================================================

function createTaskHTML(task) {
    const li = document.createElement('li');
    li.className = `task-item${task.completed ? ' completed' : ''}`;
    li.dataset.id = task.id;

    li.innerHTML = `
        <label class="task-checkbox">
            <input type="checkbox" ${task.completed ? 'checked' : ''}>
            <span class="checkbox-custom"></span>
        </label>
        <span class="task-text">${escapeHTML(task.text)}</span>
        <span class="task-date">${formatDate(task.createdAt)}</span>
        <div class="task-actions">
            <button class="edit-btn" title="แก้ไข">✏️</button>
            <button class="delete-btn" title="ลบ">🗑️</button>
        </div>
    `;

    const checkbox = li.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const editBtn = li.querySelector('.edit-btn');
    editBtn.addEventListener('click', () => openEditModal(task.id, task.text));

    const deleteBtn = li.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => {
        if (confirm('ลบงานนี้หรือไม่?')) {
            deleteTask(task.id);
        }
    });

    return li;
}

function renderTasks() {
    const todayList = document.getElementById('todayTasks');
    const yesterdayList = document.getElementById('yesterdayTasks');
    const otherList = document.getElementById('otherTasks');

    const todayGroup = document.getElementById('todayGroup');
    const yesterdayGroup = document.getElementById('yesterdayGroup');
    const otherGroup = document.getElementById('otherGroup');

    todayList.innerHTML = '';
    yesterdayList.innerHTML = '';
    otherList.innerHTML = '';

    const todayTasks = getTodayTasks();
    todayTasks.forEach(task => {
        todayList.appendChild(createTaskHTML(task));
    });
    todayGroup.classList.toggle('empty', todayTasks.length === 0);

    const yesterdayTasks = getYesterdayTasks();
    yesterdayTasks.forEach(task => {
        yesterdayList.appendChild(createTaskHTML(task));
    });
    yesterdayGroup.classList.toggle('empty', yesterdayTasks.length === 0);

    const otherTasks = getOtherTasks();
    otherTasks.forEach(task => {
        otherList.appendChild(createTaskHTML(task));
    });
    otherGroup.classList.toggle('empty', otherTasks.length === 0);
}

function updateProgress() {
    const todayTasks = getTodayTasks();
    const completedCount = todayTasks.filter(t => t.completed).length;
    const totalCount = todayTasks.length;

    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const progressText = document.getElementById('progressText');
    const progressFill = document.getElementById('progressFill');
    const progressDetail = document.getElementById('progressDetail');

    progressText.textContent = `${percentage}%`;
    progressFill.style.width = `${percentage}%`;

    if (totalCount === 0) {
        progressDetail.textContent = 'ยังไม่มีงานสำหรับวันนี้';
    } else if (completedCount === totalCount) {
        progressDetail.textContent = `🎉 ยอดเยี่ยม! ทำครบ ${totalCount} งานแล้ว!`;
    } else {
        progressDetail.textContent = `เสร็จแล้ว ${completedCount} จาก ${totalCount} งาน`;
    }
}

function renderStatistics() {
    const statsGrid = document.getElementById('statsGrid');
    const statsSummary = document.getElementById('statsSummary');

    statsGrid.innerHTML = '';

    const today = getToday();
    let totalCompleted = 0;
    let totalTasks = 0;

    for (let i = 6; i >= 0; i--) {
        const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
        const dayTasks = tasks.filter(t => isSameDay(t.createdAt, date));
        const completed = dayTasks.filter(t => t.completed).length;
        const total = dayTasks.length;

        totalCompleted += completed;
        totalTasks += total;

        const statDay = document.createElement('div');
        statDay.className = `stat-day${i === 0 ? ' today' : ''}`;
        statDay.innerHTML = `
            <div class="stat-day-name">${getDayName(date)}</div>
            <div class="stat-day-date">${date.getDate()}</div>
            <div class="stat-day-count">${completed}</div>
            <div class="stat-day-total">/${total}</div>
        `;
        statsGrid.appendChild(statDay);
    }

    const completionRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;

    statsSummary.innerHTML = `
        <div class="summary-item">
            <div class="summary-value">${totalCompleted}</div>
            <div class="summary-label">งานเสร็จ</div>
        </div>
        <div class="summary-item">
            <div class="summary-value">${totalTasks}</div>
            <div class="summary-label">งานทั้งหมด</div>
        </div>
        <div class="summary-item">
            <div class="summary-value">${completionRate}%</div>
            <div class="summary-label">อัตราสำเร็จ</div>
        </div>
    `;
}

function renderAll() {
    renderTasks();
    updateProgress();
    renderStatistics();
}

// ================================================
// Theme Management
// ================================================

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

// ================================================
// Modal Functions
// ================================================

function openEditModal(id, text) {
    currentEditId = id;
    const modal = document.getElementById('editModal');
    const input = document.getElementById('editInput');

    input.value = text;
    modal.classList.add('active');
    input.focus();
    input.select();
}

function closeEditModal() {
    currentEditId = null;
    const modal = document.getElementById('editModal');
    modal.classList.remove('active');
}

function handleEditSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('editInput');
    if (currentEditId && input.value.trim()) {
        editTask(currentEditId, input.value);
        closeEditModal();
    }
}

// ================================================
// Utility Functions
// ================================================

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ================================================
// Event Listeners & Initialization
// ================================================

document.addEventListener('DOMContentLoaded', () => {
    // Set Theme
    const savedTheme = loadTheme();
    setTheme(savedTheme);

    // Check existing session
    checkExistingSession();

    // Auth Tabs
    const loginTab = document.getElementById('loginTab');
    const registerTab = document.getElementById('registerTab');

    loginTab.addEventListener('click', () => switchAuthTab('login'));
    registerTab.addEventListener('click', () => switchAuthTab('register'));

    // Login Form
    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', handleLogin);

    // Register Form
    const registerForm = document.getElementById('registerForm');
    registerForm.addEventListener('submit', handleRegister);

    // Logout Button
    const logoutBtn = document.getElementById('logoutBtn');
    logoutBtn.addEventListener('click', handleLogout);

    // Theme Toggle
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.addEventListener('click', toggleTheme);

    // Add Task Form
    const addTaskForm = document.getElementById('addTaskForm');
    const taskInput = document.getElementById('taskInput');

    addTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        if (text) {
            addTask(text);
            taskInput.value = '';
            taskInput.focus();
        }
    });

    // Reset Today Button
    const resetTodayBtn = document.getElementById('resetTodayBtn');
    resetTodayBtn.addEventListener('click', resetToday);

    // Clear Old Tasks Button
    const clearOldBtn = document.getElementById('clearOldBtn');
    clearOldBtn.addEventListener('click', clearOldTasks);

    // Edit Modal
    const editForm = document.getElementById('editForm');
    const modalClose = document.getElementById('modalClose');
    const modalCancel = document.getElementById('modalCancel');
    const editModal = document.getElementById('editModal');

    editForm.addEventListener('submit', handleEditSubmit);
    modalClose.addEventListener('click', closeEditModal);
    modalCancel.addEventListener('click', closeEditModal);

    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && editModal.classList.contains('active')) {
            closeEditModal();
        }
    });
});
