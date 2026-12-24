// /* =========================================================================
//    NetLeap Chatbot Knowledge Base (Easy to Train / Edit!)
//    -------------------------------------------------------------------------
//    To teach the bot new answers about this website, simply add an entry
//    inside CUSTOM_FAQS below. The bot answers ONLY about NetLeap and politely
//    refuses every unrelated question.
//    ========================================================================= */

// const OFF_TOPIC_REPLY =
//     "I am the NetLeap IT Training & Solutions assistant. I can only answer questions about this website — courses, internships, events, founder, branches, placements, careers, gallery, and contact details.";

// const BUILT_IN_COURSES = [
//     { name: 'Full Stack Development', stack: 'React, Node.js, MongoDB', duration: '4 - 6 Months' },
//     { name: 'Python Development', stack: 'Python, Django, Flask', duration: '3 - 4 Months' },
//     { name: 'Java Development', stack: 'Core Java, Advanced Java', duration: '4 - 6 Months' },
//     { name: 'Artificial Intelligence', stack: 'AI, ML, Deep Learning', duration: '4 - 6 Months' },
//     { name: 'Data Science', stack: 'Python, SQL, Analytics, Power BI', duration: '3 - 6 Months' },
//     { name: 'Cloud Computing', stack: 'AWS, Microsoft Azure', duration: '3 - 5 Months' },
//     { name: 'Cyber Security', stack: 'Network Security, Ethical Hacking', duration: '3 - 6 Months' },
//     { name: 'Web Designing', stack: 'HTML, CSS, Bootstrap, JavaScript', duration: '2 - 3 Months' }
// ];

// const INTERNSHIPS = [
//     'Data Science / Analytics',
//     'AI / ML',
//     'Python',
//     'Java Development',
//     'Fullstack Web Development',
//     'Cloud Computing',
//     'Data Network',
//     'Android / Flutter',
//     'UI / UX',
//     'Cyber Security',
//     'Ethical + Penetration Testing'
// ];

