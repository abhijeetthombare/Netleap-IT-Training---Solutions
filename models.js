const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        stack: { type: String, required: true, trim: true },
        duration: { type: String, required: true, trim: true },
        level: { type: String, default: 'Beginner to Advanced' },
        mode: { type: String, default: 'Offline / Online Live' },
        icon: { type: String, default: 'fa-solid fa-code fs-4' },
        desc: { type: String, required: true, trim: true },
        topics: { type: [String], default: [] }
    },
    { timestamps: true }
);

const eventSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        category: {
            type: String,
            enum: ['bootcamp', 'workshop', 'seminar', 'competition'],
            default: 'workshop'
        },
        date: { type: String, default: '' },
        location: { type: String, default: '' },
        desc: { type: String, required: true, trim: true },
        image: { type: String, default: '' }
    },
    { timestamps: true }
);

const gallerySchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        category: { type: String, default: 'Training' },
        image: { type: String, required: true }
    },
    { timestamps: true }
);

const applicationSchema = new mongoose.Schema(
    {
        type: { type: String, enum: ['Internship', 'Contact'], required: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, default: '', trim: true },
        phone: { type: String, default: '', trim: true },
        college: { type: String, default: '', trim: true },
        topic: { type: String, default: 'General Inquiry', trim: true },
        duration: { type: String, default: '' },
        branch: { type: String, default: '' },
        message: { type: String, default: '' },
        status: {
            type: String,
            enum: ['New', 'Contacted', 'Approved'],
            default: 'New'
        }
    },
    { timestamps: true }
);

module.exports = {
    Course: mongoose.model('Course', courseSchema),
    Event: mongoose.model('Event', eventSchema),
    Gallery: mongoose.model('Gallery', gallerySchema),
    Application: mongoose.model('Application', applicationSchema)
};
