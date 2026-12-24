/* Simple, clean JavaScript for Netleap Admin Panel (Node.js + MongoDB) */

const BUILT_IN_COURSES = 8;
const BUILT_IN_EVENTS = 3;
let allApps = [];
let currentFilter = 'All';

const esc = NetleapAPI.escapeHtml;
const imgSrc = NetleapAPI.resolveImage;

function showMsg(text, type = 'success') {
    const box = document.getElementById('adminAlert');
    box.className = `alert alert-${type} rounded-4 shadow-sm alert-dismissible fade show`;
    box.innerHTML = `${esc(text)}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function openTab(btnId) {
    bootstrap.Tab.getOrCreateInstance(document.getElementById(btnId)).show();
}

/* Keep active sidebar tab highlighted in red */
function syncTabStyle() {
    document.querySelectorAll('#adminTabs .nav-link').forEach((btn) => {
        const active = btn.classList.contains('active');
        btn.classList.toggle('bg-danger', active);
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('text-dark', !active);
    });
}
document.querySelectorAll('#adminTabs .nav-link').forEach((btn) => btn.addEventListener('shown.bs.tab', syncTabStyle));

/* Load everything from MongoDB */
async function loadDashboard() {
    try {
        const [courses, events, photos, apps] = await Promise.all([
            NetleapAPI.getCourses(),
            NetleapAPI.getEvents(),
            NetleapAPI.getGallery(),
            NetleapAPI.getApplications()
        ]);
        allApps = apps;

        document.getElementById('kpiCourses').textContent = BUILT_IN_COURSES + courses.length;
        document.getElementById('kpiEvents').textContent = BUILT_IN_EVENTS + events.length;
        document.getElementById('kpiGallery').textContent = photos.length;
        document.getElementById('kpiApps').textContent = apps.length;
        document.getElementById('kpiNewApps').textContent = apps.filter((a) => a.status === 'New').length;

        document.getElementById('navCoursesCount').textContent = courses.length;
        document.getElementById('navEventsCount').textContent = events.length;
        document.getElementById('navGalleryCount').textContent = photos.length;
        document.getElementById('navAppsCount').textContent = apps.length;

        renderCourses(courses);
        renderEvents(events);
        renderGallery(photos);
        renderApplications();
    } catch (err) {
        showMsg('Cannot connect to server! Start it using: npm start (MongoDB must be running).', 'danger');
    }
}

/* 1. Courses */
function renderCourses(courses) {
    const box = document.getElementById('adminCoursesList');
    if (!courses.length) {
        box.innerHTML = '<div class="col-12 text-center text-secondary py-4">No courses added yet.</div>';
        return;
    }
    box.innerHTML = courses.map((c) => `
        <div class="col-12 col-md-6">
            <div class="card border rounded-4 h-100"><div class="card-body p-3">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                        <h6 class="fw-bold mb-0"><i class="${esc(c.icon)} text-danger me-2"></i>${esc(c.title)}</h6>
                        <small class="text-secondary">${esc(c.stack)}</small>
                    </div>
                    <button class="btn btn-outline-danger btn-sm rounded-3" onclick="removeItem('course','${c._id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
                <p class="small text-secondary mb-2">${esc(c.desc)}</p>
                <span class="badge bg-light text-dark border me-1">${esc(c.duration)}</span>
                <span class="badge bg-light text-dark border">${esc(c.level)}</span>
            </div></div>
        </div>
    `).join('');
}

/* 2. Events */
function renderEvents(events) {
    const box = document.getElementById('adminEventsList');
    if (!events.length) {
        box.innerHTML = '<div class="col-12 text-center text-secondary py-4">No events added yet.</div>';
        return;
    }
    box.innerHTML = events.map((ev) => `
        <div class="col-12 col-md-6">
            <div class="card border rounded-4 overflow-hidden h-100">
                <div class="ratio ratio-16x9 bg-danger-subtle border-bottom">
                    ${ev.image
                        ? `<img src="${esc(imgSrc(ev.image))}" class="w-100 h-100 object-fit-cover" alt="${esc(ev.title)}">`
                        : `<div class="d-flex align-items-center justify-content-center h-100 text-danger"><i class="fa-solid fa-calendar-days fa-2x"></i></div>`}
                </div>
                <div class="card-body p-3">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                        <div>
                            <span class="badge rounded-pill bg-danger-subtle text-danger border border-danger-subtle mb-1">${esc(ev.category)}</span>
                            <h6 class="fw-bold mb-0">${esc(ev.title)}</h6>
                        </div>
                        <button class="btn btn-outline-danger btn-sm rounded-3" onclick="removeItem('event','${ev._id}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                    <small class="text-secondary d-block mb-1">${ev.date ? esc(ev.date) : ''} ${ev.location ? '• ' + esc(ev.location) : ''}</small>
                    <p class="small text-secondary mb-0">${esc(ev.desc)}</p>
                </div>
            </div>
        </div>
    `).join('');
}

/* 3. Gallery */
function renderGallery(photos) {
    const box = document.getElementById('adminGalleryList');
    if (!photos.length) {
        box.innerHTML = '<div class="col-12 text-center text-secondary py-4">No gallery photos added yet.</div>';
        return;
    }
    box.innerHTML = photos.map((p) => `
        <div class="col-12 col-sm-6 col-md-4">
            <div class="card border rounded-4 overflow-hidden h-100">
                <div class="ratio ratio-16x9 bg-light border-bottom">
                    <img src="${esc(imgSrc(p.image))}" class="w-100 h-100 object-fit-cover" alt="${esc(p.title)}">
                </div>
                <div class="card-body p-2 d-flex justify-content-between align-items-center gap-2">
                    <div class="text-truncate">
                        <div class="fw-semibold small text-truncate">${esc(p.title)}</div>
                        <span class="badge bg-danger-subtle text-danger border border-danger-subtle">${esc(p.category)}</span>
                    </div>
                    <button class="btn btn-outline-danger btn-sm rounded-3" onclick="removeItem('photo','${p._id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

/* 4. Applications & Inquiries */
function renderApplications() {
    const q = (document.getElementById('appSearch').value || '').toLowerCase();
    const list = allApps.filter((a) => {
        const matchType = currentFilter === 'All' || a.type === currentFilter;
        const text = `${a.name} ${a.email} ${a.phone} ${a.topic} ${a.college}`.toLowerCase();
        return matchType && text.includes(q);
    });

    const rowHtml = (a) => `
        <tr>
            <td class="ps-3"><div class="fw-semibold">${esc(a.name)}</div><small class="text-secondary">${esc(a.email)}</small></td>
            <td><span class="badge rounded-pill ${a.type === 'Internship' ? 'bg-danger-subtle text-danger border border-danger-subtle' : 'bg-light text-dark border'}">${esc(a.type)}</span></td>
            <td>${esc(a.topic)}</td>
            <td>${esc(a.phone || '-')}</td>
            <td class="text-nowrap">${formatDate(a.createdAt)}</td>
            <td>
                <select class="form-select form-select-sm" style="min-width:110px" onchange="changeStatus('${a._id}', this.value)">
                    <option ${a.status === 'New' ? 'selected' : ''}>New</option>
                    <option ${a.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
                    <option ${a.status === 'Approved' ? 'selected' : ''}>Approved</option>
                </select>
            </td>
            <td class="text-end pe-3 text-nowrap">
                <button class="btn btn-outline-secondary btn-sm rounded-3 me-1" onclick="showAppDetail('${a._id}')"><i class="fa-solid fa-eye"></i></button>
                <button class="btn btn-outline-danger btn-sm rounded-3" onclick="removeItem('app','${a._id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>`;

    document.getElementById('adminAppsBody').innerHTML = list.length
        ? list.map(rowHtml).join('')
        : '<tr><td colspan="7" class="text-center text-secondary py-4">No applications found.</td></tr>';

    document.getElementById('recentAppsBody').innerHTML = allApps.length
        ? allApps.slice(0, 5).map((a) => `
            <tr>
                <td class="ps-3 fw-semibold">${esc(a.name)}</td>
                <td><span class="badge rounded-pill ${a.type === 'Internship' ? 'bg-danger-subtle text-danger border border-danger-subtle' : 'bg-light text-dark border'}">${esc(a.type)}</span></td>
                <td>${esc(a.topic)}</td>
                <td>${esc(a.phone || '-')}</td>
                <td><span class="badge rounded-pill bg-light text-dark border">${esc(a.status)}</span></td>
            </tr>`).join('')
        : '<tr><td colspan="5" class="text-center text-secondary py-4">No applications yet.</td></tr>';
}

/* Delete helper */
async function removeItem(type, id) {
    if (!confirm('Delete this item from MongoDB?')) return;
    try {
        if (type === 'course') await NetleapAPI.deleteCourse(id);
        if (type === 'event') await NetleapAPI.deleteEvent(id);
        if (type === 'photo') await NetleapAPI.deletePhoto(id);
        if (type === 'app') await NetleapAPI.deleteApplication(id);
        showMsg('Deleted from MongoDB.', 'secondary');
        loadDashboard();
    } catch (err) {
        showMsg(err.message, 'danger');
    }
}

/* Update application status */
async function changeStatus(id, status) {
    try {
        await NetleapAPI.updateStatus(id, status);
        loadDashboard();
    } catch (err) {
        showMsg(err.message, 'danger');
    }
}

/* View full application details modal */
function showAppDetail(id) {
    const a = allApps.find((item) => item._id === id);
    if (!a) return;
    const fields = [
        ['Type', a.type], ['Name', a.name], ['Email', a.email], ['Phone', a.phone],
        ['Course / Domain', a.topic], ['College', a.college], ['Duration', a.duration],
        ['Branch', a.branch], ['Status', a.status], ['Date', formatDate(a.createdAt)], ['Message', a.message]
    ].filter((f) => f[1]);

    document.getElementById('appDetailBody').innerHTML = '<dl class="row mb-0 small">' +
        fields.map(([k, v]) => `<dt class="col-4 text-secondary mb-2">${esc(k)}</dt><dd class="col-8 fw-medium mb-2">${esc(v)}</dd>`).join('') +
        '</dl>';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('appDetailModal')).show();
}

