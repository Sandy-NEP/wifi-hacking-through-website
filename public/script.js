// WiFi Security Platform - Client-side JavaScript
class WiFiSecurityPlatform {
    constructor() {
        this.socket = io();
        this.selectedNetwork = null;
        this.isScanning = false;
        this.isAttacking = false;
        this.networks = [];
        
        this.initializeEventListeners();
        this.initializeSocketListeners();
        this.updateConnectionStatus();
    }

    initializeEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Scanner functionality
        document.getElementById('scanBtn').addEventListener('click', () => this.startScan());

        // Brute force functionality
        document.getElementById('startAttackBtn').addEventListener('click', () => this.startBruteForce());
    }

    initializeSocketListeners() {
        this.socket.on('connect', () => {
            this.updateConnectionStatus(true);
            this.updateStatus('Connected');
        });

        this.socket.on('disconnect', () => {
            this.updateConnectionStatus(false);
            this.updateStatus('Disconnected');
        });

        this.socket.on('bruteforce_progress', (data) => {
            this.updateBruteForceProgress(data);
        });

        this.socket.on('bruteforce_complete', (data) => {
            this.completeBruteForce(data);
        });
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        this.updateStatus(`Switched to ${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`);
    }

    async startScan() {
        if (this.isScanning) return;

        this.isScanning = true;
        this.updateStatus('Scanning for networks...');
        
        const scanBtn = document.getElementById('scanBtn');
        const scanProgress = document.getElementById('scanProgress');
        const networksContainer = document.getElementById('networksContainer');

        // Update UI
        scanBtn.disabled = true;
        scanBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Scanning...';
        scanProgress.style.display = 'block';
        
        // Animate progress bar
        const progressFill = scanProgress.querySelector('.progress-fill');
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress > 90) progress = 90;
            progressFill.style.width = progress + '%';
        }, 200);

        try {
            const response = await fetch('/api/scan');
            const data = await response.json();

            clearInterval(progressInterval);
            progressFill.style.width = '100%';

            setTimeout(() => {
                if (data.success) {
                    this.networks = data.networks;
                    this.displayNetworks(data.networks);
                    this.updateTargetNetworks(data.networks);
                    this.updateSecurityAnalysis(data.networks);
                    this.updateStatus(`Found ${data.networks.length} networks`);
                } else {
                    this.showError('Failed to scan networks');
                }

                // Reset UI
                scanProgress.style.display = 'none';
                scanBtn.disabled = false;
                scanBtn.innerHTML = '<i class="fas fa-sync"></i> Start Scan';
                this.isScanning = false;
            }, 1000);

        } catch (error) {
            clearInterval(progressInterval);
            this.showError('Network scan failed: ' + error.message);
            scanProgress.style.display = 'none';
            scanBtn.disabled = false;
            scanBtn.innerHTML = '<i class="fas fa-sync"></i> Start Scan';
            this.isScanning = false;
        }
    }

    displayNetworks(networks) {
        const container = document.getElementById('networksContainer');
        
        if (networks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-wifi"></i>
                    <p>No networks found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = networks.map(network => `
            <div class="network-card" data-ssid="${network.ssid}">
                <div class="network-header">
                    <div class="network-name">${network.ssid}</div>
                    <div class="signal-strength">
                        <span>${network.signal} dBm</span>
                        <div class="signal-bars">
                            ${this.generateSignalBars(network.signal)}
                        </div>
                    </div>
                </div>
                <div class="network-details">
                    <div class="detail-item">
                        <span>Security:</span>
                        <span class="security-badge security-${network.security.toLowerCase()}">${network.security}</span>
                    </div>
                    <div class="detail-item">
                        <span>BSSID:</span>
                        <span>${network.bssid}</span>
                    </div>
                    <div class="detail-item">
                        <span>Channel:</span>
                        <span>${network.channel}</span>
                    </div>
                    <div class="detail-item">
                        <span>Frequency:</span>
                        <span>${network.frequency} MHz</span>
                    </div>
                </div>
            </div>
        `).join('');

        // Add click listeners for network selection
        container.querySelectorAll('.network-card').forEach(card => {
            card.addEventListener('click', () => this.selectNetwork(card.dataset.ssid));
        });
    }

    generateSignalBars(signal) {
        const strength = Math.max(0, Math.min(4, Math.floor((signal + 100) / 12.5)));
        let bars = '';
        for (let i = 0; i < 4; i++) {
            bars += `<div class="signal-bar ${i < strength ? 'active' : ''}"></div>`;
        }
        return bars;
    }

    selectNetwork(ssid) {
        // Remove previous selection
        document.querySelectorAll('.network-card').forEach(card => {
            card.classList.remove('selected');
        });

        // Add selection to clicked network
        const selectedCard = document.querySelector(`[data-ssid="${ssid}"]`);
        if (selectedCard) {
            selectedCard.classList.add('selected');
            this.selectedNetwork = this.networks.find(n => n.ssid === ssid);
            this.updateStatus(`Selected network: ${ssid}`);
            
            // Enable attack button
            document.getElementById('startAttackBtn').disabled = false;
        }
    }

    updateTargetNetworks(networks) {
        const container = document.getElementById('targetNetworks');
        
        if (networks.length === 0) {
            container.innerHTML = '<p class="info-text">No networks available for targeting</p>';
            return;
        }

        container.innerHTML = networks.map(network => `
            <div class="network-card" data-ssid="${network.ssid}">
                <div class="network-header">
                    <div class="network-name">${network.ssid}</div>
                    <span class="security-badge security-${network.security.toLowerCase()}">${network.security}</span>
                </div>
                <div class="network-details">
                    <div class="detail-item">
                        <span>Signal:</span>
                        <span>${network.signal} dBm</span>
                    </div>
                    <div class="detail-item">
                        <span>Channel:</span>
                        <span>${network.channel}</span>
                    </div>
                </div>
            </div>
        `).join('');

        // Add click listeners
        container.querySelectorAll('.network-card').forEach(card => {
            card.addEventListener('click', () => this.selectNetwork(card.dataset.ssid));
        });
    }

    async startBruteForce() {
        if (!this.selectedNetwork || this.isAttacking) return;

        this.isAttacking = true;
        const attackMode = document.getElementById('attackMode').value;
        const startBtn = document.getElementById('startAttackBtn');
        const progressContainer = document.getElementById('attackProgress');

        // Update UI
        startBtn.disabled = true;
        startBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Attacking...';
        progressContainer.style.display = 'block';

        // Reset progress
        document.getElementById('attackProgressBar').style.width = '0%';
        document.getElementById('attemptCount').textContent = '0';
        document.getElementById('currentPassword').textContent = '-';
        document.getElementById('attackSpeed').textContent = '0';

        this.updateStatus(`Starting brute force attack on ${this.selectedNetwork.ssid}`);

        try {
            const response = await fetch('/api/bruteforce', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    ssid: this.selectedNetwork.ssid,
                    mode: attackMode,
                    socketId: this.socket.id
                })
            });

            const data = await response.json();
            if (!data.success) {
                throw new Error(data.message);
            }

        } catch (error) {
            this.showError('Attack failed: ' + error.message);
            this.resetAttackUI();
        }
    }

    updateBruteForceProgress(data) {
        if (data.socketId !== this.socket.id) return;

        document.getElementById('attackProgressBar').style.width = data.progress + '%';
        document.getElementById('attemptCount').textContent = data.attempts;
        document.getElementById('currentPassword').textContent = data.currentPassword;
        
        const speed = Math.round(data.attempts / ((Date.now() - this.attackStartTime) / 1000));
        document.getElementById('attackSpeed').textContent = speed || 0;

        this.updateStatus(`Attacking ${data.network}: ${data.attempts} attempts`);
    }

    completeBruteForce(data) {
        if (data.socketId !== this.socket.id) return;

        const resultsContainer = document.getElementById('attackResults');
        const resultClass = data.success ? 'result-success' : 'result-failure';
        const resultIcon = data.success ? 'fas fa-check-circle' : 'fas fa-times-circle';
        const resultTitle = data.success ? 'Attack Successful!' : 'Attack Failed';

        const resultHTML = `
            <div class="result-card ${resultClass}">
                <h3><i class="${resultIcon}"></i> ${resultTitle}</h3>
                <div class="result-details">
                    <p><strong>Target:</strong> ${data.network}</p>
                    <p><strong>Attempts:</strong> ${data.attempts}</p>
                    <p><strong>Time:</strong> ${(data.timeTaken / 1000).toFixed(1)} seconds</p>
                    ${data.success ? `<p><strong>Password:</strong> <code>${data.password}</code></p>` : ''}
                </div>
                <p class="disclaimer"><i class="fas fa-info-circle"></i> This is a simulated attack for educational purposes only.</p>
            </div>
        `;

        resultsContainer.innerHTML = resultHTML + resultsContainer.innerHTML;

        this.updateStatus(data.success ? 
            `Password found: ${data.password}` : 
            `Attack failed after ${data.attempts} attempts`
        );

        this.resetAttackUI();
    }

    resetAttackUI() {
        this.isAttacking = false;
        const startBtn = document.getElementById('startAttackBtn');
        const progressContainer = document.getElementById('attackProgress');

        startBtn.disabled = this.selectedNetwork === null;
        startBtn.innerHTML = '<i class="fas fa-play"></i> Start Attack';
        progressContainer.style.display = 'none';
    }

    updateSecurityAnalysis(networks) {
        const securityOverview = document.getElementById('securityOverview');
        const vulnerabilities = document.getElementById('vulnerabilities');
        const recommendations = document.getElementById('recommendations');

        // Security overview
        const securityCounts = networks.reduce((acc, network) => {
            acc[network.security] = (acc[network.security] || 0) + 1;
            return acc;
        }, {});

        securityOverview.innerHTML = `
            <div class="security-stats">
                ${Object.entries(securityCounts).map(([security, count]) => `
                    <div class="stat-item">
                        <span class="security-badge security-${security.toLowerCase()}">${security}</span>
                        <span>${count} network${count !== 1 ? 's' : ''}</span>
                    </div>
                `).join('')}
            </div>
        `;

        // Vulnerabilities
        const vulnNetworks = networks.filter(n => n.security === 'WEP' || n.security === 'WPA');
        if (vulnNetworks.length > 0) {
            vulnerabilities.innerHTML = `
                <div class="vulnerability-list">
                    ${vulnNetworks.map(network => `
                        <div class="vuln-item">
                            <i class="fas fa-exclamation-triangle"></i>
                            <span>${network.ssid} uses ${network.security} (vulnerable)</span>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            vulnerabilities.innerHTML = '<p>No major vulnerabilities detected</p>';
        }

        // Recommendations
        const recs = [];
        if (networks.some(n => n.security === 'WEP')) {
            recs.push('Upgrade WEP networks to WPA2 or WPA3');
        }
        if (networks.some(n => n.security === 'WPA')) {
            recs.push('Upgrade WPA networks to WPA2 or WPA3');
        }
        if (networks.some(n => n.signal > -30)) {
            recs.push('Consider reducing transmission power for very strong signals');
        }

        recommendations.innerHTML = recs.length > 0 ? 
            `<ul>${recs.map(rec => `<li>${rec}</li>`).join('')}</ul>` :
            '<p>All networks appear to be properly secured</p>';
    }

    updateConnectionStatus(connected = true) {
        const indicator = document.getElementById('connection');
        indicator.style.background = connected ? '#00ff00' : '#ff0040';
    }

    updateStatus(message) {
        document.getElementById('status').textContent = message;
        console.log(`[WiFi Platform] ${message}`);
    }

    showError(message) {
        this.updateStatus(`Error: ${message}`);
        console.error(`[WiFi Platform] ${message}`);
    }
}

// Initialize the platform when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.wifiPlatform = new WiFiSecurityPlatform();
});