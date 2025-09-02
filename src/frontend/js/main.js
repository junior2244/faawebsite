// Global variables
let socket;
let timer;
let startTime;
let currentUser;
let onDuty = false;

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const userAvatar = document.getElementById('user-avatar');
const userName = document.getElementById('user-name');
const statusIndicator = document.getElementById('status-indicator');
const statusText = document.getElementById('status-text');
const timerDisplay = document.getElementById('timer-display');
const callsignInput = document.getElementById('callsign');
const startDutyBtn = document.getElementById('start-duty-btn');
const endDutyBtn = document.getElementById('end-duty-btn');
const daysFilter = document.getElementById('days-filter');
const logsTableBody = document.getElementById('logs-table-body');
const totalSessions = document.getElementById('total-sessions');
const totalTime = document.getElementById('total-time');

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
  initApp();
  
  // Add event listeners
  startDutyBtn.addEventListener('click', startDuty);
  endDutyBtn.addEventListener('click', endDuty);
  daysFilter.addEventListener('change', loadDutyLogs);
  
  // Handle page visibility changes (tab close/switch)
  document.addEventListener('visibilitychange', handleVisibilityChange);
  
  // Handle before unload (page close)
  window.addEventListener('beforeunload', handleBeforeUnload);
});

// Initialize the application
async function initApp() {
  try {
    // Get current user
    const response = await fetch('/auth/user', {
      credentials: 'include'
    });
    
    if (response.ok) {
      currentUser = await response.json();
      setupUserInterface();
      initializeSocket();
      checkDutyStatus();
      loadDutyLogs();
    } else {
      // Not authenticated, show login screen
      showLoginScreen();
    }
  } catch (error) {
    console.error('Error initializing app:', error);
    showLoginScreen();
  }
}

// Set up user interface with user data
function setupUserInterface() {
  // Show dashboard
  loginScreen.classList.add('hidden');
  dashboardScreen.classList.remove('hidden');
  
  // Set user info
  userName.textContent = currentUser.username;
  userAvatar.src = currentUser.avatar 
    ? `https://cdn.discordapp.com/avatars/${currentUser.discordId}/${currentUser.avatar}.png` 
    : 'https://cdn.discordapp.com/embed/avatars/0.png';
  
  // Set callsign if available
  if (currentUser.callsign) {
    callsignInput.value = currentUser.callsign;
  }
}

// Initialize Socket.io connection
function initializeSocket() {
  socket = io();
  
  // Identify socket with user ID
  if (currentUser && currentUser._id) {
    socket.emit('identify', currentUser._id);
  }
  
  // Listen for duty updates
  socket.on('dutyUpdate', (data) => {
    if (data.userId === currentUser._id) {
      updateDutyStatus(data.onDuty);
    }
    
    // Refresh logs when any user's duty status changes
    loadDutyLogs();
  });
}

// Show login screen
function showLoginScreen() {
  loginScreen.classList.remove('hidden');
  dashboardScreen.classList.add('hidden');
}

// Check current duty status
async function checkDutyStatus() {
  try {
    const response = await fetch('/api/duty/status', {
      credentials: 'include'
    });
    
    if (response.ok) {
      const data = await response.json();
      
      if (data.onDuty) {
        // User is on duty
        onDuty = true;
        startTime = new Date(data.dutyLog.startTime);
        updateDutyUI(true);
        startTimer();
      } else {
        // User is off duty
        onDuty = false;
        updateDutyUI(false);
      }
    }
  } catch (error) {
    console.error('Error checking duty status:', error);
  }
}

// Start duty
async function startDuty() {
  const callsign = callsignInput.value.trim();
  
  if (!callsign) {
    alert('Please enter your callsign');
    return;
  }
  
  try {
    const response = await fetch('/api/duty/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ callsign }),
      credentials: 'include'
    });
    
    if (response.ok) {
      const data = await response.json();
      onDuty = true;
      startTime = new Date(data.startTime);
      updateDutyUI(true);
      startTimer();
      
      // Update current user's callsign
      currentUser.callsign = callsign;
      
      // Notify other clients
      socket.emit('dutyUpdate', { userId: currentUser._id, onDuty: true });
    } else {
      const error = await response.json();
      alert(`Error: ${error.error}`);
    }
  } catch (error) {
    console.error('Error starting duty:', error);
    alert('An error occurred while starting duty');
  }
}

