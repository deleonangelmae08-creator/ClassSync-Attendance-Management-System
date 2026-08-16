const STORAGE_KEYS = {
  users: 'classsync_users_v1',
  classes: 'classsync_classes_v1',
  enrollments: 'classsync_enrollments_v1',
  attendance: 'classsync_attendance_v1',
  session: 'classsync_session_v1',
  classSettings: 'classsync_class_settings_v1',
};

let currentUser = readSession();
let authMode = 'login';
let currentRole = 'student';
let selectedClassId = null;
let appData = loadAppData();

const authPage = document.getElementById('authPage');
const mainApp = document.getElementById('mainApp');
const loginPanel = document.getElementById('loginPanel');
const registerPanel = document.getElementById('registerPanel');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const switchAuthBtn = document.getElementById('switchAuthBtn');
const switchText = document.getElementById('switchText');
const loginIdentifier = document.getElementById('loginIdentifier');
const loginIdentifierLabel = document.getElementById('loginIdentifierLabel');
const loginPassword = document.getElementById('loginPassword');
const loginMessage = document.getElementById('loginMessage');
const registerMessage = document.getElementById('registerMessage');
const registerStudentField = document.getElementById('studentField');
const roleButtons = document.querySelectorAll('.role-btn');
const logoutBtn = document.getElementById('logoutBtn');
const userBadge = document.getElementById('userBadge');
const teacherDashboard = document.getElementById('teacherDashboard');
const studentDashboard = document.getElementById('studentDashboard');
const appTitle = document.getElementById('appTitle');
const studentWelcome = document.getElementById('studentWelcome');
const studentNameText = document.getElementById('studentNameText');
const studentIdText = document.getElementById('studentIdText');
const studentEmailText = document.getElementById('studentEmailText');
const studentStatusText = document.getElementById('studentStatusText');
const classSelect = document.getElementById('classSelect');
const newClassName = document.getElementById('newClassName');
const createClassBtn = document.getElementById('createClassBtn');
const classEnrollStudentId = document.getElementById('classEnrollStudentId');
const enrollStudentBtn = document.getElementById('enrollStudentBtn');
const classNameInput = document.getElementById('classNameInput');
const dateInput = document.getElementById('dateInput');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const studentListEl = document.getElementById('studentList');
const attendanceTableBody = document.getElementById('attendanceTableBody');
const attendanceSummary = document.getElementById('attendanceSummary');
const presentCountEl = document.getElementById('presentCount');
const lateCountEl = document.getElementById('lateCount');
const absentCountEl = document.getElementById('absentCount');
const attendanceRateEl = document.getElementById('attendanceRate');
const clearDateBtn = document.getElementById('clearDateBtn');
const studentClassSelect = document.getElementById('studentClassSelect');
const markPresentBtn = document.getElementById('markPresentBtn');
const clockDisplay = document.getElementById('clockDisplay');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
const attendanceDeadline = document.getElementById('attendanceDeadline');
const lateDeadline = document.getElementById('lateDeadline');
const settingsMessage = document.getElementById('settingsMessage');
const timeLimitDisplay = document.getElementById('timeLimit');

function setMessage(element, message, type = 'error') {
  element.textContent = message;
  element.className = `form-message ${type}`;
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

function togglePasswordField(fieldId) {
  const field = document.getElementById(fieldId);
  if (field.type === 'password') {
    field.type = 'text';
  } else {
    field.type = 'password';
  }
}

function toggleLoginPassword() {
  togglePasswordField('loginPassword');
}

function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  clockDisplay.textContent = `${hours}:${minutes}`;
}

function loadClassSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.classSettings) || '{}');
  } catch {
    return {};
  }
}

function saveClassSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.classSettings, JSON.stringify(settings));
}

function getClassSettings(classId) {
  const settings = loadClassSettings();
  return settings[classId] || { attendanceDeadline: '23:59', lateDeadline: '23:59' };
}

function saveClassSetting(classId, setting) {
  const settings = loadClassSettings();
  settings[classId] = setting;
  saveClassSettings(settings);
}

function showSettingsModal() {
  if (!selectedClassId) return;
  const settings = getClassSettings(selectedClassId);
  attendanceDeadline.value = settings.attendanceDeadline || '23:59';
  lateDeadline.value = settings.lateDeadline || '23:59';
  setMessage(settingsMessage, '');
  settingsModal.classList.remove('hidden');
}

