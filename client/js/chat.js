/**
 * chat.js
 * 
 * Logic combining REST endpoints (history) and WebSockets (live events).
 */

document.addEventListener('DOMContentLoaded', async () => {
  const token = api.getToken();
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  let socket = null;
  let activeConversationId = null;
  let myUserId = null;

  // UI Elements
  const conversationList = document.getElementById('conversation-list');
  const messageContainer = document.getElementById('message-container');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  
  const emptyState = document.getElementById('chat-empty-state');
  const activeState = document.getElementById('chat-active-state');
  
  const activeName = document.getElementById('active-chat-name');
  const activeAvatar = document.getElementById('active-chat-avatar');
  const activeListing = document.getElementById('active-chat-listing');
  const typingIndicator = document.getElementById('typing-indicator');

  // 1. Fetch My Profile (Need to know my ID to place bubbles Left vs Right)
  const meRes = await api.get('/auth/me');
  if (meRes.status === 200 && meRes.data.success) {
    myUserId = meRes.data.data.user._id;
  }

  // 2. Initialize Socket.io (passes JWT auth)
  socket = io('http://localhost:5000', {
    auth: { token: token }
  });

  socket.on('connect', () => {
    console.log('✅ Connected to WebSockets live');
  });

  socket.on('connect_error', (err) => {
    console.error('Socket Connection Error:', err.message);
    alert('Failed to connect to real-time chat server.');
  });

  // 3. Setup Socket Listeners globally
  socket.on('receive_message', (msg) => {
    if (msg.conversationId === activeConversationId) {
      appendMessageBubble(msg);
    }
  });

  socket.on('message_sent', (msg) => {
    // Fired after my own message hits the DB successfully
    if (msg.conversationId === activeConversationId) {
      appendMessageBubble(msg);
    }
  });

  socket.on('user_typing', (data) => {
    if (data.isTyping && data.userId !== myUserId) {
      typingIndicator.style.display = 'block';
    } else {
      typingIndicator.style.display = 'none';
    }
  });

  // 4. Load Conversation List (Inbox)
  await loadInbox();

  // 5. Setup Form Submissions
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text || !activeConversationId) return;

    // Send payload immediately across socket gap
    socket.emit('send_message', {
      conversationId: activeConversationId,
      text: text
    });

    chatInput.value = '';
    // Stop typing indicator
    socket.emit('typing', { conversationId: activeConversationId, isTyping: false });
  });

  // Typing indicator trigger
  let typingTimer;
  chatInput.addEventListener('input', () => {
    socket.emit('typing', { conversationId: activeConversationId, isTyping: true });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      socket.emit('typing', { conversationId: activeConversationId, isTyping: false });
    }, 2000);
  });

  // ─────────────────────────────────────────────
  // Helping Functions
  // ─────────────────────────────────────────────

  async function loadInbox() {
    const res = await api.get('/chat/conversations');
    conversationList.innerHTML = '';
    
    if (res.status === 200 && res.data.success) {
      const convos = res.data.data.conversations;
      
      if (convos.length === 0) {
        conversationList.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-secondary);">Your inbox is empty.</div>';
        return;
      }

      convos.forEach(c => {
        // Find the 'other' participant to display their name
        const otherUser = c.participants.find(p => p._id !== myUserId);
        if (!otherUser) return;

        const item = document.createElement('div');
        item.className = 'chat-list-item';
        item.dataset.id = c._id;
        
        const lastTxt = c.lastMessage ? c.lastMessage.text : 'New match!';

        item.innerHTML = `
          <div class="avatar">${otherUser.name.charAt(0).toUpperCase()}</div>
          <div style="flex-grow:1; overflow:hidden;">
            <div style="display:flex; justify-content:space-between;">
              <strong style="color:#fff;">${otherUser.name}</strong>
              <small style="color:var(--text-secondary); font-size:0.75rem;">${c.listing.title.substring(0,10)}...</small>
            </div>
            <p style="font-size: 0.85rem; color:var(--text-secondary); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">
              ${lastTxt}
            </p>
          </div>
        `;
        
        item.addEventListener('click', () => {
          // Visually select
          document.querySelectorAll('.chat-list-item').forEach(el => el.classList.remove('active'));
          item.classList.add('active');
          openChat(c._id, otherUser, c.listing);
        });

        conversationList.appendChild(item);
      });
    }
  }

  async function openChat(conversationId, otherUser, listingObj) {
    activeConversationId = conversationId;
    
    // Switch UI panes
    emptyState.style.display = 'none';
    activeState.style.display = 'flex';
    
    // Set Header
    activeName.textContent = otherUser.name;
    activeAvatar.textContent = otherUser.name.charAt(0).toUpperCase();
    activeListing.textContent = `Regarding: ${listingObj.title} ($${listingObj.price})`;

    // Join Socket Room
    socket.emit('join_room', conversationId);
    
    // Clear old messages and show loader
    messageContainer.innerHTML = '<p style="text-align:center;color:var(--text-secondary);">Loading messages...</p>';

    // Load History via REST
    const res = await api.get(`/chat/${conversationId}/messages`);
    messageContainer.innerHTML = ''; // clear loader
    
    if (res.status === 200 && res.data.success) {
      const messages = res.data.data.messages;
      messages.forEach(m => appendMessageBubble(m));
    }
  }

  function appendMessageBubble(msg) {
    const isMine = msg.sender === myUserId || (msg.sender._id && msg.sender._id === myUserId);
    
    const div = document.createElement('div');
    div.className = `chat-bubble ${isMine ? 'bubble-sent' : 'bubble-received'}`;
    div.textContent = msg.text;

    messageContainer.appendChild(div);
    scrollToBottom();
  }

  function scrollToBottom() {
    messageContainer.scrollTop = messageContainer.scrollHeight;
  }
});
