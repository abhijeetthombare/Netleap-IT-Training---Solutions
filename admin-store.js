/* Simple API helper connecting all pages to Node.js + MongoDB backend */
const API_BASE =
    window.location.protocol === 'file:' || (window.location.port && window.location.port !== '5000')
        ? 'http://localhost:5000/api'
        : '/api';

async function apiRequest(url, options) {
    const res = await fetch(API_BASE + url, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Server error');
    return data;
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function resolveImage(img) {
    if (!img) return '';
    if (img.startsWith('/uploads/') && API_BASE.startsWith('http')) {
        return 'http://localhost:5000' + img;
    }
    return img;
}

const NetleapAPI = {
    escapeHtml,
    resolveImage,

    // Courses
    getCourses: () => apiRequest('/courses'),
    addCourse: (course) =>
        apiRequest('/courses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(course)
        }),
    deleteCourse: (id) => apiRequest('/courses/' + id, { method: 'DELETE' }),

    // Events (uses FormData so image files upload directly to server)
    getEvents: () => apiRequest('/events'),
    addEvent: (formData) => apiRequest('/events', { method: 'POST', body: formData }),
    deleteEvent: (id) => apiRequest('/events/' + id, { method: 'DELETE' }),

    // Gallery (uses FormData so image files upload directly to server)
    getGallery: () => apiRequest('/gallery'),
    addPhoto: (formData) => apiRequest('/gallery', { method: 'POST', body: formData }),
    deletePhoto: (id) => apiRequest('/gallery/' + id, { method: 'DELETE' }),

    // Applications & Inquiries
    getApplications: () => apiRequest('/applications'),
    addApplication: (data) =>
        apiRequest('/applications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }),
    updateStatus: (id, status) =>
        apiRequest('/applications/' + id, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        }),
    deleteApplication: (id) => apiRequest('/applications/' + id, { method: 'DELETE' }),

    // Demo Data
    resetDemoData: () => apiRequest('/seed', { method: 'POST' })
};