function closeSettingsModal() {
  settingsModal.classList.add('hidden');
}

function getCurrentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function isBeforeDeadline(deadline) {
  const current = getCurrentTime();
  return current < deadline;
}

function updateTimeLimitDisplay(classId) {
  if (!studentClassSelect.value) {
    timeLimitDisplay.textContent = 'No class selected';
    timeLimitDisplay.className = 'time-limit-display';
    return;
  }

  const settings = getClassSettings(classId);
  const current = getCurrentTime();
  const deadline = settings.attendanceDeadline;

  if (current < deadline) {
    const [dHour, dMin] = deadline.split(':').map(Number);
    const [cHour, cMin] = current.split(':').map(Number);
    const diffMins = (dHour * 60 + dMin) - (cHour * 60 + cMin);
    const diffHours = Math.floor(diffMins / 60);
    const diffMinutes = diffMins % 60;

    if (diffHours > 0) {
      timeLimitDisplay.textContent = `Deadline: ${deadline} (${diffHours}h ${diffMinutes}m remaining)`;
    } else {
      timeLimitDisplay.textContent = `Deadline: ${deadline} (${diffMinutes}m remaining)`;
    }
    timeLimitDisplay.className = 'time-limit-display ontime';
  } else {
    timeLimitDisplay.textContent = `Deadline passed: ${deadline}`;
    timeLimitDisplay.className = 'time-limit-display expired';
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.session)) || null;
  } catch {
    return null;
  }
}

function writeSession(user) {
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(user));
  currentUser = user;
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.session);
  currentUser = null;
}

function loadAppData() {
  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || '[]');
  const classes = JSON.parse(localStorage.getItem(STORAGE_KEYS.classes) || '[]');
  const enrollments = JSON.parse(localStorage.getItem(STORAGE_KEYS.enrollments) || '{}');
  const attendance = JSON.parse(localStorage.getItem(STORAGE_KEYS.attendance) || '{}');
  return { users, classes, enrollments, attendance };
}

function saveAppData() {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(appData.users));
  localStorage.setItem(STORAGE_KEYS.classes, JSON.stringify(appData.classes));
  localStorage.setItem(STORAGE_KEYS.enrollments, JSON.stringify(appData.enrollments));
  localStorage.setItem(STORAGE_KEYS.attendance, JSON.stringify(appData.attendance));
}

function getFullName(user) {
  const middle = user.middleName && user.middleName !== 'N/A' ? ` ${user.middleName}` : '';
  return `${user.firstName}${middle} ${user.lastName}`;
}

function ensureDemoData() {
  if (!appData.users.some((user) => user.email === 'teacher@classsync.com')) {
    appData.users.push({
      id: generateId('teacher'),
      role: 'teacher',
      lastName: 'Admin',
      firstName: 'Teacher',
      middleName: 'N/A',
      email: 'teacher@classsync.com',
      password: 'teacher123',
      studentId: null,
    });
  }

  if (!appData.users.some((user) => user.studentId === '01-0001-000001')) {
    appData.users.push({
      id: generateId('student'),
      role: 'student',
      lastName: 'Student',
      firstName: 'Demo',
      middleName: 'N/A',
      email: 'studentdemo@gmail.com',
      password: 'student123',
      studentId: '01-0001-000001',
    });
  }

  const teacher = appData.users.find((user) => user.role === 'teacher' && user.email === 'teacher@classsync.com');
  if (teacher && !appData.classes.some((item) => item.teacherId === teacher.id && item.name === 'BSIT 2-07')) {
    appData.classes.push({ id: generateId('class'), teacherId: teacher.id, name: 'BSIT 2-07' });
  }

  const demoStudent = appData.users.find((user) => user.role === 'student' && user.studentId === '01-0001-000001');
  const demoClass = appData.classes.find((item) => item.name === 'BSIT 2-07' && item.teacherId === teacher.id);
  if (demoStudent && demoClass) {
    const classList = appData.enrollments[demoClass.id] || [];
    if (!classList.includes(demoStudent.id)) {
      classList.push(demoStudent.id);
      appData.enrollments[demoClass.id] = classList;
    }
  }

  saveAppData();
}

ensureDemoData();

function isStudentIdValid(studentId) {
  return /^\d{2}-\d{4}-\d{6}$/.test(studentId);
}

