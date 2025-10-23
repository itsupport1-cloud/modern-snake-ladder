// public/game.js — client (Arabic, light theme)
const socket = io();
const statusEl = document.getElementById('status');
const joinBtn = document.getElementById('joinBtn');
const startBtn = document.getElementById('startBtn');
const nameInput = document.getElementById('nameInput');
const playersList = document.getElementById('playersList');
const boardEl = document.getElementById('board');
const rollBtn = document.getElementById('rollBtn');
const diceDisplay = document.getElementById('diceDisplay');
const logEl = document.getElementById('log');
const turnInfo = document.getElementById('turnInfo');
const modal = document.getElementById('modal');

let state = null; let myId = null;

function createBoard(){
  boardEl.innerHTML='';
  const cells=[]; for(let i=100;i>=1;i--) cells.push(i);
  for(let r=0;r<10;r++){
    const row = cells.slice(r*10, r*10+10);
    if(r%2===1) row.reverse();
    for(const n of row){
      const c = document.createElement('div');
      c.className='cell'; c.id='cell-'+n;
      c.innerHTML = `<div class="num">${n}</div><div class="tokens"></div>`;
      if(n%5===0 && n!==100){
        const badge = document.createElement('div'); badge.className='small';
        badge.textContent='اسحب كارت'; badge.style.position='absolute'; badge.style.top='6px'; badge.style.left='8px';
        c.appendChild(badge);
      }
      boardEl.appendChild(c);
    }
  }
}
createBoard();

function log(msg){ const d=document.createElement('div'); d.textContent=msg; logEl.prepend(d); }
function placeToken(id,pos,color){
  document.querySelectorAll(`.token[data-id="${id}"]`).forEach(t=>t.remove());
  const cont = document.querySelector(`#cell-${pos} .tokens`);
  if(cont){ const t=document.createElement('div'); t.className='token'; t.dataset.id=id; t.style.background=color; t.textContent='●'; cont.appendChild(t); }
}
function renderPlayers(){
  playersList.innerHTML='';
  if(!state) return;
  state.players.forEach(p=>{
    const el = document.createElement('div');
    el.innerHTML = `<div style="display:flex;align-items:center;gap:8px">
      <div style="width:16px;height:16px;border-radius:6px;background:${p.color};border:1px solid #dbeafe"></div>
      <div><strong>${p.name}</strong> — موقع: ${p.pos}</div></div>`;
    playersList.appendChild(el);
    placeToken(p.id, p.pos, p.color);
  });
}
function renderTurn(){ turnInfo.textContent = state?.players[state?.turn]?.name || '-'; }

// socket hooks
socket.on('connect', ()=>{ myId = socket.id; if(statusEl) statusEl.textContent='متصل'; socket.emit('getQuestionsCount'); });
socket.on('disconnect', ()=>{ if(statusEl) statusEl.textContent='منقطع'; });

joinBtn?.addEventListener('click', ()=>{
  const name = nameInput.value.trim() || 'لاعب';
  socket.emit('join', name);
});
startBtn?.addEventListener('click', ()=> socket.emit('start'));
rollBtn?.addEventListener('click', ()=> socket.emit('roll'));

socket.on('state', s=>{ state = s; renderPlayers(); renderTurn(); });
socket.on('dice', d=>{ if(diceDisplay) diceDisplay.textContent = d.val; log(`🎲 حجر النرد: ${d.val}`); });
socket.on('step', d=>{ const p = state.players.find(pp=>pp.id===d.playerId); if(p) placeToken(d.playerId, d.newPos, p.color); });
socket.on('card', info=> log(`🃏 كارت رقم ${info.card} (خانة ${info.square})`));
socket.on('msg', m=> log(m));
socket.on('win', data=> alert(`🎉 ${data.player.name} فاز!`));
socket.on('questionsCount', info=> log(`📚 بنك الأسئلة: ${info.count} سؤال`));

socket.on('askQuestion', async ({playerId})=>{
  if(playerId !== myId){ log('❓ سؤال موجه للاعب آخر'); return; }
  try{
    const res = await fetch('/questions.json'); const arr = await res.json();
    const q = arr[Math.floor(Math.random()*arr.length)];
    showQuestionModal(q);
  }catch(e){
    alert('تعذّر تحميل بنك الأسئلة'); socket.emit('answerResult', {correct:false});
  }
});

function showQuestionModal(q){
  modal.classList.remove('hidden');
  const opts = q.options || q.choices;
  const correctIndex = q.options ? q.options.indexOf(q.answer) : q.a;
  modal.innerHTML = `<div class="dialog">
    <h3 style="text-align:right;margin-top:0">${q.question || q.q}</h3>
    ${opts.map((c,i)=>`<button class="qbtn" data-i="${i}">${c}</button>`).join('')}
    <div style="text-align:left;margin-top:10px"><button id="closeQ" class="btn">إغلاق</button></div>
  </div>`;
  modal.querySelectorAll('.qbtn').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      const idx = parseInt(e.target.dataset.i,10);
      const correct = (idx===correctIndex);
      log(correct ? '✔ إجابة صحيحة' : '✖ إجابة خاطئة');
      socket.emit('answerResult', {correct});
      modal.classList.add('hidden');
    });
  });
  modal.querySelector('#closeQ').addEventListener('click', ()=> modal.classList.add('hidden'));
}
