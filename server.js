require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const { Course, Event, Gallery, Application } = require('./models');
const { OFF_TOPIC_REPLY, BUILT_IN_COURSES, INTERNSHIPS, CUSTOM_FAQS } = require('./chatbot-knowledge');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/netleap';
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
const TARGET_WEBSITE_URL = (process.env.TARGET_WEBSITE_URL || 'https://netleapsolutions.com').trim();

function hasLiveGeminiKey() {
    return Boolean(GEMINI_API_KEY) && GEMINI_API_KEY !== 'PASTE_YOUR_GEMINI_API_KEY_HERE';
}

/* ==================== REAL-TIME TARGET WEBSITE FETCHER ==================== */
let liveSiteCache = { pages: [], fetchedAt: 0, url: TARGET_WEBSITE_URL };
const SITE_CACHE_MS = 10 * 60 * 1000; // 10 minutes

function htmlToCleanText(html) {
    return String(html || '')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<(script|style|noscript|svg|iframe)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim();
}

function extractInternalLinks(html, baseUrl) {
    const links = new Set();
    const re = /href\s*=\s*["']([^"'#]+)["']/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
        try {
            const resolved = new URL(m[1], baseUrl);
            if (
                (resolved.protocol === 'http:' || resolved.protocol === 'https:') &&
                resolved.hostname === baseUrl.hostname &&
                !/\.(css|js|png|jpe?g|gif|webp|svg|ico|pdf|mp4|zip|woff2?)$/i.test(resolved.pathname)
            ) {
                resolved.hash = '';
                links.add(resolved.href);
            }
        } catch (_) {}
    }
    const priority = /about|course|contact|intern|event|career|place|service|train|batch/i;
    return Array.from(links)
        .filter((u) => u !== baseUrl.href)
        .sort((a, b) => Number(priority.test(b)) - Number(priority.test(a)))
        .slice(0, 5);
}

async function fetchPageWithTimeout(url, ms = 7000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
        const res = await fetch(url, {
            signal: ctrl.signal,
            headers: { 'User-Agent': 'NetLeap-Website-Assistant/1.0' }
        });
        if (!res.ok) return null;
        const type = res.headers.get('content-type') || '';
        if (!type.includes('text/html')) return null;
        return await res.text();
    } catch (_) {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

async function getLiveWebsitePages(forceRefresh = false) {
    if (
        !forceRefresh &&
        liveSiteCache.pages.length > 0 &&
        liveSiteCache.url === TARGET_WEBSITE_URL &&
        Date.now() - liveSiteCache.fetchedAt < SITE_CACHE_MS
    ) {
        return liveSiteCache.pages;
    }

    let baseUrl;
    try {
        baseUrl = new URL(TARGET_WEBSITE_URL);
        if (baseUrl.protocol !== 'http:' && baseUrl.protocol !== 'https:') return [];
    } catch (_) {
        return [];
    }

    const homeHtml = await fetchPageWithTimeout(baseUrl.href);
    if (!homeHtml) return liveSiteCache.pages;

    const pages = [{ url: baseUrl.href, text: htmlToCleanText(homeHtml).slice(0, 4500) }];
    const subLinks = extractInternalLinks(homeHtml, baseUrl);

    const subResults = await Promise.all(
        subLinks.map(async (link) => {
            const html = await fetchPageWithTimeout(link);
            if (!html) return null;
            return { url: link, text: htmlToCleanText(html).slice(0, 3000) };
        })
    );

    for (const p of subResults) {
        if (p && p.text.length > 40) pages.push(p);
    }

    liveSiteCache = { pages, fetchedAt: Date.now(), url: TARGET_WEBSITE_URL };
    return pages;
}

function buildLiveWebsiteSnippet(pages, query) {
    if (!pages.length) return '(Live website could not be reached right now.)';
    const words = String(query || '')
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 3);

    const ranked = pages.slice().sort((a, b) => {
        const sa = words.reduce((acc, w) => acc + (a.text.toLowerCase().includes(w) ? 1 : 0), 0);
        const sb = words.reduce((acc, w) => acc + (b.text.toLowerCase().includes(w) ? 1 : 0), 0);
        return sb - sa;
    });

    return ranked
        .slice(0, 4)
        .map((p) => `[SOURCE: ${p.url}]\n${p.text.slice(0, 2200)}`)
        .join('\n\n');
}