function isEmailValid(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function updateAuthScreen() {
  roleButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.role === currentRole);
  });

  if (currentRole === 'student') {
    loginIdentifierLabel.textContent = 'Student ID';
    loginIdentifier.placeholder = 'Enter student ID';
    registerStudentField.classList.remove('hidden');
  } else {
    loginIdentifierLabel.textContent = 'Teacher Email';
    loginIdentifier.placeholder = 'Enter teacher email';
    registerStudentField.classList.add('hidden');
  }
}

function showAuthScreen() {
  authPage.classList.remove('hidden');
  mainApp.classList.add('hidden');
  setAuthView(authMode);
}

function showAppScreen() {
  authPage.classList.add('hidden');
  mainApp.classList.remove('hidden');
}

function setAuthView(mode) {
  authMode = mode;
  const isLogin = mode === 'login';
  loginPanel.classList.toggle('hidden', !isLogin);
  registerPanel.classList.toggle('hidden', isLogin);
  switchText.textContent = isLogin ? 'No account yet?' : 'Already have an account?';
  switchAuthBtn.textContent = isLogin ? 'Register' : 'Login';

  if (isLogin) {
    setMessage(loginMessage, '');
    setMessage(registerMessage, '');
  }
}

function handleRoleChange(role) {
  currentRole = role;
  updateAuthScreen();
  setAuthView('login');
  setMessage(loginMessage, '');
  setMessage(registerMessage, '');
}

function handleLogin(event) {
  event.preventDefault();
  const identifier = loginIdentifier.value.trim();
  const password = loginPassword.value.trim();

  if (!identifier || !password) {
    setMessage(loginMessage, 'Please enter your credentials.', 'error');
    return;
  }

  const user = appData.users.find((item) => {
    if (currentRole === 'student') {
      return item.role === 'student' && item.studentId === identifier && item.password === password;
    }
    return item.role === 'teacher' && item.email.toLowerCase() === identifier.toLowerCase() && item.password === password;
  });

  if (!user) {
    setMessage(loginMessage, currentRole === 'student' ? 'Student ID or password is incorrect.' : 'Email or password is incorrect.', 'error');
    return;
  }

  writeSession(user);
  renderApp();
}

function handleRegister(event) {
  event.preventDefault();
  const lastName = document.getElementById('registerLastName').value.trim();
  const firstName = document.getElementById('registerFirstName').value.trim();
  const middleName = document.getElementById('registerMiddleName').value.trim() || 'N/A';
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value;
  const confirmPassword = document.getElementById('registerConfirmPassword').value;

  if (!lastName || !firstName || !email || !password || !confirmPassword) {
    setMessage(registerMessage, 'Please fill in all required fields.', 'error');
    return;
  }

  if (!isEmailValid(email)) {
    setMessage(registerMessage, 'Please enter a valid email address.', 'error');
    return;
  }

  if (password.length < 6) {
    setMessage(registerMessage, 'Password must be at least 6 characters long.', 'error');
    return;
  }

  if (password !== confirmPassword) {
    setMessage(registerMessage, 'Passwords do not match.', 'error');
    return;
  }

  if (currentRole === 'student') {
    const studentId = document.getElementById('registerStudentId').value.trim();
    if (!studentId) {
      setMessage(registerMessage, 'Student ID is required.', 'error');
      return;
    }

    if (!isStudentIdValid(studentId)) {
      setMessage(registerMessage, 'Student ID must follow the format 00-0000-000000.', 'error');
      return;
    }

    const duplicate = appData.users.some((user) => user.role === 'student' && (user.studentId === studentId || user.email.toLowerCase() === email.toLowerCase()));
    if (duplicate) {
      setMessage(registerMessage, 'That email or student ID is already registered.', 'error');
      return;
    }

    appData.users.push({
      id: generateId('student'),
      role: 'student',
      lastName,
      firstName,
      middleName,
      studentId,
      email,
      password,
    });

    saveAppData();
    setMessage(registerMessage, 'Student account created successfully.', 'success');
  } else {
    const duplicate = appData.users.some((user) => user.role === 'teacher' && user.email.toLowerCase() === email.toLowerCase());
    if (duplicate) {
      setMessage(registerMessage, 'That email is already registered.', 'error');
      return;
    }

    appData.users.push({
      id: generateId('teacher'),
      role: 'teacher',
      lastName,
      firstName,
      middleName,
      email,
      password,
      studentId: null,
    });

    saveAppData();
    setMessage(registerMessage, 'Teacher account created successfully.', 'success');
  }

  registerForm.reset();
  setTimeout(() => {
    setAuthView('login');
    setMessage(loginMessage, 'Account created. Please log in.', 'success');
  }, 800);
}

