const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Simulated WiFi networks for educational purposes
const simulatedNetworks = [
  {
    ssid: "HomeNetwork_Demo",
    bssid: "00:11:22:33:44:55",
    security: "WPA2",
    signal: -45,
    channel: 6,
    frequency: 2437,
    password: "password123" // For educational simulation only
  },
  {
    ssid: "OfficeWiFi_Test",
    bssid: "AA:BB:CC:DD:EE:FF",
    security: "WPA3",
    signal: -60,
    channel: 11,
    frequency: 2462,
    password: "admin2023"
  },
  {
    ssid: "WeakSecurity_Demo",
    bssid: "11:22:33:44:55:66",
    security: "WEP",
    signal: -70,
    channel: 1,
    frequency: 2412,
    password: "12345"
  }
];

// Common passwords for brute force simulation
const commonPasswords = [
  "password", "123456", "password123", "admin", "12345678",
  "qwerty", "abc123", "Password1", "welcome", "letmein",
  "monkey", "1234567890", "dragon", "trustno1", "hello",
  "freedom", "whatever", "michael", "computer", "soccer"
];

// API Routes
app.get('/api/scan', (req, res) => {
  // Simulate network scanning delay
  setTimeout(() => {
    res.json({
      success: true,
      networks: simulatedNetworks.map(network => ({
        ...network,
        password: undefined // Don't expose passwords in scan
      }))
    });
  }, 2000);
});

app.post('/api/bruteforce', (req, res) => {
  const { ssid, mode } = req.body;

  const network = simulatedNetworks.find(n => n.ssid === ssid);
  if (!network) {
    return res.json({ success: false, message: 'Network not found' });
  }

  // Simulate brute force attack for educational purposes
  const socketId = req.body.socketId;
  simulateBruteForce(network, mode, socketId);

  res.json({ success: true, message: 'Brute force attack initiated' });
});

app.get('/api/wordlists', (req, res) => {
  res.json({
    success: true,
    wordlists: [
      { name: 'Common Passwords', size: 20, type: 'basic' },
      { name: 'Rockyou Top 1000', size: 1000, type: 'advanced' },
      { name: 'Custom Dictionary', size: 500, type: 'custom' }
    ]
  });
});

// Socket.IO for real-time updates
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

function simulateBruteForce(network, mode, socketId) {
  let attempts = 0;
  let found = false;
  const maxAttempts = mode === 'fast' ? 50 : 200;

  const interval = setInterval(() => {
    attempts++;
    const currentPassword = commonPasswords[Math.floor(Math.random() * commonPasswords.length)];

    // Emit progress update
    io.emit('bruteforce_progress', {
      socketId,
      attempts,
      currentPassword,
      progress: (attempts / maxAttempts) * 100,
      network: network.ssid
    });

    // Simulate finding the password (educational purpose)
    if (currentPassword === network.password || attempts >= maxAttempts) {
      found = currentPassword === network.password;
      clearInterval(interval);

      io.emit('bruteforce_complete', {
        socketId,
        success: found,
        password: found ? network.password : null,
        attempts,
        network: network.ssid,
        timeTaken: attempts * (mode === 'fast' ? 100 : 500)
      });
    }
  }, mode === 'fast' ? 100 : 500);
}

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

server.listen(PORT, () => {
  console.log(`WiFi Security Platform running on port ${PORT}`);
  console.log(`Access the platform at: http://localhost:${PORT}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} is already in use. Trying port ${PORT + 1}...`);
    server.listen(PORT + 1, () => {
      console.log(`WiFi Security Platform running on port ${PORT + 1}`);
      console.log(`Access the platform at: http://localhost:${PORT + 1}`);
    });
  } else {
    console.error('Server error:', err);
  }
});
