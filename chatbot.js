/* NetLeap Website-Only Chatbot Widget (Bootstrap 5, responsive) */
(function () {
    const CHAT_API =
        window.location.protocol === 'file:' || (window.location.port && window.location.port !== '5000')
            ? 'http://localhost:5000/api/chat'
            : '/api/chat';

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatReply(text) {
        return escapeHtml(text)
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-danger fw-semibold">$1</a>')
            .replace(/\n/g, '<br>');
    }

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
        <div id="nlChatBox" class="card border rounded-4 shadow-lg bg-white d-none position-fixed"
            style="bottom: 86px; right: 16px; width: min(360px, calc(100vw - 24px)); height: min(490px, 72vh); z-index: 1080; overflow: hidden;">
            <div class="card-header bg-danger text-white py-3 px-3 d-flex align-items-center justify-content-between">
                <div class="d-flex align-items-center gap-2">
                    <div class="bg-white text-danger rounded-circle d-inline-flex align-items-center justify-content-center" style="width:36px;height:36px;">
                        <i class="fa-solid fa-robot"></i>
                    </div>
                    <div class="lh-sm">
                        <div class="fw-bold small">NetLeap Assistant</div>
                        <small id="nlChatMode" class="opacity-75" style="font-size:0.7rem;">● Answers only about this website</small>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <button type="button" id="nlChatRefresh" class="btn btn-sm text-white p-1" title="Sync latest NetLeap website data" aria-label="Refresh website data">
                        <i class="fa-solid fa-rotate"></i>
                    </button>
                    <button type="button" id="nlChatClose" class="btn-close btn-close-white btn-sm" aria-label="Close chat"></button>
                </div>
            </div>

            <div id="nlChatMessages" class="card-body bg-light p-3 overflow-y-auto d-flex flex-column gap-2" style="flex: 1 1 auto;">
                <div class="bg-white border rounded-3 p-2 small shadow-sm" style="max-width: 90%;">
                    Hello! I am the <strong>NetLeap Assistant</strong> 👋<br>
                    Ask me anything about our <strong>courses, internships, events, founder, branches, placements, or contact details</strong>.
                </div>
            </div>

            <div class="bg-white border-top px-2 pt-2 d-flex flex-wrap gap-1" id="nlChatChips">
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill py-0 px-2" style="font-size:0.72rem;" data-q="Courses">Courses</button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill py-0 px-2" style="font-size:0.72rem;" data-q="Internships">Internships</button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill py-0 px-2" style="font-size:0.72rem;" data-q="Events">Events</button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill py-0 px-2" style="font-size:0.72rem;" data-q="Branches">Branches</button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill py-0 px-2" style="font-size:0.72rem;" data-q="Founder">Founder</button>
                <button type="button" class="btn btn-sm btn-outline-danger rounded-pill py-0 px-2" style="font-size:0.72rem;" data-q="Contact">Contact</button>
            </div>

            <form id="nlChatForm" class="card-footer bg-white border-top-0 p-2 d-flex gap-2">
                <input id="nlChatInput" type="text" class="form-control form-control-sm rounded-pill" placeholder="Ask about NetLeap..." autocomplete="off" required>
                <button type="submit" class="btn btn-danger btn-sm rounded-circle flex-shrink-0 d-inline-flex align-items-center justify-content-center" style="width:34px;height:34px;" aria-label="Send">
                    <i class="fa-solid fa-paper-plane small"></i>
                </button>
            </form>
        </div>

        <button type="button" id="nlChatToggle"
            class="btn btn-danger rounded-circle shadow-lg position-fixed d-inline-flex align-items-center justify-content-center"
            style="bottom: 18px; right: 18px; width: 56px; height: 56px; z-index: 1080;"
            aria-label="Open NetLeap Assistant">
            <i class="fa-solid fa-robot fs-4"></i>
        </button>
    `;
    document.body.appendChild(wrapper);

    const chatBox = document.getElementById('nlChatBox');
    const chatToggle = document.getElementById('nlChatToggle');
    const chatClose = document.getElementById('nlChatClose');
    const chatRefresh = document.getElementById('nlChatRefresh');
    const chatForm = document.getElementById('nlChatForm');
    const chatInput = document.getElementById('nlChatInput');
    const messages = document.getElementById('nlChatMessages');
    const chatMode = document.getElementById('nlChatMode');
    const chatHistory = [];

    function addBubble(html, isUser) {
        const div = document.createElement('div');
        div.className = isUser
            ? 'bg-danger text-white rounded-3 p-2 small align-self-end shadow-sm'
            : 'bg-white border rounded-3 p-2 small align-self-start shadow-sm';
        div.style.maxWidth = '90%';
        div.innerHTML = html;
        messages.appendChild(div);
        messages.scrollTop = messages.scrollHeight;
        return div;
    }

    async function sendMessage(text) {
        const msg = text.trim();
        if (!msg) return;
        addBubble(escapeHtml(msg), true);
        chatInput.value = '';

        const typing = addBubble('<span class="text-secondary">Typing...</span>', false);
        try {
            const res = await fetch(CHAT_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: msg, history: chatHistory })
            });
            const data = await res.json();
            const replyText = data.reply || 'Sorry, no response.';
            typing.innerHTML = formatReply(replyText);

            chatHistory.push({ role: 'user', text: msg });
            chatHistory.push({ role: 'model', text: replyText });
            if (chatHistory.length > 8) chatHistory.splice(0, 2);

            if (chatMode) {
                chatMode.textContent = data.mode === 'ai'
                    ? `● Live AI • ${data.pagesSynced || 0} live page(s) synced`
                    : '● Answers only about this website';
            }
        } catch (err) {
            typing.innerHTML = 'Unable to connect to the NetLeap bot server. Make sure Node.js server is running (<code>npm.cmd start</code>).';
        }
        messages.scrollTop = messages.scrollHeight;
    }

    chatToggle.addEventListener('click', () => {
        const isHidden = chatBox.classList.toggle('d-none');
        chatBox.classList.toggle('d-flex', !isHidden);
        if (!isHidden) {
            chatBox.style.flexDirection = 'column';
            chatInput.focus();
        }
    });

    chatClose.addEventListener('click', () => {
        chatBox.classList.add('d-none');
        chatBox.classList.remove('d-flex');
    });

    chatRefresh.addEventListener('click', async () => {
        const icon = chatRefresh.querySelector('i');
        icon.classList.add('fa-spin');
        try {
            const refreshUrl = CHAT_API + '/refresh';
            const res = await fetch(refreshUrl, { method: 'POST' });
            const data = await res.json();
            addBubble(escapeHtml(data.message || 'Live website refreshed!'), false);
        } catch (err) {
            addBubble('Could not refresh live website right now.', false);
        } finally {
            icon.classList.remove('fa-spin');
        }
    });

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        sendMessage(chatInput.value);
    });

    document.querySelectorAll('#nlChatChips button').forEach((btn) => {
        btn.addEventListener('click', () => sendMessage(btn.dataset.q));
    });
})();