function getTeacherClasses() {
  return appData.classes.filter((item) => item.teacherId === currentUser.id);
}

function getClassRoster(classId) {
  const studentIds = appData.enrollments[classId] || [];
  return appData.users.filter((user) => user.role === 'student' && studentIds.includes(user.id));
}

function getAttendanceForClassDay(classId, dateKey) {
  if (!appData.attendance[classId]) {
    return {};
  }
  return appData.attendance[classId][dateKey] || {};
}

function setAttendanceStatus(classId, studentId, status, dateKey = dateInput.value || getTodayISO()) {
  if (!appData.attendance[classId]) {
    appData.attendance[classId] = {};
  }
  if (!appData.attendance[classId][dateKey]) {
    appData.attendance[classId][dateKey] = {};
  }
  appData.attendance[classId][dateKey][studentId] = status;
  saveAppData();
  renderTeacherView();
}

function createClass() {
  const value = newClassName.value.trim();
  if (!value) {
    newClassName.focus();
    return;
  }

  appData.classes.push({ id: generateId('class'), teacherId: currentUser.id, name: value });
  saveAppData();
  newClassName.value = '';
  renderTeacherView();
}

function enrollStudentToCurrentClass() {
  const selector = classEnrollStudentId.value.trim();
  if (!selectedClassId || !selector) {
    classEnrollStudentId.focus();
    return;
  }

  const student = appData.users.find((user) => user.role === 'student' && (user.studentId === selector || user.email.toLowerCase() === selector.toLowerCase()));
  if (!student) {
    setMessage(loginMessage, 'Student not found. Check the student ID or email.', 'error');
    return;
  }

  const enrolled = appData.enrollments[selectedClassId] || [];
  if (enrolled.includes(student.id)) {
    setMessage(loginMessage, 'This student is already enrolled in the selected class.', 'error');
    return;
  }

  enrolled.push(student.id);
  appData.enrollments[selectedClassId] = enrolled;
  saveAppData();
  classEnrollStudentId.value = '';
  renderTeacherView();
}

