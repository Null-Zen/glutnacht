// Die Gegner als Buntglas. Jede Figur: [Breite, Höhe, Strichmaß, Zeichnung] in eigenen Einheiten.
// paar() zeichnet die linke Hälfte und spiegelt sie etwas dunkler nach rechts.
(function (G) {
  'use strict';
  const B='#07060c';
  const dunk=(h,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
  const sp=(d,b)=>{let x=true;return d.replace(/[A-Z]|-?\d+(\.\d+)?/g,m=>{if(/[A-Z]/.test(m)){x=true;return m;}const r=x?+(b-+m).toFixed(1)+'':m;x=!x;return r+' ';});};
  function werk(u,w){
   const f=n=>(n*u).toFixed(2);
   const lot=(d,b,c)=>'<path d="'+d+'" fill="none" stroke="'+(c||B)+'" stroke-width="'+f(b||.9)+'" stroke-linecap="round" stroke-linejoin="round"/>';
   const teil=(t,o={})=>'<g stroke-linejoin="round" stroke-linecap="round"><path d="'+t.map(x=>x[1]).join('')+'" fill="'+B+'" stroke="'+B+'" stroke-width="'+f(o.a||4)+'"/>'+t.map(([c,d])=>'<path d="'+d+'" fill="'+c+'"'+(o.n?' stroke="'+c+'" stroke-width="1"':'')+'/><path d="'+d+'" fill="url(#g)"'+(o.n?'/>':' stroke="'+B+'" stroke-width="'+f(o.i||1.3)+'"/>')).join('')+(o.lot?lot(o.lot,o.l):'')+'</g>';
   // beide Seiten: links wie gezeichnet, rechts gespiegelt und dunkler
   const paar=(t,o={})=>teil(t.concat(t.map(([c,d])=>[dunk(c,o.d||.74),sp(d,w)])),{...o,lot:''})+(o.lot?lot(o.lot,o.l)+'<g transform="matrix(-1 0 0 1 '+w+' 0)">'+lot(o.lot,o.l)+'</g>':'');
   // Leuchtende Augen: Schein und Kern
   const glut=(d,c,k)=>'<path d="'+d+'" fill="'+c+'" stroke="'+c+'" stroke-width="'+f(k||2.6)+'" stroke-linejoin="round" opacity=".4"/><path d="'+d+'" fill="'+c+'"/>';
   const glutpaar=(d,c,k)=>glut(d+sp(d,w),c,k);
   const feder=(x,y,a,l,b)=>{const c=Math.cos(a),s=Math.sin(a),p=(t,q)=>(x+c*l*t-s*b*q).toFixed(1)+' '+(y+s*l*t+c*b*q).toFixed(1);return 'M'+p(0,-.35)+'C'+p(.35,-.75)+' '+p(.8,-.6)+' '+p(1,.1)+'C'+p(.75,.75)+' '+p(.3,.7)+' '+p(0,.35)+'Z';};
   return {teil,paar,lot,glut,glutpaar,feder};
  }
  const W={
  // Ein Sarg, der aufrecht im Feld steht: links der Deckel mit einer Fledermaus aus Gold, rechts der Spalt, aus dem es glüht
  sarg:[150,204,1.7,({teil,lot,glut})=>
   teil([['#3a1430','M46 8L108 8L142 58L122 198L34 198L10 58Z']],{a:7})+
   teil([['#ff5a2a','M100 14L110 22L134 60L116 190L100 190Z'],['#ffb52e','M100 60L118 66L110 150L100 160Z']],{a:3})+
   glut('M106 84l9 5l-9 5z','#fff3a0',3)+glut('M106 112l7 4l-7 4z','#fff3a0',3)+
   teil([['#8c93b4','M44 10L96 6L99 18L51 22Z'],['#6d7599','M44 10L51 22L25 62L12 58Z'],['#7d85a8','M12 58L25 62L43 186L33 197Z'],['#5a6186','M33 197L43 186L97 188L98 200Z']],{a:5})+
   teil([['#6b2a86','M51 22L99 18L98 66L62 58L25 62Z'],['#8a3aa8','M25 62L62 58L60 118L33 122Z'],['#54206c','M62 58L98 66L97 124L60 118Z'],['#7a3196','M33 122L60 118L62 187L43 186Z'],['#461a5c','M60 118L97 124L97 188L62 187Z']],{a:2,lot:'M51 22L62 58'})+
   teil([['#ffcf45','M62 74L70 84L92 76L88 96L76 94L64 112L54 94L40 98L34 82L54 86Z']],{a:2.4})+
   teil([['#ffcf45','M57 134L69 136L68 166L58 165Z'],['#ffe08a','M46 144L80 147L80 155L46 152Z']],{a:2.4})],
  // Ein Gerippe in Lumpen: die Masse, die in Fluten kommt
  skelett:[150,190,1.6,({teil,paar,lot,glutpaar})=>
   paar([['#d8c8a4','M70 138L56 140L54 160L44 178L64 182L66 164L72 150Z']],{lot:'M54 160L66 163M50 180l2-5M57 181l1-5'})+
   paar([['#6a2440','M75 116L50 112L42 140L52 136L58 152L66 142L75 156Z']],{lot:'M62 116L60 138'})+
   paar([['#efe2c2','M75 80C58 78 46 86 44 98L52 104L50 112L75 118Z'],['#2a1a2c','M75 92L58 92L56 96L75 98ZM75 102L60 102L60 106L75 109Z']],{lot:'M75 80V118'})+
   paar([['#e2d3ae','M46 86C32 84 24 96 26 110L22 128L34 130L38 112L50 100Z'],['#d8c8a4','M22 126L10 136L16 138L10 148L20 144L22 154L30 142L34 128Z']],{lot:'M26 110L38 112'})+
   paar([['#fff4d8','M75 10C44 10 30 28 32 50C33 62 40 68 46 72L48 84L75 86Z'],['#d8c8a4','M32 50C33 62 40 68 46 72L48 84L75 86L75 76L54 70L40 56Z']],{n:1,d:.84})+
   paar([['#1c0f1e','M66 44C54 38 42 42 42 54C44 64 58 66 66 58Z'],['#1c0f1e','M75 58L69 68L75 70Z']],{a:2,i:.6})+
   glutpaar('M50 50L60 54L52 58Z','#ff8a2a',3)+lot('M54 80V86M62 77V87M70 77V87M80 77V87M88 77V87M96 80V86',1.3)],
  // Gleitet durch alle anderen hindurch
  gespenst:[170,190,1.6,({teil,paar,lot,glutpaar})=>
   paar([['#5fae86','M85 60L40 92C34 124 26 150 14 172C26 174 34 168 40 158C42 172 50 182 62 184C64 174 68 168 74 164C78 172 80 180 85 186Z'],['#8fd8ac','M85 70L54 96C50 124 46 142 40 158C48 156 56 150 60 140C64 154 70 162 74 164C78 160 82 156 85 156Z']],{lot:'M66 100C62 122 62 130 60 140'})+
   paar([['#a9e8c0','M60 76C40 72 24 62 12 42L4 50L10 56L0 62L10 68L4 78L18 76C30 92 46 102 60 104Z']],{lot:'M18 60L10 56M22 68L10 68'})+
   paar([['#c8f5d4','M85 8C52 8 40 34 42 62C44 82 56 98 85 104Z'],['#8fd8ac','M42 62C44 82 56 98 85 104L85 92C66 88 54 78 50 58Z']],{n:1,d:.86})+
   paar([['#10332a','M80 48C68 38 54 42 54 56C56 70 74 72 80 60Z']],{a:2,i:.6})+'<path d="M85 74C76 74 73 82 76 92C79 99 91 99 94 92C97 82 94 74 85 74Z" fill="#10332a" stroke="'+B+'" stroke-width="2"/>'+
   glutpaar('M63 53L72 57L64 61Z','#f4ffd0',3)],
  // Läuft schneller als jeder andere, der nicht fliegt
  werwolf:[230,200,1.9,({teil,paar,lot,glutpaar})=>
   paar([['#5a3820','M104 142C80 136 62 146 60 166L68 180L58 194L102 194L104 180L112 166Z']],{lot:'M68 194l3-8M80 194l2-8M92 194v-8'})+
   paar([['#7d5230','M115 74C88 68 66 78 62 100C66 126 84 148 104 160L115 162Z'],['#c39a68','M115 104L98 100L92 118L100 142L115 152Z']],{lot:'M98 112L115 120M100 126L115 134'})+
   paar([['#8a5c36','M74 66C48 60 26 78 24 108L18 138L46 146L54 122L84 104L90 78Z'],['#5a3820','M18 136L6 168L16 162L20 178L30 164L42 174L46 144Z']],{lot:'M40 84L58 92M32 104L50 110M26 124L48 130'})+
   paar([['#5a3820','M100 44L70 2L68 52L86 64Z'],['#d86a5a','M94 42L76 18L76 46Z']],{i:1})+
   paar([['#a06c40','M115 30C92 28 78 42 78 60C80 76 92 84 104 86L115 88Z'],['#7d5230','M78 58L64 74L82 74L76 88L94 82Z']],{n:1,d:.84,lot:'M115 30L108 46L115 54'})+
   paar([['#d8b384','M115 66C104 64 98 72 100 84L106 102L115 106Z'],['#1c0f10','M115 64L105 66L109 75L115 77Z']],{i:1})+
   glutpaar('M88 54L104 61C101 68 91 66 88 54Z','#ffd83a',3)+'<path d="M103 88L127 88L122 100L108 100Z" fill="#2a070c" stroke="'+B+'" stroke-width="2"/><path d="M104 88l4 10 4-10zM118 88l4 10 4-10z" fill="#fff6dc"/>'],
  // Eine leere Rüstung: langsam, kaum aufzuhalten
  ritter:[200,250,2.1,({teil,paar,lot,glut,glutpaar})=>
   paar([['#7c1a34','M100 84L58 76C44 120 40 176 24 222L44 212L56 232L74 214L100 220Z']],{d:.76,lot:'M68 96C60 140 56 180 44 212'})+
   paar([['#464e66','M98 164L72 164L70 216L54 236L98 236L100 190Z'],['#d9a63c','M98 164L72 164L71 178L98 180Z']],{lot:'M70 206L98 208'})+
   paar([['#5a6480','M100 86L66 90L60 122L72 168L100 172Z'],['#d9a63c','M100 128L66 124L70 142L100 148Z']],{lot:'M100 86V128M82 96L84 124'})+
   paar([['#6b7694','M70 80C44 74 26 90 26 112L42 122L66 112L76 94Z'],['#464e66','M32 116L24 148L30 166L50 164L50 142L58 114Z'],['#d9a63c','M26 112L42 122L66 112L64 104L42 112L28 104Z']],{lot:'M26 148L50 148'})+
   teil([['#aab4cc','M30 150L40 150L44 232L35 248L26 232Z'],['#d9a63c','M14 150L56 148L56 158L14 160Z'],['#7c1a34','M30 134L40 134L40 150L30 150Z']],{lot:'M35 162V238'})+
   teil([['#c0284a','M100 26C92 4 108 -4 132 2C154 8 160 28 152 44C146 30 134 26 120 30Z']],{lot:'M108 20C122 12 138 16 148 30'})+
   paar([['#6b7694','M100 22C74 22 64 40 66 62L70 88L88 98L100 98Z'],['#464e66','M66 62L70 88L88 98L100 98L100 84L80 78Z']],{n:1,d:.84})+
   '<path d="M70 56L130 56L126 72L104 70L104 92L96 92L96 70L74 72Z" fill="#12101c" stroke="'+B+'" stroke-width="2.6"/>'+glutpaar('M77 60L94 62L92 68L79 68Z','#ff4a2a',3)+lot('M100 22V54',2.2,'#d9a63c')],
  daemon:[170,176,1.6,({teil,paar,lot,glut,glutpaar})=>
   teil([['#a01c26','M96 140C124 150 150 138 150 112C150 100 144 92 138 86L144 84C158 96 164 112 158 128C150 152 120 162 94 152Z'],['#ff6a2a','M130 92L134 66L156 82L144 86Z']])+
   paar([['#c22a30','M74 134C56 124 38 134 38 150L46 162L38 170L66 170L68 160L62 152L78 148Z']],{lot:'M46 170l2-6M55 170l1-6'})+
   paar([['#e0383a','M85 80C68 78 54 86 46 98C52 118 60 130 68 142L85 146Z'],['#ff7a4a','M85 96L85 142L72 136C66 124 66 108 72 98Z']],{lot:'M72 112L85 116M73 124L85 128'})+
   paar([['#e0383a','M50 92C34 94 24 110 24 126L16 142L36 148C36 134 44 124 58 112Z'],['#c22a30','M16 140L6 162L16 157L18 168L26 158L34 166L37 146Z']])+
   paar([['#f0e2b8','M66 40C48 42 32 30 32 4C42 20 56 24 74 28Z'],['#c22a30','M56 50L20 38L50 70Z']],{lot:'M42 26L52 20M52 34L60 26'})+
   paar([['#ef4640','M85 24C66 24 52 36 52 54C52 70 66 84 85 92Z'],['#c22a30','M52 54C52 70 66 84 85 92L85 80L62 70Z']],{n:1,d:.84,lot:'M85 24L78 42L85 50M56 48L78 58'})+
   glutpaar('M58 52L78 61C76 69 64 68 58 52Z','#ffe24a',3)+
   '<path d="M62 72C76 78 94 78 108 72C104 84 96 88 85 88C74 88 66 84 62 72Z" fill="#1c0408" stroke="'+B+'" stroke-width="2"/><path d="M66 74l4 7 4-5 4 6 4-5 3 6 3-6 4 5 4-6 4 5 4-7z" fill="#fff6dc"/>'],
  fledermaus:[230,130,1.7,({teil,paar,lot,glutpaar})=>
   paar([['#7a3bd0','M100 50C84 24 48 8 4 14L34 40L62 36Z'],['#a44cf0','M4 14C18 30 22 46 16 70C26 62 34 62 42 70L34 40Z'],['#8a3fe0','M34 40L42 70C46 82 48 86 50 92C58 80 66 78 76 86L62 36Z'],['#6a2fb8','M62 36L76 86C80 92 82 96 84 104C90 90 98 84 106 82L100 50Z']],{lot:'M100 50L62 36L34 40L4 14'})+
   paar([['#4a2a78','M115 60C102 60 94 72 96 90L106 112L102 122L112 116L115 118Z']])+
   paar([['#5f3a94','M112 34L94 6L90 40L98 52Z'],['#ff5f8a','M108 36L97 16L96 40Z']],{i:1})+
   paar([['#6b43a6','M115 30C98 30 88 42 90 56C94 70 104 78 115 80Z']],{n:1,d:.84,lot:'M115 58L109 64L115 68'})+
   glutpaar('M95 48L110 54C108 62 98 60 95 48Z','#ff3b3b',3)+'<path d="M103 68L127 68L122 74L108 74Z" fill="#1a0410"/><path d="M106 68l3 11 4-11zM117 68l4 11 3-11z" fill="#fff"/>'],
  vampir:[210,250,2,({teil,paar,lot,glutpaar})=>
   paar([['#2b2f52','M105 58L64 30C62 56 50 72 14 84C16 130 8 180 2 232L22 218L36 238L56 220L74 240L105 222Z']],{d:.8})+
   paar([['#c81e3c','M105 74L74 56C66 76 48 90 26 98C28 140 24 180 18 212L36 222L56 206L76 224L105 208Z']],{d:.72,lot:'M66 82C56 120 48 170 36 220M84 82C76 130 66 180 56 206M40 96C38 140 32 180 24 210'})+
   paar([['#23263f','M104 160L80 160L76 226L62 240L98 240L102 214Z']])+
   paar([['#3a3f6b','M105 88L82 90L72 104L78 170L70 196L105 188Z'],['#7d1430','M105 96L92 98L88 164L105 170Z']],{lot:'M105 118h-10M105 134h-11M105 150h-12'})+
   paar([['#3a3f6b','M80 92C62 92 46 90 34 80L26 92C40 108 60 114 78 112Z'],['#f1dfe2','M34 80L20 64L22 76L10 66L16 80L4 78L16 90L10 98L26 94Z']])+
   teil([['#fff4ea','M105 84L90 90L98 112L105 122L112 112L120 90Z']],{lot:'M98 96l7 8 7-8'})+'<circle cx="105" cy="93" r="6" fill="#ff2f4a" stroke="'+B+'" stroke-width="2.4"/>'+
   paar([['#4a1226','M105 92L84 84L66 30L78 44L92 62Z']],{d:.8})+
   paar([['#f4e4e6','M105 26C90 26 82 38 83 54C85 70 95 84 105 88Z']],{n:1,d:.86})+
   paar([['#1c1b33','M105 16C86 14 74 28 78 56L84 62L88 42L105 50Z']],{d:.8,lot:'M100 20C88 26 84 36 84 50'})+
   glutpaar('M87 55L102 60C100 67 90 65 87 55Z','#ff2336',2.4)+lot('M84 51L101 57M126 51L109 57',1.3)+'<path d="M94 73L116 73L111 78L99 78Z" fill="#4a0814"/><path d="M97 73l2.6 9 3-9zM107.400 73l3 9 2.600-9z" fill="#fff" stroke="'+B+'" stroke-width=".8"/>'],
  succubus:[250,250,2,({teil,paar,lot,glut,glutpaar})=>
   paar([['#c0308a','M108 92C92 52 60 20 14 6L28 48L66 62Z'],['#e04aa6','M14 6C14 34 10 56 0 78C14 74 22 78 30 90L28 48Z'],['#cf3c98','M28 48L30 90C36 104 38 114 38 128C50 112 60 108 74 112L66 62Z'],['#a02878','M66 62L74 112C80 122 84 130 86 142C92 128 100 122 110 120L108 92Z']],{lot:'M108 92L66 62L28 48L14 6'})+
   teil([['#7a1f66','M134 200C168 214 196 204 194 176C194 166 188 160 180 156L184 152C200 158 208 174 202 192C194 218 160 228 130 214Z'],['#ff5fae','M172 160L170 136L194 146L184 154Z']])+
   paar([['#2f2358','M125 60C100 58 92 84 94 116L86 140L106 128L125 132Z']],{lot:'M108 72C102 92 104 110 98 128'})+
   paar([['#54308f','M125 148L104 152C96 180 92 206 80 232L104 224L114 246L125 236Z'],['#7a45c4','M125 152L116 160L108 224L125 240Z']],{lot:'M104 172L96 214'})+
   paar([['#6a3cb0','M125 96L108 100L100 112L108 132L104 154L125 160Z'],['#ffc24a','M125 146L106 146L103 156L125 164Z']],{lot:'M108 116L125 128M110 134L125 140'})+
   teil([['#6a3cb0','M104 102C90 108 80 124 78 142L92 146C94 132 102 122 110 116Z'],['#f3cfc8','M78 142L70 158L78 154L80 166L86 156L92 160L92 146Z'],['#4b2a82','M146 102C164 104 178 98 190 86L200 96C186 114 164 122 144 118Z'],['#e0b4b0','M190 86L196 70L202 78L212 70L210 84L200 98Z']])+
   '<circle cx="206" cy="56" r="21" fill="#ff4fa8" opacity=".3"/><circle cx="206" cy="56" r="13" fill="#ff5fb4" stroke="'+B+'" stroke-width="4"/><path d="M206 45L213 56L206 67L199 56Z" fill="#ffe0f2"/>'+
   paar([['#e8d6ae','M116 48C98 44 90 28 98 8C102 24 110 30 122 36Z']],{lot:'M99 24L107 22M104 36L113 31'})+
   paar([['#f7d8d0','M125 48C112 48 106 58 108 70C110 84 118 92 125 96Z']],{n:1,d:.88})+
   paar([['#3b2c6e','M125 38C106 36 98 54 102 84L108 78L112 58L125 54Z']],{lot:'M120 42C110 46 106 58 106 72'})+
   glutpaar('M111 68L122 72C120 78 113 77 111 68Z','#ff4fa8',2)+lot('M119 87Q125 90 131 87',1.2,'#a01840')],
  gargoyle:[260,220,2.1,({teil,paar,lot,glut,glutpaar})=>
   paar([['#4a596d','M104 84C92 44 62 18 16 8L38 60L74 70Z'],['#5d6d82','M16 8C18 48 14 82 2 118L26 104L42 128L38 60Z'],['#505f72','M38 60L42 128L62 112L82 138L74 70Z']],{lot:'M104 84L74 70L38 60L16 8M24 60L16 78M56 84L60 100'})+
   paar([['#5a697d','M112 160C84 146 60 156 58 180L70 198L56 214L104 214L106 198L98 188L118 184Z']],{lot:'M66 214l4-8M80 214l2-8M94 214v-8'})+
   paar([['#768697','M130 84C106 78 84 86 76 106C82 132 96 160 110 178L130 184Z'],['#5d6d82','M130 124L130 180L112 172C104 156 100 142 98 126Z']],{lot:'M96 104C106 116 118 120 130 118M106 146L130 152'})+
   paar([['#8795a4','M84 88C62 86 46 104 44 126L40 156L70 162L74 136L94 114Z'],['#5d6d82','M40 154L28 182L40 178L44 194L54 180L64 190L70 160Z']],{lot:'M52 124L64 130M50 140L60 142'})+
   paar([['#404e62','M112 46C90 46 74 30 78 4C88 22 102 26 120 32Z'],['#6f7e91','M98 56L72 50L96 76Z']],{lot:'M84 22L94 18M94 38L102 30'})+
   paar([['#909daa','M130 32C108 32 96 46 98 64L108 88L130 100Z'],['#6f7e91','M130 72L118 74L108 88L130 100Z']],{n:1,d:.84,lot:'M100 56L122 66M130 32L122 50L130 60'})+
   glutpaar('M104 60L124 69C121 77 109 75 104 60Z','#5ff0ff',3)+'<path d="M114 84L146 84L140 92L120 92Z" fill="#141a26"/><path d="M116 88L121 74L126 88ZM134 88L139 74L144 88Z" fill="#f2f6fa" stroke="'+B+'" stroke-width="1.600"/>'+
   lot('M120 104L128 120L118 134L126 150M88 100L80 116M160 128L152 142L160 156M190 118L182 132',1.3,'#5ff0ff')],
  engel:[620,440,3,({teil,paar,lot,glut,glutpaar,feder})=>{
   const F=(n,x0,y0,x1,y1,a0,a1,l0,l1,b,c)=>{let o=[];for(let i=0;i<n;i++){const t=i/(n-1),l=l0+(l1-l0)*Math.sin(Math.PI*(.15+.75*t));o.push([c[i%c.length],feder(x0+(x1-x0)*t,y0+(y1-y0)*t,a0+(a1-a0)*t,l,b)]);}return o;};
   return '<g transform="translate(100 6)">'+'<circle cx="210" cy="62" r="52" fill="none" stroke="'+B+'" stroke-width="17"/><path d="M174 99A52 52 0 1 1 228 111" fill="none" stroke="#ff4a2a" stroke-width="8"/><path d="M174 99A52 52 0 0 1 164 38" fill="none" stroke="#ffb13a" stroke-width="8"/>'+
   paar([['#7a1a30','M196 22L186 -6L204 12Z'],['#7a1a30','M170 34L146 14L160 46Z']],{a:3})+
   paar(F(9,60,70,176,150,3.5,1.75,70,190,30,['#3a3f63','#2d3152']),{i:1})+
   paar(F(8,72,66,178,130,3.55,1.9,50,124,27,['#565d8c','#474d78']),{i:1})+
   paar(F(7,84,60,182,116,3.6,2.05,34,74,24,['#8089bd','#6b74a6']),{i:1})+
   paar([['#a3acd8','M190 128C160 84 120 52 76 44C66 52 66 66 76 74C116 82 152 106 180 146Z']],{lot:'M90 58C126 70 158 96 182 130'})+
   paar([['#4d1024','M210 236L176 240C164 296 150 350 128 410L156 398L170 424L188 400L210 420Z'],['#8a1c36','M210 244L194 246L184 396L210 414Z']],{lot:'M176 270C168 320 160 360 148 400M200 260L196 400'})+
   paar([['#6d7590','M208 262L190 258L186 330L178 396L166 418L204 418L206 340Z']],{lot:'M188 322L207 330M188 340L207 346M182 390L205 394'})+
   paar([['#8a93b0','M210 134L176 134L164 160L172 196L180 232L210 244Z'],['#b9c1d8','M210 146L186 150L182 180L210 196Z'],['#e0a83a','M210 226L180 224L176 246L210 262Z']],{lot:'M174 204L210 214M176 214L210 224M210 134V146'})+
   '<path d="M210 156L222 172L210 192L198 172Z" fill="#ff4a2a" stroke="'+B+'" stroke-width="5"/><path d="M210 162L216 172L210 182L204 172Z" fill="#ffd36a"/>'+
   teil([['#6d7590','M166 156C148 168 138 196 138 222L158 228C162 204 168 192 178 182Z'],['#454b66','M138 220L132 254L150 262L160 228Z'],['#565d78','M254 156C272 168 282 190 288 212L270 222C262 204 252 192 242 182Z'],['#393e57','M288 210L296 238L278 250L268 220Z']],{lot:'M142 202L162 206M280 196L262 204'})+
   paar([['#c9a13a','M180 134L150 120L134 138L142 168L172 160Z']],{lot:'M146 136L174 146M142 152L172 154'})+
   // Flammenschwert
   teil([['#ff7a1e','M137 268L118 300L128 322L110 356L124 372L132 424L146 372L160 350L148 322L158 296Z'],['#ffd54a','M138 276L128 310L134 340L130 376L133 410L141 372L148 344L142 318L148 298Z']],{i:1})+
   teil([['#e0a83a','M112 258L168 270L166 280L110 268Z'],['#8a93b0','M132 244L152 250L148 262L130 258Z']])+
   paar([['#2b2440','M210 52C184 52 172 72 174 104L166 136L190 144L210 146Z']],{lot:'M184 76C180 100 182 116 176 134'})+
   paar([['#e8dfe6','M210 68C196 68 188 80 189 96C191 114 200 126 210 130Z']],{n:1,d:.86})+
   paar([['#1b1630','M210 58C188 58 180 76 184 108L190 112L194 86L210 80Z']])+
   glutpaar('M192 95L207 101C204 109 195 107 192 95Z','#ff5a2a',2.2)+lot('M194 104L190 124M226 104L230 124',1,'#ff5a2a')+lot('M203 118Q210 115 217 118',.9)+
   paar([['#e0a83a','M210 76L196 80L186 58L200 66L210 44Z']],{a:3,d:.8})+'</g>';}]
  };
  // Umgefärbte Gestalten (vom Nutzer): dieselbe Zeichnung mit anderem Glas, im Spiel eine eigene, viel stärkere Art
  const um=(n,f)=>{const m=c=>f[c]||c,t=l=>l.map(([c,d])=>[m(c),d]);return [W[n][0],W[n][1],W[n][2],z=>W[n][3]({...z,teil:(l,o)=>z.teil(t(l),o),paar:(l,o)=>z.paar(t(l),o),lot:(d,b,c)=>z.lot(d,b,c&&m(c)),glut:(d,c,k)=>z.glut(d,m(c),k),glutpaar:(d,c,k)=>z.glutpaar(d,m(c),k)})];};
  W.aschdaemon=um('daemon',{'#a01c26':'#2c2836','#ff6a2a':'#ffb52e','#c22a30':'#38333f','#e0383a':'#4d4756','#ff7a4a':'#ff8a1e','#ef4640':'#5d5668','#f0e2b8':'#ffc63a','#ffe24a':'#ffdf5a'});
  W.blutfledermaus=um('fledermaus',{'#7a3bd0':'#a81e2c','#a44cf0':'#e8343c','#8a3fe0':'#c6282f','#6a2fb8':'#84141f','#4a2a78':'#3a1016','#5f3a94':'#5a1620','#ff5f8a':'#ffb13a','#6b43a6':'#74202a','#ff3b3b':'#ffe24a'});
  W.lavagargoyle=um('gargoyle',{'#4a596d':'#1f1822','#5d6d82':'#2e2430','#505f72':'#251c28','#5a697d':'#2a202c','#768697':'#453647','#8795a4':'#4f3e50','#404e62':'#191319','#6f7e91':'#3b2d3d','#909daa':'#5a475a','#5ff0ff':'#ff8a1e'});
  W.fuerst=um('vampir',{'#2b2f52':'#6e6a80','#c81e3c':'#e8e2ee','#23263f':'#3a1a4a','#3a3f6b':'#5c2a78','#7d1430':'#c99a2e','#4a1226':'#8a6a1e','#ff2f4a':'#b04cff','#ff2336':'#b04cff'});
  const defs=()=>'<defs><radialGradient id="g" cx=".34" cy=".2" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".36"/><stop offset=".42" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#05030c" stop-opacity=".42"/></radialGradient></defs>';
  const inhalt=n=>defs()+W[n][3](werk(W[n][2],n==='engel'?420:W[n][0]));
  // Höhe im Spiel, die Breite ergibt sich
  const HOEHE={sarg:104,daemon:52,fledermaus:36,gargoyle:70,succubus:72,vampir:72,engel:190,skelett:54,gespenst:56,werwolf:62,ritter:84,aschdaemon:58,blutfledermaus:48,lavagargoyle:78,fuerst:80};
  G.Daemonen = {};
  for (const n in HOEHE) {
    const m = HOEHE[n] / W[n][1];
    G.Daemonen[n] = [Math.round(W[n][0] * m * 10) / 10, HOEHE[n], () => '<g transform="scale(' + m.toFixed(5) + ')">' + inhalt(n) + '</g>'];
  }
})(globalThis.Glutnacht = globalThis.Glutnacht || {});
