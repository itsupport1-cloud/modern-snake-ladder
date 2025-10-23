// server.js (CommonJS) — Arabic multiplayer Snake & Ladder (light theme)
const fs = require('fs');
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PUBLIC = path.join(__dirname, 'public');

app.use(express.static(PUBLIC));

// ====== Game State ======
let game = {
  players: [], // {id,name,color,pos,skipNext,jailed,extraNextMultiplier,moveBackNext,awaitingAnswer}
  turn: 0,
  started: false,
  decks: {}   // {square: [cards...]}
};

const isCardSquare = (n) => n % 5 === 0 && n !== 100;

// Ladders & Snakes
const ladders = new Map([[7,21],[15,25],[71,92],[85,95],[11,90]]);
const snakes  = new Map([[97,16],[77,63],[42,27],[16,2]]);

function initDecks(){
  game.decks = {};
  for(let s=5; s<100; s+=5){
    const deck = [];
    for(let i=0;i<10;i++) deck.push(1+Math.floor(Math.random()*10));
    game.decks[s] = deck;
  }
}
initDecks();

function colorFor(idx){
  const palette = ['#59A5F5','#5CD2B9','#8BC2FF','#7EE7D6','#A5E1FF','#B7F0E6','#6BD0A0','#9CD6FF'];
  return palette[idx % palette.length];
}

function broadcastState(){ io.emit('state', game); }
function nextTurn(){
  if(game.players.length===0) return;
  game.turn = (game.turn + 1) % game.players.length;
  broadcastState();
}

function applyLadderOrSnake(p){
  if(ladders.has(p.pos)){
    p.pos = ladders.get(p.pos);
    io.emit('msg', `${p.name} صعد بالسلم إلى ${p.pos}`);
  } else if(snakes.has(p.pos)){
    p.pos = snakes.get(p.pos);
    io.emit('msg', `${p.name} عضّه الثعبان إلى ${p.pos}`);
  }
}

function drawCard(square){
  if(!game.decks[square] || game.decks[square].length===0){
    const refill=[]; for(let i=0;i<10;i++) refill.push(1+Math.floor(Math.random()*10));
    game.decks[square]=refill;
  }
  return game.decks[square].pop();
}

function applyCard(p, card){
  switch(card){
    case 1: // Play again
      io.emit('msg', `${p.name}: كارت 1 - العب مرة أخرى`);
      // do not advance turn
      break;
    case 2: // Skip next
      p.skipNext = true;
      io.emit('msg', `${p.name}: كارت 2 - ممنوع من اللعب الدور القادم`);
      nextTurn();
      break;
    case 3: // Question + play again if correct
      p.awaitingAnswer = true;
      io.emit('msg', `${p.name}: كارت 3 - سؤال واختيارات`);
      io.emit('askQuestion', { playerId: p.id });
      break;
    case 4: // +6
      p.pos = Math.min(100, p.pos + 6);
      io.emit('msg', `${p.name}: كارت 4 - تقدم ٦ إلى ${p.pos}`);
      applyLadderOrSnake(p);
      nextTurn();
      break;
    case 5: // -6
      p.pos = Math.max(1, p.pos - 6);
      io.emit('msg', `${p.name}: كارت 5 - رجوع ٦ إلى ${p.pos}`);
      applyLadderOrSnake(p);
      nextTurn();
      break;
    case 6: // Jail until 6
      p.jailed = true;
      io.emit('msg', `${p.name}: كارت 6 - سجن حتى يرمي ٦`);
      nextTurn();
      break;
    case 7: // Next roll doubled
      p.extraNextMultiplier = 2;
      io.emit('msg', `${p.name}: كارت 7 - مضاعف الحركة في المرة القادمة`);
      nextTurn();
      break;
    case 8: // Next roll moves back
      p.moveBackNext = true;
      io.emit('msg', `${p.name}: كارت 8 - المرة القادمة يرجع بنفس عدد حجر النرد`);
      nextTurn();
      break;
    case 9: // Back to start
      p.pos = 1;
      io.emit('msg', `${p.name}: كارت 9 - عد إلى البداية`);
      nextTurn();
      break;
    case 10: // Win
      p.pos = 100;
      io.emit('win', { player: p });
      game.started = false;
      break;
  }
  broadcastState();
}

