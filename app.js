// Telegram Web App API
const tg = window.Telegram.WebApp;
tg.expand();

// API URL - автоматически определяется или используется из параметров
const urlParams = new URLSearchParams(window.location.search);
const API_URL = urlParams.get('api') || 'https://your-ngrok-url.ngrok-free.app/api';

let userData = null;
let currentOpponent = null;

// Инициализация
async function init() {
    const userId = tg.initDataUnsafe?.user?.id || 123456; // Для тестирования
    const firstName = tg.initDataUnsafe?.user?.first_name || 'Игрок';
    
    document.getElementById('userInfo').textContent = `👤 ${firstName}`;
    
    await loadUserData(userId);
    await loadLeaderboard();
    
    // Обработчики событий
    document.getElementById('attackBtn').addEventListener('click', findOpponent);
    document.getElementById('upgradeBtn').addEventListener('click', upgradeVirus);
    document.getElementById('attackConfirmBtn').addEventListener('click', attackOpponent);
    document.getElementById('findAnotherBtn').addEventListener('click', findOpponent);
    
    // Автообновление каждые 30 секунд
    setInterval(() => loadUserData(userId), 30000);
}

async function loadUserData(userId) {
    try {
        const response = await fetch(`${API_URL}/user/${userId}`);
        userData = await response.json();
        
        if (userData.error) {
            showNotification('Ошибка загрузки данных', true);
            return;
        }
        
        updateUI();
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

function updateUI() {
    document.getElementById('territory').textContent = userData.territory;
    document.getElementById('virusLevel').textContent = userData.virus_level;
    document.getElementById('growthRate').textContent = 10 + userData.virus_level * 5;
    document.getElementById('upgradeCost').textContent = userData.virus_level * 100;
    
    // Визуализация территории
    const territoryVisual = document.getElementById('territoryVisual');
    const percentage = Math.min((userData.territory / 1000) * 100, 100);
    territoryVisual.style.background = `linear-gradient(to right, 
        rgba(0, 255, 0, 0.3) ${percentage}%, 
        rgba(0, 0, 0, 0.5) ${percentage}%)`;
}

async function findOpponent() {
    const userId = tg.initDataUnsafe?.user?.id || 123456;
    
    try {
        const response = await fetch(`${API_URL}/opponent/${userId}`);
        currentOpponent = await response.json();
        
        if (currentOpponent.error) {
            showNotification('Противники не найдены', true);
            return;
        }
        
        document.getElementById('opponentName').textContent = currentOpponent.first_name;
        document.getElementById('opponentTerritory').textContent = currentOpponent.territory;
        document.getElementById('opponentLevel').textContent = currentOpponent.virus_level;
        document.getElementById('opponentCard').style.display = 'block';
    } catch (error) {
        showNotification('Ошибка поиска противника', true);
    }
}

async function attackOpponent() {
    if (!currentOpponent) return;
    
    const userId = tg.initDataUnsafe?.user?.id || 123456;
    
    try {
        const response = await fetch(`${API_URL}/attack`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                attackerId: userId,
                defenderId: currentOpponent.user_id
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification(`✅ ${result.message}`);
            await loadUserData(userId);
            document.getElementById('opponentCard').style.display = 'none';
        } else {
            showNotification(`❌ ${result.message}`, true);
        }
    } catch (error) {
        showNotification('Ошибка атаки', true);
    }
}

async function upgradeVirus() {
    const userId = tg.initDataUnsafe?.user?.id || 123456;
    
    try {
        const response = await fetch(`${API_URL}/upgrade`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification(`🧬 Мутация успешна! Уровень ${result.newLevel}`);
            await loadUserData(userId);
        } else {
            showNotification(`❌ ${result.message}`, true);
        }
    } catch (error) {
        showNotification('Ошибка улучшения', true);
    }
}

async function loadLeaderboard() {
    try {
        const response = await fetch(`${API_URL}/leaderboard`);
        const leaderboard = await response.json();
        
        const list = document.getElementById('leaderboardList');
        list.innerHTML = '';
        
        leaderboard.forEach((player, index) => {
            const item = document.createElement('div');
            item.className = `leaderboard-item ${index === 0 ? 'top1' : index === 1 ? 'top2' : index === 2 ? 'top3' : ''}`;
            
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            
            item.innerHTML = `
                <span>${medal} ${player.first_name}</span>
                <span>${player.territory} 🗺 (LVL ${player.virus_level})</span>
            `;
            
            list.appendChild(item);
        });
    } catch (error) {
        console.error('Error loading leaderboard:', error);
    }
}

function showNotification(message, isError = false) {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${isError ? 'error' : ''}`;
    notification.style.display = 'block';
    
    setTimeout(() => {
        notification.style.display = 'none';
    }, 3000);
}

// Запуск приложения
init();