// /* Add your own website Q&A here anytime to train the bot! */
// const CUSTOM_FAQS = [
//     {
//         keywords: ['hi', 'hello', 'hey', 'hii', 'namaskar', 'namaste', 'help'],
//         reply:
//             'Hello! Welcome to **Netleap IT Training & Solutions** 👋\nI can help you with:\n• Courses & durations\n• Internships (45 Days / 3 / 6 Months)\n• Upcoming Events & Workshops\n• Founder & Team\n• Branches, Contact & Placements\n\nAsk me anything about NetLeap!'
//     },
//     {
//         keywords: ['founder', 'director', 'mrunal', 'dahale', 'owner', 'malak'],
//         reply:
//             '**Mrs. Mrunal Dahale** is the **Founder & Director** of Netleap IT Training & Solutions.\nShe leads IT Infrastructure Management, Red Hat Enterprise Linux, Hardware/Networking, Cisco, AWS, Virtualization, and corporate training programs.\n\nVisit: [About Page](about.html#team)'
//     },
//     {
//         keywords: ['snehal', 'kulthe', 'branch manager', 'manager'],
//         reply:
//             '**Mrs. Snehal A. Kulthe** is listed as **Branch Manager** on our team page.\n\nVisit: [About Page](about.html#team)'
//     },
//     {
//         keywords: ['faculty', 'team', 'teacher', 'trainer', 'mentor', 'trainers', 'faculties'],
//         reply:
//             'Our leadership & faculty team includes:\n• **Mrs. Mrunal Dahale** — Founder & Director\n• **Mrs. Snehal A. Kulthe** — Branch Manager\n• Web & Full Stack Trainer\n• Cloud & Network Trainer\n• Python & AI Trainer\n• Java & Security Trainer\n\nVisit: [Our Team](about.html#team)'
//     },
//     {
//         keywords: ['branch', 'branches', 'address', 'location', 'kuthe', 'sangamner', 'sambhaji', 'aurangabad', 'nashik', 'netleap address'],
//         reply:
//             'NetLeap has **2 branches**:\n\n1️⃣ **Chhatrapati Sambhaji Nagar Branch**\nShop No.111, First Floor, BIZ SQUARE, Near Kamalnayan Bajaj Hospital, Gut No.58, Beed Bypass Road, Chhatrapati Sambhaji Nagar, Maharashtra 431010\n📞 8766939070\n\n2️⃣ **Sangamner Branch**\nNiraja Vikas Vardhini, In front of Petit College, Savitribai Phule Chowk, Sangamner, Maharashtra 422605\n📞 9156194812\n\nVisit: [Contact & Map](contact.html)'
//     },
//     {
//         keywords: ['contact', 'phone', 'phone number', 'mobile', 'email', 'mail', 'gmail', 'sampark', 'fee', 'fees', 'admission', 'timing', 'batch', 'batches'],
//         reply:
//             'For **fees, batch timings, or admissions**, please contact us directly:\n• 📞 **Chh. Sambhaji Nagar:** 8766939070\n• 📞 **Sangamner:** 9156194812\n• ✉️ **Email:** nitssambhajinagar@gmail.com\n• 🌐 **Website:** https://netleapsolutions.com\n\nOr send an inquiry here: [Contact Page](contact.html)'
//     },
//     {
//         keywords: ['achievement', 'achievements', 'students trained', 'rating', 'review', 'award', 'awards', 'certification', 'certifications'],
//         reply:
//             '**NetLeap Achievements:**\n• **1000+** Students Trained\n• **100+** Certifications Issued\n• **350+** Internships Completed\n• **120+** Real World Projects\n• **15+** Industry Partners\n• Rated **4.9/5** by learners\n\nVisit: [Home Page](netleap.html)'
//     },
//     {
//         keywords: ['placement', 'placements', 'placed', 'recruiter', 'recruiters', 'achiever', 'achievers', 'hiring partner', 'placed in'],
//         reply:
//             'Our placement partners showcased on the website include **Microsoft, Amazon, Google, Red Hat, TCS, Infosys, Cisco, IBM, Wipro, Capgemini, Cognizant, Accenture, Tech Mahindra, HCLTech, Oracle, and Deloitte**.\n\nVisit: [Placement Section](netleap.html#placed-students)'
//     },
//     {
//         keywords: ['career', 'careers', 'hiring', 'vacancy', 'vacancies', 'job opening', 'openings', 'netleap jobs'],
//         reply:
//             '**Current Career & Intern Openings at NetLeap:**\n• Web Developer (HTML, CSS, JS, React)\n• UI/UX Designer\n• Python Developer\n• Hiring Interns: Full Stack Web Intern, Python / AI Intern, Cloud & Networking Intern\n\nVisit: [Career Page](career.html)'
//     },
//     {
//         keywords: ['gallery', 'photo', 'photos', 'memories', 'netleap photos'],
//         reply:
//             'Explore our training sessions, workshops, student activities, and memories in the Gallery!\n\nVisit: [Gallery Page](gallery.html)'
//     },
//     {
//         keywords: ['about netleap', 'about us', 'about institute', 'mission', 'vision', 'why netleap', 'why choose netleap', 'netleap', 'mahiti'],
//         reply:
//             '**Netleap IT Training & Solutions** offers industry-oriented IT training, practical labs, live projects, internships, and globally recognized certifications.\nWe focus on **Practical Training, Expert Guidance, and Live Projects**.\n\nVisit: [About Page](about.html)'
//     },
//     {
//         keywords: ['admin', 'admin panel', 'dashboard'],
//         reply:
//             'The **Admin Dashboard** is used to manage courses, events, gallery photos, and view submitted applications in MongoDB.\n\nVisit: [Admin Panel](admin.html)'
//     },
//     {
//         keywords: ['demo video', 'watch demo', 'netleap video'],
//         reply:
//             'You can watch the **Netleap Demo Video** directly on the Home page by clicking the **Watch Demo** button!\n\nVisit: [Home Page](netleap.html)'
//     },
//     {
//         keywords: ['thank', 'thanks', 'thank you', 'dhanyawad', 'bye'],
//         reply:
//             'You are welcome! Feel free to ask anytime if you need more information about **Netleap IT Training & Solutions**. 😊'
//     }
// ];

// module.exports = {
//     OFF_TOPIC_REPLY,
//     BUILT_IN_COURSES,
//     INTERNSHIPS,
//     CUSTOM_FAQS
// };