/* Ensure uploads folder exists */
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

/* Middleware */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadsDir));
app.use(express.static(__dirname));

/* Multer setup for real image uploads */
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed.'));
        }
    }
});

/* Default route opens home page */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'netleap.html'));
});

/* Helper to safely remove local uploaded image when deleting an item */
function removeUploadedFile(imagePath) {
    if (imagePath && imagePath.startsWith('/uploads/')) {
        const filePath = path.join(__dirname, imagePath);
        if (fs.existsSync(filePath)) {
            fs.unlink(filePath, () => { });
        }
    }
}

// /* Sample demo data */
// const DEMO_COURSES = [
//     {
//         title: 'DevOps Engineering',
//         stack: 'Linux, Docker, Kubernetes, Jenkins',
//         duration: '3 - 4 Months',
//         level: 'Intermediate',
//         icon: 'fa-solid fa-gears fs-4',
//         mode: 'Offline / Online Live',
//         desc: 'Learn CI/CD pipelines, containerization, and cloud deployment automation with real-world DevOps labs.',
//         topics: [
//             'Linux Administration & Shell Scripting',
//             'Git, GitHub & CI/CD with Jenkins',
//             'Docker Containers & Compose',
//             'Kubernetes Basics & Cloud Deployment'
//         ]
//     },
//     {
//         title: 'Power BI & Excel Analytics',
//         stack: 'Power BI, SQL, Advanced Excel',
//         duration: '2 - 3 Months',
//         level: 'Beginner Friendly',
//         icon: 'fa-solid fa-chart-line fs-4',
//         mode: 'Offline / Online Live',
//         desc: 'Create interactive business dashboards, automated reports, and KPI visuals using Excel, SQL, and Power BI.',
//         topics: [
//             'Advanced Excel Formulas & Pivot Tables',
//             'SQL Basics for Data Extraction',
//             'Power Query Data Cleaning & Modeling',
//             'Interactive Power BI Dashboards'
//         ]
//     }
// ];

// const DEMO_EVENTS = [
//     {
//         title: 'Full Stack Weekend Bootcamp',
//         category: 'bootcamp',
//         date: '2027-01-10',
//         location: 'Chhatrapati Sambhaji Nagar Branch',
//         desc: 'Two-day hands-on bootcamp covering HTML, Bootstrap 5, JavaScript, and deploying a live portfolio site.',
//         image: './assets/courses.gif'
//     },
//     {
//         title: 'AWS Cloud Hands-on Workshop',
//         category: 'workshop',
//         date: '2027-01-18',
//         location: 'Sangamner Branch',
//         desc: 'Deploy your first cloud server, S3 static website, and IAM security policy in a guided lab session.',
//         image: './assets/Network.jpg'
//     },
//     {
//         title: 'AI & Future Careers Seminar',
//         category: 'seminar',
//         date: '2027-01-25',
//         location: 'Chhatrapati Sambhaji Nagar & Online',
//         desc: 'Expert session on career roadmaps in Artificial Intelligence, Data Science, and Cloud Computing.',
//         image: './assets/gallery1.jfif'
//     }
// ];

// const DEMO_GALLERY = [
//     { title: 'NetLeap Team & Batch Visit', category: 'Student Life', image: './assets/gallery1.jfif' },
//     { title: 'Cloud & Network Lab Setup', category: 'Training', image: './assets/Network.jpg' }
// ];