function moveStepwise(p, target, cb){
  const dir = target > p.pos ? 1 : -1;
  const timer = setInterval(()=>{
    if(p.pos === target){ clearInterval(timer); cb && cb(); return; }
    p.pos = p.pos + dir;
    io.emit('step', { playerId:p.id, newPos:p.pos });
  }, 140);
}

// ====== Socket Events ======
io.on('connection', (socket)=>{
  socket.on('join', (name)=>{
    if(game.started){ socket.emit('msg', 'اللعبة بدأت — انتظر الجولة التالية'); return; }
    const idx = game.players.length;
    const p = {
      id: socket.id,
      name: (name && name.trim()) ? name.trim() : `لاعب ${idx+1}`,
      color: colorFor(idx),
      pos: 1,
      skipNext: false,
      jailed: false,
      extraNextMultiplier: 1,
      moveBackNext: false,
      awaitingAnswer: false
    };
    game.players.push(p);
    broadcastState();
  });

  socket.on('start', ()=>{
    if(game.started) return;
    if(game.players.length < 2){ socket.emit('msg','لازم لاعبين على الأقل'); return; }
    game.started = true; game.turn = 0; initDecks(); broadcastState();
  });

  socket.on('roll', ()=>{
    if(!game.started) return;
    const idx = game.players.findIndex(pp=>pp.id===socket.id);
    if(idx===-1 || game.turn!==idx) return;
    const p = game.players[idx];

    if(p.skipNext){ p.skipNext=false; io.emit('msg', `${p.name} تم تعطيل دوره.`); nextTurn(); return; }

    const dice = Math.floor(Math.random()*6)+1;
    io.emit('dice', { id: socket.id, val: dice });

    // Jail logic
    if(p.jailed){
      if(dice===6){
        p.jailed=false;
        const target = Math.min(100, p.pos + 6);
        moveStepwise(p, target, ()=>{
          applyLadderOrSnake(p);
          if(isCardSquare(p.pos)){ const c = drawCard(p.pos); io.emit('card',{playerId:p.id,card:c,square:p.pos}); applyCard(p,c); }
          else nextTurn();
        });
      } else { io.emit('msg', `${p.name} لم يحصل على ٦ ويبقى في السجن`); nextTurn(); }
      return;
    }

    // Move back next?
    if(p.moveBackNext){
      p.moveBackNext=false;
      const target = Math.max(1, p.pos - dice);
      moveStepwise(p, target, ()=>{
        applyLadderOrSnake(p);
        if(isCardSquare(p.pos)){ const c = drawCard(p.pos); io.emit('card',{playerId:p.id,card:c,square:p.pos}); applyCard(p,c); }
        else { if(p.pos===100){ io.emit('win',{player:p}); game.started=false; } else nextTurn(); }
      });
      return;
    }

    // Multiplier
    let steps = dice;
    if(p.extraNextMultiplier && p.extraNextMultiplier>1){ steps *= p.extraNextMultiplier; p.extraNextMultiplier=1; }
    const target = Math.min(100, p.pos + steps);

    moveStepwise(p, target, ()=>{
      applyLadderOrSnake(p);
      if(p.pos===100){ io.emit('win',{player:p}); game.started=false; broadcastState(); return; }
      if(isCardSquare(p.pos)){ const c = drawCard(p.pos); io.emit('card',{playerId:p.id,card:c,square:p.pos}); applyCard(p,c); }
      else nextTurn();
    });
  });

  // Answer for card 3
  socket.on('answerResult', ({correct})=>{
    const p = game.players.find(pp=>pp.id===socket.id);
    if(!p || !p.awaitingAnswer) return;
    p.awaitingAnswer = false;
    if(correct){ io.emit('msg', `${p.name} أجاب صح — العب مرة أخرى`); broadcastState(); }
    else { io.emit('msg', `${p.name} أجاب خطأ — الدور التالي`); nextTurn(); }
  });

  socket.on('disconnect', ()=>{
    game.players = game.players.filter(pp=>pp.id!==socket.id);
    if(game.players.length===0){ game.started=false; game.turn=0; }
    else if(game.turn >= game.players.length){ game.turn=0; }
    broadcastState();
  });

  socket.on('getQuestionsCount', ()=>{
    try {
      const data = fs.readFileSync(path.join(PUBLIC,'questions.json'),'utf8');
      const arr = JSON.parse(data);
      socket.emit('questionsCount', {count: arr.length});
    } catch { socket.emit('questionsCount', {count:0}); }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log('✅ Server running on port '+PORT));