// End duty
async function endDuty() {
  try {
    const response = await fetch('/api/duty/end', {
      method: 'POST',
      credentials: 'include'
    });
    
    if (response.ok) {
      onDuty = false;
      updateDutyUI(false);
      stopTimer();
      
      // Notify other clients
      socket.emit('dutyUpdate', { userId: currentUser._id, onDuty: false });
      
      // Reload duty logs
      loadDutyLogs();
    } else {
      const error = await response.json();
      alert(`Error: ${error.error}`);
    }
  } catch (error) {
    console.error('Error ending duty:', error);
    alert('An error occurred while ending duty');
  }
}

// Update duty UI based on status
function updateDutyUI(isOnDuty) {
  if (isOnDuty) {
    statusIndicator.classList.remove('offline');
    statusIndicator.classList.add('online');
    statusText.textContent = 'ON DUTY';
    startDutyBtn.classList.add('hidden');
    endDutyBtn.classList.remove('hidden');
  } else {
    statusIndicator.classList.remove('online');
    statusIndicator.classList.add('offline');
    statusText.textContent = 'OFF DUTY';
    startDutyBtn.classList.remove('hidden');
    endDutyBtn.classList.add('hidden');
    timerDisplay.textContent = '00:00:00';
  }
}

// Start timer
function startTimer() {
  // Clear any existing timer
  if (timer) {
    clearInterval(timer);
  }
  
  // Update timer immediately
  updateTimer();
  
  // Set interval to update timer every second
  timer = setInterval(updateTimer, 1000);
}

// Stop timer
function stopTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

// Update timer display
function updateTimer() {
  if (!startTime) return;
  
  const now = new Date();
  const diff = now - startTime;
  
  // Calculate hours, minutes, seconds
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  
  // Format display
  const formattedHours = String(hours).padStart(2, '0');
  const formattedMinutes = String(minutes).padStart(2, '0');
  const formattedSeconds = String(seconds).padStart(2, '0');
  
  timerDisplay.textContent = `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
}

// Load duty logs
async function loadDutyLogs() {
  try {
    const days = daysFilter.value;
    
    const response = await fetch(`/api/duty/logs?days=${days}`, {
      credentials: 'include'
    });
    
    if (response.ok) {
      const data = await response.json();
      displayDutyLogs(data);
    }
  } catch (error) {
    console.error('Error loading duty logs:', error);
  }
}

// Display duty logs
function displayDutyLogs(data) {
  // Clear existing logs
  logsTableBody.innerHTML = '';
  
  if (data.logs.length === 0) {
    // No logs
    const row = document.createElement('tr');
    row.innerHTML = `
      <td colspan="5" style="text-align: center;">No duty logs found</td>
    `;
    logsTableBody.appendChild(row);
  } else {
    // Add logs to table
    data.logs.forEach(log => {
      const row = document.createElement('tr');
      
      // Format dates
      const startDate = new Date(log.startTime);
      const endDate = log.endTime ? new Date(log.endTime) : null;
      
      const formattedStart = formatDate(startDate);
      const formattedEnd = endDate ? formatDate(endDate) : 'Active';
      
      // Calculate duration
      const duration = log.duration || 0;
      const hours = Math.floor(duration / 60);
      const minutes = duration % 60;
      const formattedDuration = `${hours}h ${minutes}m`;
      
      row.innerHTML = `
        <td>${log.user ? log.user.username : 'Unknown'}</td>
        <td>${log.callsign}</td>
        <td>${formattedStart}</td>
        <td>${formattedEnd}</td>
        <td>${formattedDuration}</td>
      `;
      
      logsTableBody.appendChild(row);
    });
  }
  
  // Update summary
  totalSessions.textContent = data.logs.length;
  totalTime.textContent = data.formattedTotalDuration || '0h 0m';
}

// Format date
function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
}

// Handle visibility change (tab switch/minimize)
function handleVisibilityChange() {
  if (document.visibilityState === 'hidden' && onDuty) {
    // Store timestamp when tab becomes hidden
    localStorage.setItem('dutyTabHidden', Date.now().toString());
  } else if (document.visibilityState === 'visible') {
    // Check if we need to end duty when tab becomes visible again
    const hiddenTime = localStorage.getItem('dutyTabHidden');
    
    if (hiddenTime) {
      const hiddenDuration = (Date.now() - parseInt(hiddenTime)) / 1000 / 60; // in minutes
      
      // If tab was hidden for more than 5 minutes, end duty
      if (hiddenDuration > 5 && onDuty) {
        endDuty();
        alert('Your duty was ended automatically because you were away for more than 5 minutes.');
      }
      
      localStorage.removeItem('dutyTabHidden');
    }
  }
}

// Handle before unload (page close)
function handleBeforeUnload(event) {
  if (onDuty) {
    // End duty when page is closed
    navigator.sendBeacon('/api/duty/end');
  }
}