function renderTeacherView() {
  const classes = getTeacherClasses();
  if (!classes.length) {
    selectedClassId = null;
    classSelect.innerHTML = '<option value="">No classes yet</option>';
    classNameInput.value = '';
    dateInput.value = getTodayISO();
    settingsBtn.disabled = true;
    renderEmptyTeacherState();
    return;
  }

  const activeClassId = selectedClassId && classes.some((item) => item.id === selectedClassId) ? selectedClassId : classes[0].id;
  selectedClassId = activeClassId;
  settingsBtn.disabled = false;

  classNameInput.value = classes.find((item) => item.id === activeClassId)?.name || '';
  classSelect.innerHTML = classes.map((item) => `
    <option value="${item.id}" ${item.id === activeClassId ? 'selected' : ''}>${escapeHtml(item.name)}</option>
  `).join('');

  const chosenDate = dateInput.value || getTodayISO();
  dateInput.value = chosenDate;

  const roster = getClassRoster(activeClassId);
  const attendanceForDate = getAttendanceForClassDay(activeClassId, chosenDate);
  const totals = { present: 0, late: 0, absent: 0 };

  roster.forEach((student) => {
    const status = attendanceForDate[student.id] || 'pending';
    if (status === 'present') totals.present += 1;
    if (status === 'late') totals.late += 1;
    if (status === 'absent') totals.absent += 1;
  });

  presentCountEl.textContent = totals.present;
  lateCountEl.textContent = totals.late;
  absentCountEl.textContent = totals.absent;

  const totalMarked = totals.present + totals.late + totals.absent;
  const rate = roster.length ? Math.round(((totals.present + totals.late) / roster.length) * 100) : 0;
  attendanceRateEl.textContent = `${rate}%`;

  const dateLabel = new Date(chosenDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  attendanceSummary.textContent = `${totalMarked} of ${roster.length} students marked for ${dateLabel}.`;

  if (!roster.length) {
    studentListEl.innerHTML = '<div class="empty-state">No students enrolled in this class yet.</div>';
    attendanceTableBody.innerHTML = '<tr><td colspan="3"><div class="empty-state">No attendance data.</div></td></tr>';
    return;
  }

  studentListEl.innerHTML = roster.map((student) => {
    const status = attendanceForDate[student.id] || 'pending';
    return `
      <div class="student-card">
        <div class="student-name">${escapeHtml(getFullName(student))}</div>
        <span class="status-pill ${status}">${status}</span>
        <div class="mark-btns">
          <button class="mark-btn present" data-student-id="${student.id}" data-status="present">P</button>
          <button class="mark-btn late" data-student-id="${student.id}" data-status="late">L</button>
          <button class="mark-btn absent" data-student-id="${student.id}" data-status="absent">A</button>
        </div>
      </div>
    `;
  }).join('');

  attendanceTableBody.innerHTML = roster.map((student) => {
    const status = attendanceForDate[student.id] || 'pending';
    return `
      <tr>
        <td>${escapeHtml(getFullName(student))}</td>
        <td><span class="status-pill ${status}">${status}</span></td>
        <td>
          <div class="mark-btns">
            <button class="mark-btn present" data-student-id="${student.id}" data-status="present">Present</button>
            <button class="mark-btn late" data-student-id="${student.id}" data-status="late">Late</button>
            <button class="mark-btn absent" data-student-id="${student.id}" data-status="absent">Absent</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderEmptyTeacherState() {
  studentListEl.innerHTML = '<div class="empty-state">Create a class to begin tracking attendance.</div>';
  attendanceTableBody.innerHTML = '<tr><td colspan="3"><div class="empty-state">No attendance data.</div></td></tr>';
  presentCountEl.textContent = '0';
  lateCountEl.textContent = '0';
  absentCountEl.textContent = '0';
  attendanceRateEl.textContent = '0%';
  attendanceSummary.textContent = 'No class selected.';
}

function renderStudentView() {
  const name = getFullName(currentUser);
  studentWelcome.textContent = `Welcome, ${name}`;
  studentNameText.textContent = name;
  studentIdText.textContent = currentUser.studentId || 'N/A';
  studentEmailText.textContent = currentUser.email || 'N/A';

  const classes = appData.classes.filter((item) => {
    const classMembers = appData.enrollments[item.id] || [];
    return classMembers.includes(currentUser.id);
  });

  if (!classes.length) {
    studentClassSelect.innerHTML = '<option value="">No class assigned</option>';
    studentStatusText.textContent = 'Pending';
    return;
  }

  const activeClassId = studentClassSelect.value && classes.some((item) => item.id === studentClassSelect.value)
    ? studentClassSelect.value
    : classes[0].id;

  studentClassSelect.innerHTML = classes.map((item) => `
    <option value="${item.id}" ${item.id === activeClassId ? 'selected' : ''}>${escapeHtml(item.name)}</option>
  `).join('');

  const status = getAttendanceForClassDay(activeClassId, getTodayISO())[currentUser.id] || 'pending';
  studentStatusText.textContent = status === 'pending' ? 'Pending' : status.charAt(0).toUpperCase() + status.slice(1);
  
  updateTimeLimitDisplay(activeClassId);
}

function markStudentStatus(status) {
  const classId = studentClassSelect.value;
  if (!classId) return;

  if (!appData.attendance[classId]) {
    appData.attendance[classId] = {};
  }
  const dateKey = getTodayISO();
  if (!appData.attendance[classId][dateKey]) {
    appData.attendance[classId][dateKey] = {};
  }
  appData.attendance[classId][dateKey][currentUser.id] = status;
  saveAppData();
  renderStudentView();
}

function downloadCsv(content, filename) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportCurrentClassCsv() {
  if (!selectedClassId) return;

  const classNameValue = classSelect.options[classSelect.selectedIndex]?.text || 'attendance';
  const roster = getClassRoster(selectedClassId);
  const dateValue = dateInput.value || getTodayISO();

  const rows = [['Student Name', 'Student ID', 'Status']];
  roster.forEach((student) => {
    const selectedStatus = getAttendanceForClassDay(selectedClassId, dateValue)[student.id] || 'pending';
    rows.push([getFullName(student), student.studentId || '', selectedStatus]);
  });

  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadCsv(csv, `${classNameValue.replace(/\s+/g, '_')}_${dateValue}.csv`);
}

function renderApp() {
  if (!currentUser) {
    showAuthScreen();
    return;
  }

  showAppScreen();
  userBadge.textContent = currentUser.role === 'teacher' ? `Teacher: ${getFullName(currentUser)}` : `Student: ${getFullName(currentUser)}`;

  if (currentUser.role === 'teacher') {
    teacherDashboard.classList.remove('hidden');
    studentDashboard.classList.add('hidden');
    appTitle.textContent = 'ClassSync Attendance';
    settingsBtn.style.display = 'block';
    renderTeacherView();
  } else {
    teacherDashboard.classList.add('hidden');
    studentDashboard.classList.remove('hidden');
    appTitle.textContent = 'ClassSync Student Portal';
    settingsBtn.style.display = 'none';
    renderStudentView();
  }
}

roleButtons.forEach((button) => {
  button.addEventListener('click', () => handleRoleChange(button.dataset.role));
});

switchAuthBtn.addEventListener('click', () => {
  setAuthView(authMode === 'login' ? 'register' : 'login');
});

loginForm.addEventListener('submit', handleLogin);
registerForm.addEventListener('submit', handleRegister);
createClassBtn.addEventListener('click', createClass);
enrollStudentBtn.addEventListener('click', enrollStudentToCurrentClass);

classSelect.addEventListener('change', (event) => {
  selectedClassId = event.target.value;
  renderTeacherView();
});

classNameInput.addEventListener('input', (event) => {
  if (!selectedClassId) return;
  const targetClass = appData.classes.find((item) => item.id === selectedClassId);
  if (!targetClass) return;
  targetClass.name = event.target.value || 'Untitled class';
  saveAppData();
  const currentOption = classSelect.querySelector(`option[value="${selectedClassId}"]`);
  if (currentOption) currentOption.textContent = targetClass.name;
});

dateInput.addEventListener('change', renderTeacherView);

studentListEl.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const studentId = button.dataset.studentId;
  const status = button.dataset.status;
  if (studentId && status && selectedClassId) {
    setAttendanceStatus(selectedClassId, studentId, status, dateInput.value || getTodayISO());
  }
});

attendanceTableBody.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const studentId = button.dataset.studentId;
  const status = button.dataset.status;
  if (studentId && status && selectedClassId) {
    setAttendanceStatus(selectedClassId, studentId, status, dateInput.value || getTodayISO());
  }
});

clearDateBtn.addEventListener('click', () => {
  if (!selectedClassId) return;
  const dateKey = dateInput.value || getTodayISO();
  if (appData.attendance[selectedClassId]) {
    delete appData.attendance[selectedClassId][dateKey];
    saveAppData();
  }
  renderTeacherView();
});

exportCsvBtn.addEventListener('click', exportCurrentClassCsv);
studentClassSelect.addEventListener('change', renderStudentView);
markPresentBtn.addEventListener('click', () => markStudentStatus('present'));

// Password toggle
document.getElementById('toggleLoginPassword').addEventListener('click', (e) => {
  e.preventDefault();
  toggleLoginPassword();
});

// Settings modal
settingsBtn.addEventListener('click', showSettingsModal);
closeSettingsBtn.addEventListener('click', closeSettingsModal);
cancelSettingsBtn.addEventListener('click', closeSettingsModal);

settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) closeSettingsModal();
});

saveSettingsBtn.addEventListener('click', () => {
  const deadline = attendanceDeadline.value;
  const lateDeadlineVal = lateDeadline.value;

  if (!deadline || !lateDeadlineVal) {
    setMessage(settingsMessage, 'Please fill in all fields.', 'error');
    return;
  }

  saveClassSetting(selectedClassId, {
    attendanceDeadline: deadline,
    lateDeadline: lateDeadlineVal,
  });

  setMessage(settingsMessage, 'Settings saved successfully!', 'success');
  setTimeout(closeSettingsModal, 800);
});

logoutBtn.addEventListener('click', () => {
  clearSession();
  loginIdentifier.value = '';
  loginPassword.value = '';
  registerForm.reset();
  setAuthView('login');
  showAuthScreen();
});

function initApp() {
  updateAuthScreen();
  setAuthView('login');
  dateInput.value = getTodayISO();
  updateClock();
  setInterval(updateClock, 60000);
  setInterval(() => {
    if (currentUser && currentUser.role === 'student' && studentClassSelect.value) {
      updateTimeLimitDisplay(studentClassSelect.value);
    }
  }, 60000);
  if (currentUser) {
    renderApp();
  } else {
    showAuthScreen();
  }
}

window.addEventListener('load', initApp);
