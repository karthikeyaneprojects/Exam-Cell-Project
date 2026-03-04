/**
 * Smart Attendance Monitoring System (SAMS)
 * Core Logic - Vanilla JavaScript
 */

// --- State Management ---
let state = {
    students: [],
    currentPage: 'home'
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initNavigation();
    renderContent();
});

function loadData() {
    const saved = localStorage.getItem('sams_data');
    if (saved) {
        state.students = JSON.parse(saved);
    } else {
        state.students = [];
    }
}

function saveData() {
    localStorage.setItem('sams_data', JSON.stringify(state.students));
}

// --- Navigation Controller ---
function initNavigation() {
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            navLinks.classList.toggle('show');
        });
    }

    document.querySelectorAll('.nav-item').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('show');
        });
    });
}

function navigateTo(sectionId) {
    state.currentPage = sectionId;

    document.querySelectorAll('section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(link => link.classList.remove('active'));

    const activeSection = document.getElementById(sectionId);
    if (activeSection) {
        activeSection.classList.add('active');
    }

    const activeLink = document.querySelector(`[data-section="${sectionId}"]`);
    if (activeLink) activeLink.classList.add('active');

    renderContent();
}

function renderContent() {
    const isAdmin = state.currentPage === 'admin-panel';
    const isDashboard = state.currentPage === 'dashboard';
    const isTeacher = state.currentPage === 'teacher-panel';

    if (isTeacher || isDashboard) {
        populateHallFilters();
    }

    switch (state.currentPage) {
        case 'teacher-panel':
            renderTeacherTable();
            break;
        case 'admin-panel':
            renderAdminTable();
            break;
        case 'dashboard':
            renderDashboard();
            break;
    }
}

function populateHallFilters() {
    const halls = [...new Set(state.students.map(s => s.hall))].sort();
    const dashFilter = document.getElementById('hallFilterDashboard');
    const teacherFilter = document.getElementById('hallFilterTeacher');

    // Dashboard Filter: Keep "All Halls Combined"
    if (dashFilter) {
        const currentDashVal = dashFilter.value || 'all';
        dashFilter.innerHTML = '<option value="all">All Halls Combined</option>';
        halls.forEach(hall => {
            if (hall) {
                const opt = document.createElement('option');
                opt.value = hall;
                opt.textContent = `Hall ${hall}`;
                dashFilter.appendChild(opt);
            }
        });
        dashFilter.value = currentDashVal;
    }

    // Teacher Filter: Specific Halls ONLY (Remove "All")
    if (teacherFilter) {
        const currentTeacherVal = teacherFilter.value;
        teacherFilter.innerHTML = halls.length === 0 ? '<option value="">No Halls Found</option>' : '';

        halls.forEach(hall => {
            if (hall) {
                const opt = document.createElement('option');
                opt.value = hall;
                opt.textContent = `Hall ${hall}`;
                teacherFilter.appendChild(opt);
            }
        });

        // Set default to first hall if nothing selected
        if (halls.length > 0 && (!currentTeacherVal || currentTeacherVal === 'all')) {
            teacherFilter.value = halls[0];
        } else if ([...teacherFilter.options].some(o => o.value === currentTeacherVal)) {
            teacherFilter.value = currentTeacherVal;
        }
    }
}

// --- Teacher Panel Logic ---
function validateTeacherLogin() {
    const user = document.getElementById('teacherUser').value.trim();
    const pass = document.getElementById('teacherPass').value;

    if (user === "teachers@skacas.ac.in" && pass === "teachers@123") {
        navigateTo('teacher-panel');
        document.getElementById('teacherUser').value = '';
        document.getElementById('teacherPass').value = '';
    } else {
        alert("Invalid Username or Password. Please contact the Exam Cell for access.");
    }
}

function validateAdminLogin() {
    const user = document.getElementById('adminUser').value.trim();
    const pass = document.getElementById('adminPass').value;

    if (user === "admin@skacas.ac.in" && pass === "admin@123") {
        navigateTo('admin-panel');
        document.getElementById('adminUser').value = '';
        document.getElementById('adminPass').value = '';
    } else {
        alert("Invalid Admin Credentials. Please contact the System Administrator.");
    }
}

function renderTeacherTable(search = '') {
    const list = document.getElementById('attendanceList');
    const hallFilter = document.getElementById('hallFilterTeacher')?.value || 'all';

    if (!list) return;
    list.innerHTML = '';

    let filtered = state.students;

    if (hallFilter !== 'all') {
        filtered = filtered.filter(s => s.hall == hallFilter);
    }

    if (search) {
        filtered = filtered.filter(s =>
            s.name.toLowerCase().includes(search.toLowerCase()) ||
            s.roll.toLowerCase().includes(search.toLowerCase())
        );
    }

    filtered.forEach(student => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${student.roll}</td>
            <td>${student.name}</td>
            <td>${student.hall}</td>
            <td>
                <input type="checkbox" ${student.present ? 'checked' : ''} 
                    onchange="toggleAttendance('${student.roll}')"
                    style="transform: scale(1.5); cursor: pointer;">
            </td>
        `;
        list.appendChild(tr);
    });

    updateStats(filtered);
}

function toggleAttendance(roll) {
    const student = state.students.find(s => s.roll === roll);
    if (student) {
        student.present = !student.present;
        saveData();
        // Refresh only stats based on current filter context
        const hallFilter = document.getElementById('hallFilterTeacher')?.value || 'all';
        const query = document.getElementById('studentSearch')?.value || '';

        // Pass the effective list to update stats correctly
        let list = state.students;
        if (hallFilter !== 'all') list = list.filter(s => s.hall == hallFilter);
        if (query) {
            list = list.filter(s =>
                s.name.toLowerCase().includes(query.toLowerCase()) ||
                s.roll.toLowerCase().includes(query.toLowerCase())
            );
        }
        updateStats(list);
    }
}

function filterAttendanceTable() {
    const query = document.getElementById('studentSearch').value;
    renderTeacherTable(query);
}

function updateStats(studentsList = null) {
    let source = studentsList;

    // If no list provided, fallback to current Teacher filter context
    if (!source) {
        const hallFilter = document.getElementById('hallFilterTeacher')?.value || 'all';
        source = state.students;
        if (hallFilter !== 'all') {
            source = source.filter(s => s.hall == hallFilter);
        }
    }

    const total = source.length;
    const present = source.filter(s => s.present).length;
    const absent = total - present;

    const tTotal = document.getElementById('statsTotal');
    const tPresent = document.getElementById('statsPresent');
    const tAbsent = document.getElementById('statsAbsent');

    if (tTotal) animateCounter(tTotal, total);
    if (tPresent) animateCounter(tPresent, present);
    if (tAbsent) animateCounter(tAbsent, absent);
}

// --- Admin Panel Logic ---
function renderAdminTable() {
    const list = document.getElementById('adminDataList');
    if (!list) return;

    list.innerHTML = '';
    state.students.forEach((student, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" value="${student.roll}" onchange="updateStudentField(${index}, 'roll', this.value)"></td>
            <td><input type="text" value="${student.name}" onchange="updateStudentField(${index}, 'name', this.value)"></td>
            <td><input type="text" value="${student.class}" onchange="updateStudentField(${index}, 'class', this.value)"></td>
            <td><input type="text" value="${student.subject}" onchange="updateStudentField(${index}, 'subject', this.value)"></td>
            <td><input type="text" value="${student.hall}" onchange="updateStudentField(${index}, 'hall', this.value)"></td>
            <td>
                <button class="btn-danger" style="padding: 5px 10px; border-radius: 5px; border:none; color:white; cursor:pointer;" onclick="deleteRow(${index})">Delete</button>
            </td>
        `;
        list.appendChild(tr);
    });
}