// const DEMO_APPLICATIONS = [
//     {
//         type: 'Internship',
//         name: 'Demo Applicant 1',
//         email: 'student1@example.com',
//         phone: '9876543210',
//         college: 'Sample Engineering College',
//         topic: 'Fullstack Web Development',
//         duration: '3 Months',
//         branch: 'Chhatrapati Sambhaji Nagar',
//         message: 'Interested in hands-on React and Node.js live project internship.',
//         status: 'New'
//     },
//     {
//         type: 'Internship',
//         name: 'Demo Applicant 2',
//         email: 'student2@example.com',
//         phone: '9822334455',
//         college: 'Sample Science College',
//         topic: 'Data Science / Analytics',
//         duration: '6 Months',
//         branch: 'Sangamner',
//         message: 'Looking for practical Python and Power BI training.',
//         status: 'Contacted'
//     },
//     {
//         type: 'Contact',
//         name: 'Demo Inquiry 1',
//         email: 'inquiry1@example.com',
//         phone: '9765432109',
//         topic: 'Cloud Computing',
//         message: 'Please share upcoming AWS batch timings and fees.',
//         status: 'Approved'
//     },
//     {
//         type: 'Contact',
//         name: 'Demo Inquiry 2',
//         email: 'inquiry2@example.com',
//         phone: '9011223344',
//         topic: 'Python Development',
//         message: 'Is weekend batch available for working students?',
//         status: 'New'
//     }
// ];

async function seedDatabase(force = false) {
    if (force) {
        await Promise.all([
            Course.deleteMany({}),
            Event.deleteMany({}),
            Gallery.deleteMany({}),
            Application.deleteMany({})
        ]);
    } else {
        const counts = await Promise.all([
            Course.countDocuments(),
            Event.countDocuments(),
            Gallery.countDocuments(),
            Application.countDocuments()
        ]);
        if (counts.some((c) => c > 0)) return false;
    }

    await Course.insertMany(DEMO_COURSES);
    await Event.insertMany(DEMO_EVENTS);
    await Gallery.insertMany(DEMO_GALLERY);
    await Application.insertMany(DEMO_APPLICATIONS);
    return true;
}

