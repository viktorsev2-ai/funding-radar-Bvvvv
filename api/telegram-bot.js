// api/telegram-bot.js - Telegram бот для спотового арбитража

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

// URL бирж для быстрого доступа
const EXCHANGE_URLS = {
    'Bybit': 'https://www.bybit.com/trade/spot/',
    'MEXC': 'https://www.mexc.com/exchange/',
    'Gate.io': 'https://www.gate.io/trade/'
};

/**
 * Отправка сообщения в Telegram
 */
async function sendTelegramMessage(message) {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
        console.error('❌ Telegram credentials not configured');
        return false;
    }

    try {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: message,
                parse_mode: 'HTML',
                disable_web_page_preview: false
            })
        });

        const result = await response.json();
        
        if (result.ok) {
            console.log('✅ Telegram notification sent');
            return true;
        } else {
            console.error('❌ Telegram API error:', result);
            return false;
        }
    } catch (error) {
        console.error('❌ Error sending Telegram message:', error);
        return false;
    }
}

/**
 * Расчёт времени окна для арбитража
 */
function calculateTimeWindow(spread) {
    if (spread >= 9.0) {
        return '1-2 минуты ⚡️⚡️'; // Очень большой спред - очень быстро закроется
    } else if (spread >= 7.0) {
        return '2-3 минуты ⚡️';
    } else if (spread >= 5.5) {
        return '3-5 минут';
    } else {
        return '5-7 минут';
    }
}

/**
 * Форматирование сообщения об арбитраже
 */
function formatArbitrageMessage(opp) {
    const cleanSymbol = opp.symbol.replace('_USDT', '');
    
    // Ссылки на биржи
    const buyUrl = `${EXCHANGE_URLS[opp.buyExchange]}${cleanSymbol}_USDT`;
    const sellUrl = `${EXCHANGE_URLS[opp.sellExchange]}${cleanSymbol}_USDT`;
    
    // Время обнаружения
    const now = new Date();
    const detectedAt = now.toLocaleString('ru-RU', {
        timeZone: 'Europe/Moscow',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    // Окно возможности
    const timeWindow = calculateTimeWindow(opp.spread);
    
    // Расчёт прибыли
    const profit = (opp.netSpread / 100) * 5000;
    
    const message = `
🚨 <b>АРБИТРАЖ СПОТ!</b> 🚨

💎 <b>${cleanSymbol}/USDT</b>
📊 Спред: <b>${opp.spread.toFixed(2)}%</b>

🟢 <b>Купить на ${opp.buyExchange}</b>
💰 Цена: $${opp.minPrice.toFixed(4)}
🔗 <a href="${buyUrl}">Открыть ${opp.buyExchange}</a>

🔴 <b>Продать на ${opp.sellExchange}</b>
💰 Цена: $${opp.maxPrice.toFixed(4)}
🔗 <a href="${sellUrl}">Открыть ${opp.sellExchange}</a>

💵 <b>Прибыль (на $5000):</b> $${profit.toFixed(2)}

⏱ <b>Обнаружено:</b> ${detectedAt} MSK
⚡️ <b>Окно возможности:</b> ~${timeWindow}

<i>⚠️ Действуй быстро! Спред может закрыться в любой момент.</i>
    `.trim();

    return message;
}

/**
 * API endpoint handler
 */
export default async function handler(req, res) {
    // Разрешаем только POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { opportunities } = req.body;
        
        if (!Array.isArray(opportunities)) {
            return res.status(400).json({ error: 'Invalid opportunities data' });
        }
        
        if (opportunities.length === 0) {
            return res.status(200).json({ success: true, processed: 0 });
        }
        
        let sent = 0;
        
        // Отправляем уведомления по каждой возможности
        for (const opp of opportunities) {
            const message = formatArbitrageMessage(opp);
            const success = await sendTelegramMessage(message);
            
            if (success) {
                sent++;
                console.log(`📨 Sent: ${opp.symbol} - ${opp.spread.toFixed(2)}%`);
            }
            
            // Небольшая задержка между сообщениями
            if (opportunities.length > 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        
        res.status(200).json({ 
            success: true, 
            processed: sent,
            total: opportunities.length
        });
        
    } catch (error) {
        console.error('Error processing notifications:', error);
        res.status(500).json({ error: error.message });
    }
}