function updateStudentField(index, field, value) {
    state.students[index][field] = value;
}

function addNewRow() {
    state.students.push({
        roll: '',
        name: '',
        class: '',
        subject: '',
        hall: '',
        present: true
    });
    renderAdminTable();
}

function deleteRow(index) {
    state.students.splice(index, 1);
    renderAdminTable();
}

function saveAdminData() {
    saveData();
    alert('Data saved successfully!');
}

// --- Excel (.xlsx) Institutional Support ---
function updateFileName(event) {
    const file = event.target.files[0];
    const nameLabel = document.getElementById('excelFileName');
    const submitBtn = document.getElementById('submitExcelBtn');
    if (file) {
        nameLabel.textContent = `Selected: ${file.name}`;
        submitBtn.style.display = 'inline-flex';
    } else {
        nameLabel.textContent = "No file chosen";
        submitBtn.style.display = 'none';
    }
}

function handleExcelImport() {
    const fileInput = document.getElementById('excelInput');
    const file = fileInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            let allStudents = [];
            let detectedHalls = new Set();

            // Iterate through ALL pages (sheets) in the workbook
            workbook.SheetNames.forEach(sheetName => {
                const worksheet = workbook.Sheets[sheetName];
                const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

                if (rows.length < 5) return;

                let currentHallNo = "Unknown";
                let lastClassLeft = "";
                let lastClassRight = "";

                // Processing row by row to support dynamic hall switching (vertical stacking)
                for (let i = 0; i < rows.length; i++) {
                    const row = rows[i];
                    if (!row || row.length < 3) continue;

                    // 1. Precise Hall Header Detection
                    for (let c = 0; c < row.length; c++) {
                        const cellVal = row[c] ? row[c].toString().trim().toUpperCase() : '';
                        if (cellVal.includes('HALL')) {
                            // Extract actual ID, removing common noise like "HALL", "NO", ":"
                            const tokens = cellVal.split(/[:\s-]+/).filter(t =>
                                t !== '' && t !== 'HALL' && t !== 'NO' && t !== 'NO.' && t !== 'NUMBER'
                            );

                            if (tokens.length > 0) {
                                currentHallNo = tokens[0].trim();
                                detectedHalls.add(currentHallNo);
                            } else {
                                // Search next 5 cells in the same row
                                for (let n = c + 1; n < c + 6 && n < row.length; n++) {
                                    const nextVal = row[n] ? row[n].toString().trim() : '';
                                    const nUp = nextVal.toUpperCase();
                                    if (nextVal !== '' && nUp !== 'NO' && nUp !== 'NO.' && nextVal !== ':') {
                                        currentHallNo = nextVal;
                                        detectedHalls.add(currentHallNo);
                                        break;
                                    }
                                }
                            }
                        }
                    }

                    // 2. Extract Students (Left Enrollment: Col A=Seq, B=Class, C=Roll, D=Name, E=Subject)
                    const sNoL = row[0] ? row[0].toString().trim() : '';
                    const rollL = row[2] ? row[2].toString().trim() : '';
                    // Strictly check if sequence number is digits and roll isn't the header "ROLL NO"
                    if (rollL && rollL !== 'ROLL NO' && /^\d+$/.test(sNoL)) {
                        if (row[1]) lastClassLeft = row[1].toString().trim();
                        allStudents.push({
                            roll: rollL,
                            name: row[3] ? row[3].toString().trim() : '',
                            class: lastClassLeft,
                            subject: row[4] ? row[4].toString().trim() : '',
                            hall: currentHallNo,
                            present: true
                        });
                    }

                    // 3. Extract Students (Right Enrollment: Col G=Seq, H=Class, I=Roll, J=Name, K=Subject)
                    const sNoR = row[6] ? row[6].toString().trim() : '';
                    const rollR = row[8] ? row[8].toString().trim() : '';
                    if (rollR && rollR !== 'ROLL NO' && /^\d+$/.test(sNoR)) {
                        if (row[7]) lastClassRight = row[7].toString().trim();
                        allStudents.push({
                            roll: rollR,
                            name: row[9] ? row[9].toString().trim() : '',
                            class: lastClassRight,
                            subject: row[10] ? row[10].toString().trim() : '',
                            hall: currentHallNo,
                            present: true
                        });
                    }
                }
            });

            if (allStudents.length > 0) {
                state.students = allStudents;
                saveData();
                renderAdminTable();
                const hallList = Array.from(detectedHalls).join(', ');
                alert(`SUCCESS: Imported ${allStudents.length} students across halls: ${hallList}`);
            } else {
                alert('No valid student data found. Please ensure the Excel follows the institutional template.');
            }
            fileInput.value = ''; // Reset file input
            document.getElementById('excelFileName').textContent = "No file chosen";
            document.getElementById('submitExcelBtn').style.display = 'none';
        } catch (err) {
            console.error('Excel Parsing Error:', err);
            alert('Failed to process Excel file. Please use a valid .xlsx file.');
        }
    };
    reader.readAsArrayBuffer(file);
}