/* ==================== COURSES API ==================== */
app.get('/api/courses', async (req, res) => {
    try {
        const list = await Course.find().sort({ createdAt: -1 });
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/courses', async (req, res) => {
    try {
        const { title, stack, duration, level, mode, icon, desc, topics } = req.body;
        const topicList = Array.isArray(topics)
            ? topics
            : String(topics || '')
                .split('\n')
                .map((t) => t.trim())
                .filter(Boolean);

        const course = await Course.create({
            title,
            stack,
            duration,
            level: level || 'Beginner to Advanced',
            mode: mode || 'Offline / Online Live',
            icon: icon || 'fa-solid fa-code fs-4',
            desc,
            topics: topicList.length ? topicList : ['Fundamentals & Core Concepts', 'Hands-on Labs & Live Project']
        });
        res.status(201).json(course);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/courses/:id', async (req, res) => {
    try {
        const deleted = await Course.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ error: 'Course not found' });
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

/* ==================== EVENTS API ==================== */
app.get('/api/events', async (req, res) => {
    try {
        const list = await Event.find().sort({ createdAt: -1 });
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/events', upload.single('imageFile'), async (req, res) => {
    try {
        const { title, category, date, location, desc, imageUrl } = req.body;
        const image = req.file ? '/uploads/' + req.file.filename : (imageUrl || '').trim();
        const ev = await Event.create({ title, category, date, location, desc, image });
        res.status(201).json(ev);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/events/:id', async (req, res) => {
    try {
        const deleted = await Event.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ error: 'Event not found' });
        removeUploadedFile(deleted.image);
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

/* ==================== GALLERY API ==================== */
app.get('/api/gallery', async (req, res) => {
    try {
        const list = await Gallery.find().sort({ createdAt: -1 });
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/gallery', upload.single('imageFile'), async (req, res) => {
    try {
        const { title, category, imageUrl } = req.body;
        const image = req.file ? '/uploads/' + req.file.filename : (imageUrl || '').trim();
        if (!image) return res.status(400).json({ error: 'Please upload an image file or paste an image URL.' });

        const photo = await Gallery.create({ title, category: category || 'Training', image });
        res.status(201).json(photo);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/gallery/:id', async (req, res) => {
    try {
        const deleted = await Gallery.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ error: 'Photo not found' });
        removeUploadedFile(deleted.image);
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

/* ==================== APPLICATIONS API ==================== */
app.get('/api/applications', async (req, res) => {
    try {
        const list = await Application.find().sort({ createdAt: -1 });
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/applications', async (req, res) => {
    try {
        const appEntry = await Application.create(req.body);
        res.status(201).json(appEntry);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.patch('/api/applications/:id', async (req, res) => {
    try {
        const updated = await Application.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true, runValidators: true }
        );
        if (!updated) return res.status(404).json({ error: 'Application not found' });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/applications/:id', async (req, res) => {
    try {
        const deleted = await Application.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ error: 'Application not found' });
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

/* ==================== STRICT WEBSITE-ONLY CHATBOT API ==================== */
function matchesKeyword(msg, kw) {
    if (kw.length <= 3) {
        const re = new RegExp('\\b' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
        return re.test(msg);
    }
    return msg.includes(kw);
}

async function buildSystemPrompt(allCourses, dbEvents, liveSiteSnippet) {
    const courseLines = allCourses
        .map((c) => `- ${c.title} | Stack: ${c.stack} | Duration: ${c.duration}${c.desc ? ' | ' + c.desc : ''}`)
        .join('\n');

    const eventLines = dbEvents.length
        ? dbEvents
              .map((e) => `- ${e.title} (${e.category})${e.date ? ' on ' + e.date : ''}${e.location ? ' at ' + e.location : ''}: ${e.desc}`)
              .join('\n')
        : '- Web Development Workshop\n- IT Career Seminar\n- Coding Competition';

    const internshipLines = INTERNSHIPS.map((i) => `- ${i}`).join('\n');
    const faqLines = CUSTOM_FAQS.map((f) => `- [${f.keywords.slice(0, 3).join(', ')}]: ${f.reply.replace(/\n/g, ' ')}`).join('\n');

    return `You are the official AI Assistant for **Netleap IT Training & Solutions** (${TARGET_WEBSITE_URL}).

STRICT RULES (MUST FOLLOW):
1. Answer ONLY questions about **Netleap IT Training & Solutions** using the real-time website content from ${TARGET_WEBSITE_URL} and our live local database facts below.
2. If the user asks about ANYTHING unrelated to NetLeap (politics, movies, cricket, weather, jokes, recipes, math homework, general coding tutorials, other companies, news, etc.), DO NOT answer it. Politely reply with:
   "${OFF_TOPIC_REPLY}"
3. Never invent fake fees, fake placement packages, fake student names, or fake dates that are not present in the facts below. If fees/timings are not listed, tell the user to contact the branches directly.
4. ALWAYS reply ONLY in clear, professional English — even if the user writes in Marathi, Hindi, or Hinglish.
5. Keep answers short, clear, friendly, and include clickable markdown links when helpful (e.g., [Courses Page](Courses.html), [Internship Page](internship.html), [Events Page](events.html), [Contact Page](contact.html), [About Page](about.html), or [${TARGET_WEBSITE_URL}](${TARGET_WEBSITE_URL})).

REAL-TIME CONTENT FETCHED FROM ${TARGET_WEBSITE_URL}:
${liveSiteSnippet}

LIVE LOCAL DATABASE (COURSES - ${allCourses.length} total):
${courseLines}

LIVE LOCAL DATABASE (EVENTS):
${eventLines}

INTERNSHIPS (45 Days / 3 Months / 6 Months):
${internshipLines}

ADDITIONAL VERIFIED FACTS:
${faqLines}`;
}

async function askGemini(message, history, systemPrompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

    const contents = [];
    if (Array.isArray(history)) {
        for (const h of history.slice(-6)) {
            if (h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim()) {
                contents.push({ role: h.role, parts: [{ text: h.text.slice(0, 600) }] });
            }
        }
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    const apiRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 1000
            }
        })
    });

    const data = await apiRes.json();
    if (!apiRes.ok) {
        throw new Error(data?.error?.message || `Gemini API HTTP ${apiRes.status}`);
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) throw new Error('Empty response from Gemini API.');
    return reply.trim();
}

/* Refresh live content cache from TARGET_WEBSITE_URL */
app.post('/api/chat/refresh', async (req, res) => {
    try {
        const pages = await getLiveWebsitePages(true);
        res.json({
            ok: true,
            url: TARGET_WEBSITE_URL,
            pagesCount: pages.length,
            message: pages.length
                ? `Synced ${pages.length} live page(s) from ${TARGET_WEBSITE_URL}.`
                : `Could not reach ${TARGET_WEBSITE_URL} right now.`
        });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

app.post('/api/chat', async (req, res) => {
    try {
        const raw = String(req.body.message || '').trim();
        const history = Array.isArray(req.body.history) ? req.body.history : [];
        if (!raw) return res.json({ reply: OFF_TOPIC_REPLY, onTopic: false, mode: 'local' });
        const msg = raw.toLowerCase();

        // Load LIVE MongoDB data + REAL-TIME original website content in parallel
        const [dbCourses, dbEvents, livePages] = await Promise.all([
            Course.find().sort({ createdAt: -1 }),
            Event.find().sort({ createdAt: -1 }).limit(10),
            getLiveWebsitePages(false)
        ]);
        const allCourses = [
            ...BUILT_IN_COURSES.map((c) => ({ title: c.name, stack: c.stack, duration: c.duration, desc: '' })),
            ...dbCourses.map((c) => ({ title: c.title, stack: c.stack, duration: c.duration, desc: c.desc }))
        ];

        // 1. LIVE GEMINI AI MODE (searches real-time TARGET_WEBSITE_URL + MongoDB)
        if (hasLiveGeminiKey()) {
            try {
                const liveSnippet = buildLiveWebsiteSnippet(livePages, raw);
                const systemPrompt = await buildSystemPrompt(allCourses, dbEvents, liveSnippet);
                const aiReply = await askGemini(raw, history, systemPrompt);
                return res.json({
                    reply: aiReply,
                    onTopic: true,
                    mode: 'ai',
                    sourceUrl: TARGET_WEBSITE_URL,
                    pagesSynced: livePages.length
                });
            } catch (aiErr) {
                console.error('Gemini API error (falling back to local bot):', aiErr.message);
            }
        }

        // 2. LOCAL FALLBACK MODE (works offline or before API key is added)
        const isInternshipOnly = msg.includes('internship') && !msg.includes('course');
        if (!isInternshipOnly) {
            const strictCourse = allCourses.find((c) => {
                const key = c.title.toLowerCase();
                if (msg.includes(key)) return true;
                const tokens = key.split(/[\s/&,-]+/).filter((w) =>
                    w.length >= 3 && !['and', 'the', 'for', 'web', 'data', 'development', 'engineering', 'computing', 'designing', 'analytics', 'excel'].includes(w)
                );
                return tokens.some((w) => matchesKeyword(msg, w));
            });

            if (strictCourse && !['hello', 'hi', 'hey', 'namaskar'].includes(msg)) {
                const descLine = strictCourse.desc ? `\n${strictCourse.desc}` : '';
                return res.json({
                    reply: `**${strictCourse.title}**\n• **Skills:** ${strictCourse.stack}\n• **Duration:** ${strictCourse.duration}${descLine}\n\nExplore full syllabus & details: [Courses Page](Courses.html)`,
                    onTopic: true,
                    mode: 'local'
                });
            }
        }

        if (['event', 'events', 'workshop', 'workshops', 'bootcamp', 'bootcamps', 'seminar', 'seminars', 'competition', 'competitions'].some((k) => matchesKeyword(msg, k))) {
            const lines = dbEvents.slice(0, 5).map((e) =>
                `• **${e.title}** (${e.category})${e.date ? ' — ' + e.date : ''}${e.location ? ' @ ' + e.location : ''}`
            );
            const body = lines.length
                ? lines.join('\n')
                : '• Web Development Workshop\n• IT Career Seminar\n• Coding Competition';
            return res.json({
                reply: `**NetLeap Events & Workshops:**\n${body}\n\nView all events: [Events Page](events.html)`,
                onTopic: true,
                mode: 'local'
            });
        }

        if (['course', 'courses', 'class', 'classes', 'syllabus', 'training', 'program', 'programs', 'konte', 'learn'].some((k) => matchesKeyword(msg, k))) {
            const list = allCourses.map((c) => `• **${c.title}** (${c.duration})`).join('\n');
            return res.json({
                reply: `**Courses Offered at NetLeap (${allCourses.length}):**\n${list}\n\nClick **Explore More →** on any card for full details: [Courses Page](Courses.html)`,
                onTopic: true,
                mode: 'local'
            });
        }

        if (['internship', 'internships', 'intern', 'interns', '45 days', '3 months', '6 months', 'apply'].some((k) => matchesKeyword(msg, k))) {
            const list = INTERNSHIPS.map((name) => `• ${name}`).join('\n');
            return res.json({
                reply: `**NetLeap Internships (45 Days / 3 / 6 Months):**\n${list}\n\nClick **Apply Now** on any domain to submit the popup form: [Internship Page](internship.html)`,
                onTopic: true,
                mode: 'local'
            });
        }

        for (const faq of CUSTOM_FAQS) {
            if (faq.keywords.some((kw) => matchesKeyword(msg, kw))) {
                return res.json({ reply: faq.reply, onTopic: true, mode: 'local' });
            }
        }

        return res.json({ reply: OFF_TOPIC_REPLY, onTopic: false, mode: 'local' });
    } catch (err) {
        return res.status(500).json({ reply: 'Bot server error. Please make sure Node.js & MongoDB are running.', onTopic: false, mode: 'error' });
    }
});

/* ==================== RESET DEMO DATA API ==================== */
app.post('/api/seed', async (req, res) => {
    try {
        await seedDatabase(true);
        res.json({ ok: true, message: 'Sample demo data loaded into MongoDB.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* Error handler (e.g., Multer upload errors) */
app.use((err, req, res, next) => {
    res.status(400).json({ error: err.message || 'Request failed' });
});

/* Connect to MongoDB & Start Server */
mongoose
    .connect(MONGO_URI)
    .then(async () => {
        console.log('MongoDB connected:', MONGO_URI);
        const seeded = await seedDatabase(false);
        if (seeded) console.log('Sample demo data added to MongoDB.');
        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
            console.log(`Admin Panel:   http://localhost:${PORT}/admin.html`);
            console.log(`Live Website:  ${TARGET_WEBSITE_URL}`);
            console.log(
                hasLiveGeminiKey()
                    ? `Chatbot Mode:  LIVE Gemini AI (${GEMINI_MODEL}) + Real-time website sync`
                    : 'Chatbot Mode:  Local fallback (add GEMINI_API_KEY in .env for Live AI)'
            );
            // Warm up live website cache in background
            getLiveWebsitePages(true).then((pages) => {
                if (pages.length) console.log(`Synced ${pages.length} live page(s) from ${TARGET_WEBSITE_URL}`);
            });
        });
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err.message);
        console.error('Make sure MongoDB service is running on 127.0.0.1:27017');
        process.exit(1);
    });
