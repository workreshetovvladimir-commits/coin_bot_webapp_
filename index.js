require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const TelegramBot = require('node-telegram-bot-api');

const app = express();
app.use(bodyParser.json());
const port = process.env.PORT || 3000;

const token = process.env.BOT_TOKEN;
const bot = new TelegramBot(token, { polling: true });
console.log('🎮 Бот запущен!');

let games = {}; // { code: {creator, guest, sides, winner} }

function generateCode(length=6){
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for(let i=0;i<length;i++) code += chars.charAt(Math.floor(Math.random()*chars.length));
  return code;
}

// ===================== API для Web App =====================

// Создать новую игру
app.post('/newgame', (req,res)=>{
  const {playerName} = req.body;
  const code = generateCode();
  games[code] = {creator: playerName, guest: null, sides:{}, winner:null};
  res.json({code});
});

// Присоединиться к игре
app.post('/join', (req,res)=>{
  const {code, playerName} = req.body;
  const game = games[code];
  if(!game) return res.json({error:'Игра не найдена'});
  if(game.guest) return res.json({error:'В игре уже есть участник'});
  game.guest = playerName;
  res.json({success:true});
});

// Выбор стороны и бросок монетки
app.post('/choose', (req,res)=>{
  const {code, side, playerName, role} = req.body;
  const game = games[code];
  if(!game) return res.json({error:'Игра не найдена'});
  game.sides[role] = side;

  // Если оба выбрали — бросаем монетку
  if(game.sides.creator && game.sides.guest){
    const flip = Math.random() < 0.5 ? '🦅 Орёл' : '💰 Решка';
    const winnerRole = (flip === (game.sides.creator==='heads'?'🦅 Орёл':'💰 Решка')) ? 'creator':'guest';
    game.winner = game[winnerRole];
    res.json({flip, winner: game.winner});
  } else {
    res.json({flip:'-', winner:'-'});
  }
});

// ===================== Telegram Bot =====================

bot.onText(/\/start/, (msg)=>{
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, `🎮 Нажмите кнопку ниже, чтобы открыть игру`, {
    reply_markup: {
      inline_keyboard: [
        [{text:'🕹️ Открыть игру', web_app:{url:'https://YOUR_PUBLIC_SERVER_URL'}}]
      ]
    }
  });
});

// ===================== Запуск сервера =====================
app.listen(port, ()=>console.log(`🌐 Сервер запущен на ${port}`));