/* Form Submit Handlers */
document.getElementById('addCourseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await NetleapAPI.addCourse({
            title: courseTitle.value,
            stack: courseStack.value,
            duration: courseDuration.value,
            level: courseLevel.value,
            icon: courseIcon.value + ' fs-4',
            mode: courseMode.value,
            desc: courseDesc.value,
            topics: courseTopics.value
        });
        e.target.reset();
        courseMode.value = 'Offline / Online Live';
        showMsg('Course saved in MongoDB! It is now live on Courses.html.');
        loadDashboard();
    } catch (err) { showMsg(err.message, 'danger'); }
});

document.getElementById('addEventForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await NetleapAPI.addEvent(new FormData(e.target));
        e.target.reset();
        showMsg('Event saved in MongoDB! It is now live on events.html.');
        loadDashboard();
    } catch (err) { showMsg(err.message, 'danger'); }
});

document.getElementById('addPhotoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await NetleapAPI.addPhoto(new FormData(e.target));
        e.target.reset();
        showMsg('Photo saved in MongoDB! It is now live on gallery.html.');
        loadDashboard();
    } catch (err) { showMsg(err.message, 'danger'); }
});

/* Reset Demo Data */
document.getElementById('loadDemoBtn').addEventListener('click', async () => {
    if (!confirm('Reset MongoDB collections to sample demo data?')) return;
    try {
        await NetleapAPI.resetDemoData();
        showMsg('Sample demo data loaded into MongoDB.');
        loadDashboard();
    } catch (err) { showMsg(err.message, 'danger'); }
});

/* Filters & Search */
document.querySelectorAll('.app-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
        currentFilter = btn.dataset.filter;
        document.querySelectorAll('.app-filter').forEach((b) => {
            b.classList.toggle('btn-danger', b === btn);
            b.classList.toggle('btn-outline-danger', b !== btn);
        });
        renderApplications();
    });
});
document.getElementById('appSearch').addEventListener('input', renderApplications);

/* Start */
syncTabStyle();
loadDashboard();