function clearAllData() {
    if (confirm('Are you sure you want to clear ALL student records?')) {
        state.students = [];
        saveData();
        renderAdminTable();
    }
}

// --- Dashboard & Charts ---
function renderDashboard() {
    const hallFilter = document.getElementById('hallFilterDashboard')?.value || 'all';

    let filtered = state.students;
    if (hallFilter !== 'all') {
        filtered = state.students.filter(s => s.hall == hallFilter);
    }

    const total = filtered.length;
    const present = filtered.filter(s => s.present).length;
    const absent = total - present;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;

    // View: Main Cards
    animateCounter(document.getElementById('dashTotal'), total);
    animateCounter(document.getElementById('dashPresent'), present);
    animateCounter(document.getElementById('dashAbsent'), absent);
    animateCounter(document.getElementById('dashRate'), rate, '%');

    // View: Charts
    const pie = document.getElementById('pieChart');
    if (pie) {
        const deg = total > 0 ? (present / total) * 360 : 0;
        pie.style.setProperty('--present-deg', `${deg}deg`);
    }

    const barPresent = document.getElementById('barPresent');
    const barAbsent = document.getElementById('barAbsent');
    if (barPresent && barAbsent) {
        const max = Math.max(present, absent, 1);
        barPresent.style.height = `${(present / max) * 100}%`;
        barAbsent.style.height = `${(absent / max) * 100}%`;
        barPresent.setAttribute('title', `Present: ${present}`);
        barAbsent.setAttribute('title', `Absent: ${absent}`);
    }

    // View: Hall-wise Summary Table (Comprehensive)
    const hallSummaryList = document.getElementById('hallSummaryList');
    if (hallSummaryList) {
        hallSummaryList.innerHTML = '';
        const halls = [...new Set(state.students.map(s => s.hall))].sort();

        halls.forEach(h => {
            if (!h) return;
            const hStudents = state.students.filter(s => s.hall === h);
            const hTotal = hStudents.length;
            const hPresent = hStudents.filter(s => s.present).length;
            const hAbsent = hTotal - hPresent;
            const hRate = hTotal > 0 ? Math.round((hPresent / hTotal) * 100) : 0;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="font-weight:700; color:var(--primary);">Hall ${h}</td>
                <td>${hTotal}</td>
                <td style="color:var(--success);">${hPresent}</td>
                <td style="color:var(--danger);">${hAbsent}</td>
                <td>
                    <div style="background:#eee; height:8px; border-radius:4px; max-width:150px; overflow:hidden;">
                        <div style="background:var(--success); width:${hRate}%; height:100%;"></div>
                    </div>
                    <span style="font-size:0.8rem;">${hRate}%</span>
                </td>
            `;
            hallSummaryList.appendChild(tr);
        });
    }
}

function downloadAbsenteeReport() {
    const absentees = state.students.filter(s => !s.present);
    if (absentees.length === 0) {
        alert("No absentees found. Attendance is 100%!");
        return;
    }

    // Sort by Hall then Name
    absentees.sort((a, b) => a.hall.localeCompare(b.hall) || a.name.localeCompare(b.name));

    // Prepare data for SheetJS
    const data = absentees.map(s => ({
        "Hall Number": s.hall,
        "Roll Number": s.roll,
        "Name": s.name,
        "Class": s.class,
        "Subject": s.subject,
        "Status": "ABSENT"
    }));

    // Create Worksheet
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Absentee_Report");

    // Fix column widths
    const wscols = [
        { wch: 15 }, // Hall
        { wch: 20 }, // Roll
        { wch: 30 }, // Name
        { wch: 15 }, // Class
        { wch: 25 }, // Subject
        { wch: 10 }  // Status
    ];
    worksheet['!cols'] = wscols;

    // Download
    const filename = `Absentee_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, filename);
}

function downloadPresentReport() {
    const presentOnes = state.students.filter(s => s.present);
    if (presentOnes.length === 0) {
        alert("No present students found yet.");
        return;
    }

    // Sort by Hall then Name
    presentOnes.sort((a, b) => a.hall.localeCompare(b.hall) || a.name.localeCompare(b.name));

    // Prepare data for SheetJS
    const data = presentOnes.map(s => ({
        "Hall Number": s.hall,
        "Roll Number": s.roll,
        "Name": s.name,
        "Class": s.class,
        "Subject": s.subject,
        "Status": "PRESENT"
    }));

    // Create Worksheet
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Present_Report");

    // Fix column widths
    const wscols = [
        { wch: 15 }, // Hall
        { wch: 20 }, // Roll
        { wch: 30 }, // Name
        { wch: 15 }, // Class
        { wch: 25 }, // Subject
        { wch: 10 }  // Status
    ];
    worksheet['!cols'] = wscols;

    const filename = `Present_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, filename);
}

// --- Utility ---
function animateCounter(el, target, suffix = '') {
    if (!el) return;
    let current = 0;
    const step = target / 20;
    const timer = setInterval(() => {
        current += step;
        if (current >= target) {
            el.innerText = target + suffix;
            clearInterval(timer);
        } else {
            el.innerText = Math.floor(current) + suffix;
        }
    }, 30);
}

function submitAttendance() {
    saveData();
    alert('Attendance submitted successfully.');
}

function resetAttendance() {
    state.students.forEach(s => s.present = true);
    saveData();
    renderTeacherTable();
}

// --- Student Portal Logic ---
function searchStudentHall() {
    const input = document.getElementById('studentRollSearch');
    const query = input.value.trim().toUpperCase();
    const resultDiv = document.getElementById('studentResult');
    const notFoundDiv = document.getElementById('studentNotFound');

    if (!query) {
        alert("Please enter a Roll Number or Name to search.");
        return;
    }

    // Search in state.students (case-insensitive)
    const student = state.students.find(s =>
        s.roll.toUpperCase() === query ||
        s.name.toUpperCase().includes(query)
    );

    if (student) {
        document.getElementById('resName').textContent = student.name;
        document.getElementById('resRoll').textContent = student.roll;
        document.getElementById('resSubject').textContent = student.subject;
        document.getElementById('resHall').textContent = student.hall;

        resultDiv.style.display = 'block';
        notFoundDiv.style.display = 'none';

        // Dynamic scroll to result
        resultDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
        resultDiv.style.display = 'none';
        notFoundDiv.style.display = 'block';
    }
}

// Add enter key listener for student search
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && document.activeElement.id === 'studentRollSearch') {
        searchStudentHall();
    }
});
