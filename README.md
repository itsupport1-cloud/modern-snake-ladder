# Modern Snake & Ladder (Arabic, Light Theme)

**Multiplayer Arabic Snakes & Ladders** with random cards and a 1200-question quiz bank.  
Light theme (blue + light green + white), modern icons, responsive for mobile.

## Files
```
modern-snake-ladder/
├── package.json            # postinstall generates public/questions.json
├── server.js               # Express + Socket.io (listens on process.env.PORT)
├── generate_questions.js   # creates ~1200 Arabic questions
└── public/
    ├── index.html
    ├── style.css
    └── game.js
```

---

## Deploy to Render (Step-by-Step)

1. Push this folder to GitHub (public repository).
2. Go to https://render.com → **New → Web Service** → Connect GitHub → pick your repo.
3. Settings:
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Auto-Deploy:** on (optional)
4. Click **Create Web Service**. Wait until build finishes.
5. Open the **Public URL**. Play from multiple devices.

> `package.json` includes `"postinstall": "node generate_questions.js"` which creates `public/questions.json` automatically during build.

---

## Run locally
```bash
npm install
npm start
# open http://localhost:3000
```

---

## Arabic Notes
- خانات الكروت: كل ٥ عدا ١٠٠.
- السلالم: 7→21 ، 15→25 ، 71→92 ، 85→95 ، 11→90 (وعند الوصول 90 يسحب كارت).
- الثعابين: 97→16 ، 77→63 ، 42→27 ، 16→2.
- كروت من 1 إلى 10 (اللعب مرة أخرى / تعطيل / سؤال / +6 / -6 / سجن / مضاعف / رجوع لاحق / العودة للبداية / الفوز).
- الحركة مرئية خطوة بخطوة، وكل شيء متزامن عبر Socket.io.
