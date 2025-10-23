// generate_questions.js — creates public/questions.json (~1200 Arabic general questions)
const fs = require('fs');
const path = require('path');

function generate(count = 1200){
  const qs = [];
  const seed = [
    {question:'ما عاصمة اليابان؟', options:['طوكيو','أوساكا','كيوتو','هيروشيما'], answer:'طوكيو'},
    {question:'من هو مؤلف رواية الحرب والسلام؟', options:['تولستوي','دوستويفسكي','تشيكوف','غوغول'], answer:'تولستوي'},
    {question:'ما هو الكوكب الأقرب إلى الشمس؟', options:['عطارد','الزهرة','الأرض','المريخ'], answer:'عطارد'},
    {question:'كم عدد أيام الأسبوع؟', options:['5','6','7','8'], answer:'7'}
  ];
  qs.push(...seed);

  const capitals = [
    ['مصر','القاهرة'],['السعودية','الرياض'],['الإمارات','أبوظبي'],['المغرب','الرباط'],
    ['الجزائر','الجزائر'],['تونس','تونس'],['العراق','بغداد'],['الأردن','عمّان'],
    ['تركيا','أنقرة'],['الهند','نيو دلهي'],['ألمانيا','برلين'],['إيطاليا','روما']
  ];

  let i = qs.length + 1;
  while(qs.length < count){
    const t = i % 6;
    if(t===0){
      const pick = capitals[i % capitals.length];
      qs.push({question:`ما هي عاصمة ${pick[0]}؟`, options:[pick[1],'باريس','روما','مدريد'], answer: pick[1]});
    } else if(t===1){
      const a = (i*3)%12 + 1, b = (i*7)%10 + 1;
      const prod = a*b;
      qs.push({question:`كم حاصل ضرب ${a} في ${b}؟`, options:[String(prod),String(prod+1),String(prod-1),String(prod+2)], answer:String(prod)});
    } else if(t===2){
      qs.push({question:'أي لون للسماء في يوم صافٍ؟', options:['أزرق','أحمر','أخضر','أصفر'], answer:'أزرق'});
    } else if(t===3){
      qs.push({question:'كم عدد قارات العالم؟', options:['5','6','7','8'], answer:'7'});
    } else if(t===4){
      const facts=[['الشمس أكبر من الأرض','صحيح'],['القمر مصنوع من الجبن','خطأ'],['الماء يغلي عند 100° م تقريبًا','صحيح'],['الإنترنت أقدم من الهاتف المحمول','خطأ']];
      const f = facts[i % facts.length];
      qs.push({question:f[0], options:['صحيح','خطأ','أحيانًا','لا أعلم'], answer:f[1]});
    } else {
      const bank=[
        ['أي رياضة تُلعب بمضرب وكرة صغيرة؟',['السباحة','التنس','الملاكمة','السباق'],'التنس'],
        ['ما اسم العلم الذي يدرس الكائنات الحية؟',['الفيزياء','الكيمياء','الأحياء','الفلك'],'الأحياء'],
        ['ما هي لغة البرمجة المشهورة للويب؟',['بايثون','جافاسكربت','جولانج','روبي'],'جافاسكربت']
      ];
      const b = bank[i % bank.length];
      qs.push({question:b[0], options:b[1], answer:b[2]});
    }
    i++;
  }

  // shuffle
  for(let k=qs.length-1;k>0;k--){ const j = Math.floor(Math.random()*(k+1)); [qs[k],qs[j]]=[qs[j],qs[k]]; }
  return qs;
}

const outDir = path.join(__dirname,'public');
if(!fs.existsSync(outDir)) fs.mkdirSync(outDir, {recursive:true});
const data = generate(1200);
fs.writeFileSync(path.join(outDir,'questions.json'), JSON.stringify(data,null,2), 'utf8');
console.log('✅ تم إنشاء', data.length, 'سؤال في public/questions.json');
