(function () {
  'use strict';

  var ink = '#624c74';
  var pastels = ['#f6c9df', '#dfd4fa', '#c9eaff', '#c8f0dd', '#ffd76b'];
  var css = '.cg-tile{box-sizing:border-box;background:#fff;border:0;border-radius:25px;box-shadow:0 7px 0 #875ea522,0 12px 22px #765c9b22;touch-action:none;user-select:none;-webkit-user-select:none}.cg-tile img.art,.cg-tile>svg{width:76%;height:76%;min-width:0;min-height:0;object-fit:contain;pointer-events:none}[data-game=maze] img.art{width:100%;height:100%;object-fit:contain}.cg-svg{width:100%;height:100%;touch-action:none}.cg-pad{transition:transform .12s,filter .12s}.cg-pad.cg-lit{transform:scale(1.08);filter:brightness(1.2)}.cg-wiggle{animation:cg-wig .3s ease}@keyframes cg-wig{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}';
  if (!document.getElementById('castle-games-css')) {
    var style = document.createElement('style');
    style.id = 'castle-games-css';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function clear(b) {
    while (b.firstChild) b.removeChild(b.firstChild);
    b.style.cssText += ';position:absolute;inset:0;overflow:hidden;touch-action:none;font-family:system-ui,sans-serif;color:' + ink;
  }
  function el(tag, style, parent, cls) {
    var n = document.createElement(tag);
    if (style) n.style.cssText = style;
    if (cls) n.className = cls;
    (parent || document.body).appendChild(n);
    return n;
  }
  function art(api, name) {
    return api.icon(name);
  }
  function picture(api, name, size) {
    var x = el('div', 'display:flex;align-items:center;justify-content:center;width:' + size + 'px;height:' + size + 'px;pointer-events:none');
    x.innerHTML = art(api, name);
    return x;
  }
  function random(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function bindOne(node, fn) {
    var held = null, used = false;
    node.addEventListener('pointerdown', function (e) {
      if (held !== null) return;
      held = e.pointerId; used = false;
      try { node.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    node.addEventListener('pointerup', function (e) {
      if (held !== e.pointerId) return;
      held = null;
      if (!used) { used = true; fn(e); }
      e.preventDefault();
    });
    node.addEventListener('pointercancel', function (e) { if (held === e.pointerId) held = null; });
  }
  function frame(b) {
    var w = b.clientWidth || 1250, h = b.clientHeight || 680;
    return { w: w, h: h };
  }

  function maze(b, api) {
    clear(b);
    var f = frame(b), dims = [[3,3],[4,3],[5,3],[5,4],[6,4],[7,5]][Math.min(5, api.lv | 0)];
    var cols = dims[0], rows = dims[1], pad = 24;
    var cell = Math.floor(Math.min((f.w - 2 * pad) / cols, (f.h - 2 * pad) / rows));
    cell = Math.max(80, Math.min(180, cell));
    var ox = Math.floor((f.w - cols * cell) / 2), oy = Math.floor((f.h - rows * cell) / 2);
    var cells = [], i, x, y;
    for (i = 0; i < cols * rows; i++) cells.push({ walls: [1,1,1,1], seen: false });
    function idx(x,y) { return y * cols + x; }
    function visit(cx,cy) {
      var c = cells[idx(cx,cy)]; c.seen = true;
      var dirs = shuffle([[0,-1,0,2],[1,0,1,3],[0,1,2,0],[-1,0,3,1]]);
      dirs.forEach(function (d) {
        var nx = cx + d[0], ny = cy + d[1];
        if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !cells[idx(nx,ny)].seen) {
          c.walls[d[2]] = 0; cells[idx(nx,ny)].walls[d[3]] = 0; visit(nx,ny);
        }
      });
    }
    visit(0,0);
    cells.forEach(function (c, k) {
      var cx = k % cols, cy = Math.floor(k / cols);
      var box = el('div', 'position:absolute;left:' + (ox + cx*cell) + 'px;top:' + (oy + cy*cell) + 'px;width:' + cell + 'px;height:' + cell + 'px;box-sizing:border-box;border-top:' + (c.walls[0] ? '7px solid #9c7fbd' : '2px solid transparent') + ';border-right:' + (c.walls[1] ? '7px solid #9c7fbd' : '2px solid transparent') + ';border-bottom:' + (c.walls[2] ? '7px solid #9c7fbd' : '2px solid transparent') + ';border-left:' + (c.walls[3] ? '7px solid #9c7fbd' : '2px solid transparent') + ';background:#fffb', b);
      box.dataset.cell = k;
    });
    var pos = 0, token = el('div', 'position:absolute;width:' + Math.min(130, cell-18) + 'px;height:' + Math.min(130, cell-18) + 'px;display:flex;align-items:center;justify-content:center;z-index:2;touch-action:none', b);
    token.innerHTML = art(api, 'pony');
    var goal = el('div', 'position:absolute;left:' + (ox+(cols-1)*cell+6) + 'px;top:' + (oy+(rows-1)*cell+6) + 'px;width:' + (cell-12) + 'px;height:' + (cell-12) + 'px;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:.7', b);
    goal.innerHTML = art(api, 'tower');
    function place() {
      token.style.left = (ox+(pos%cols)*cell+(cell-token.offsetWidth)/2) + 'px';
      token.style.top = (oy+Math.floor(pos/cols)*cell+(cell-token.offsetHeight)/2) + 'px';
    }
    place();
    function pathTo(target) {
      var prev = new Array(cells.length).fill(-1), q = [pos]; prev[pos] = pos;
      for (var qi=0; qi<q.length && prev[target] < 0; qi++) {
        var a=q[qi], ax=a%cols, ay=Math.floor(a/cols);
        [[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]].forEach(function(d) {
          var nx=ax+d[0], ny=ay+d[1], ni=idx(nx,ny);
          if(nx>=0&&nx<cols&&ny>=0&&ny<rows&&!cells[a].walls[d[2]]&&prev[ni]<0){prev[ni]=a;q.push(ni);}
        });
      }
      if (prev[target] < 0) return;
      var route=[], t=target; while(t!==pos){route.push(t);t=prev[t];}
      route.reverse(); if(done||!route.length||route.length>3) return;
      pos=route[route.length-1];
      place(); if(pos===cells.length-1){done=true;api.win();}
    }
    var active=null, done=false;
    function targetFrom(e) {
      var r=b.getBoundingClientRect(), cx=Math.max(0,Math.min(cols-1,Math.floor((e.clientX-r.left-ox)/cell))), cy=Math.max(0,Math.min(rows-1,Math.floor((e.clientY-r.top-oy)/cell)));
      pathTo(idx(cx,cy));
    }
    b.addEventListener('pointerdown', function(e){if(active!==null)return;active=e.pointerId;try{b.setPointerCapture(active);}catch(_){}targetFrom(e);e.preventDefault();});
    b.addEventListener('pointermove', function(e){if(e.pointerId===active)targetFrom(e);});
    b.addEventListener('pointerup', function(e){if(e.pointerId===active)active=null;});
    b.addEventListener('pointercancel', function(e){if(e.pointerId===active)active=null;});
  }

  // number of ways to fill the blanks (stops at 2): a puzzle must have exactly one
  function solutions(g, n) {
    var i = g.indexOf(null), found = 0;
    if (i < 0) return 1;
    var r = Math.floor(i/n), c = i%n;
    for (var v = 0; v < n && found < 2; v++) {
      var clash = g.some(function (x, k) {
        var kr = Math.floor(k/n), kc = k%n;
        return x === v && (kr === r || kc === c || (n === 4 && (kr>>1) === (r>>1) && (kc>>1) === (c>>1)));
      });
      if (!clash) { g[i] = v; found += solutions(g, n); g[i] = null; }
    }
    return found;
  }
  function sudoku(b, api) {
    clear(b);
    var n = api.lv < 2 ? 3 : 4, names = n===3 ? ['kitten','bunny','puppy'] : ['kitten','bunny','puppy','pony'];
    var blanks = n===3 ? (api.lv===0?2:3) : Math.min(7, api.lv+2);
    // 4x4 lines are shuffled only inside their 2-wide band (and bands swapped), so the boxes stay valid
    function lines(){ return n===3 ? shuffle([0,1,2]) : [].concat.apply([], shuffle([shuffle([0,1]), shuffle([2,3])])); }
    var rows=lines(), cols=lines(), digits=[];
    rows.forEach(function(r){cols.forEach(function(c){digits.push(n===3?(r+c)%3:((r%2)*2+(r>>1)+c)%4);});});
    var ids, test;
    do {
      ids=shuffle(digits.map(function(_,i){return i;})).slice(0,blanks);
      test=digits.map(function(v,i){return ids.indexOf(i)<0?v:null;});
    } while(solutions(test,n)!==1);
    var symbols=shuffle(names.slice()), grid=digits.map(function(v){return symbols[v];}), missing={};
    ids.forEach(function(i){missing[i]=grid[i];});
    var size=Math.floor(Math.min(160,(b.clientHeight-20)/n,(b.clientWidth-220)/n));
    var choice=Math.max(88,Math.min(130,size)), boardW=n*size, left=(b.clientWidth-boardW-choice-60)/2, top=(b.clientHeight-boardW)/2;
    var cells=[], selected=ids[0], done=false;
    function mark(){cells.forEach(function(q,k){q.style.outline=k===selected?'8px solid #f0ae4d':'';q.style.outlineOffset='-8px';q.style.background=missing[k]?'#fff6d8':'#fff';});}
    for(var i=0;i<n*n;i++){
      var cell=el('div','position:absolute;left:'+(left+(i%n)*size)+'px;top:'+(top+Math.floor(i/n)*size)+'px;width:'+(size-8)+'px;height:'+(size-8)+'px;display:flex;align-items:center;justify-content:center;touch-action:none',b,'cg-tile cg-cell');
      cells.push(cell);
      if(!missing[i]) cell.innerHTML=api.icon(grid[i]); else cell.dataset.answer=missing[i];
      (function(k,node){bindOne(node,function(){if(missing[k]){selected=k;mark();api.ping();}});})(i,cell);
    }
    mark();
    names.forEach(function(name,j){
      var tile=el('div','position:absolute;left:'+(left+boardW+60)+'px;top:'+((b.clientHeight-n*(choice+8))/2+j*(choice+8))+'px;width:'+choice+'px;height:'+choice+'px;display:flex;align-items:center;justify-content:center;touch-action:none;background:#dfd4fa',b,'cg-tile cg-choice');
      tile.innerHTML=api.icon(name); tile.dataset.name=name;
      bindOne(tile,function(){
        if(done||selected==null)return;
        if(name!==missing[selected]){tile.classList.add('cg-wiggle');setTimeout(function(){tile.classList.remove('cg-wiggle');},320);api.again();return;}
        cells[selected].innerHTML=api.icon(name);delete missing[selected];api.ping();
        var next=ids.find(function(q){return missing[q];}); selected=next===undefined?null:next;
        mark(); if(selected===null){done=true;api.win();}
      });
    });
  }

  function odd(b, api) {
    clear(b);
    var f=frame(b), count=[4,6,8,12][Math.min(3,api.lv|0)], cols=count<=4?2:count<=8?4:4, rows=Math.ceil(count/cols);
    var size=Math.floor(Math.min((f.w-50)/cols,(f.h-50)/rows)), left=(f.w-cols*size)/2, top=(f.h-rows*size)/2;
    var round=0, lock=0, order=shuffle(Array.from({length:count},function(_,i){return i;})), target=order[0];
    var mode, base, diff;
    var ANY=['kitten','bunny','puppy','pony','flower','crown','tree','fountain'];
    function deal(){
      mode=api.lv<2?'picture':api.lv<4?'hue':random(['picture','hue','mirror']);
      base=random(mode==='mirror'?['flag','pony']:mode==='hue'?['pony','puppy','flower','crown']:ANY);
      diff=mode==='picture'?random(ANY.filter(function(x){return x!==base;})):base;
    }
    deal();
    function draw(){
      b.innerHTML='';
      for(var i=0;i<count;i++){
        var t=el('div','position:absolute;left:'+(left+(i%cols)*size+5)+'px;top:'+(top+Math.floor(i/cols)*size+5)+'px;width:'+(size-10)+'px;height:'+(size-10)+'px;display:flex;align-items:center;justify-content:center;touch-action:none',b,'cg-tile');
        t.innerHTML=api.icon(i===target?diff:base);if(i===target)t.dataset.odd='1';
        if(i===target&&mode==='hue')t.style.filter='hue-rotate(140deg)';
        if(i===target&&mode==='mirror')t.style.transform='scaleX(-1)';
        (function(k,node){bindOne(node,function(){if(Date.now()<lock||round>=3)return;if(k!==target){api.again();return;}lock=Date.now()+600;round++;api.ping();api.hint(round+'/3');if(round>=3){api.win();return;}order=shuffle(order);target=order[0];deal();draw();});})(i,t);
      }
    }
    api.hint('0/3');draw();
  }

  // Colouring pages: every <path>/<circle>/<rect> with no class is a region a finger can fill; class="ink" is only drawing.
  var PAGES = [
    '<circle cx="180" cy="125" r="105"/><rect x="135" y="255" width="90" height="70" rx="14"/><path class="ink" d="M120 210L140 255M240 210L220 255"/>',
    '<path d="M250 170L340 85V255Z"/><path d="M110 108Q160 20 230 108Z"/><path d="M25 170Q140 40 262 170Q140 300 25 170Z"/><circle class="ink" cx="90" cy="150" r="9"/>',
    '<path d="M85 190H275L245 325H115Z"/><path d="M75 190Q55 120 130 115Q140 60 180 70Q230 60 232 115Q305 120 285 190Z"/><circle cx="180" cy="45" r="36"/>',
    '<path d="M70 145H290V325H70Z"/><path d="M40 145L180 20L320 145Z"/><rect x="150" y="220" width="60" height="105" rx="28"/><rect x="82" y="185" width="56" height="56" rx="8"/><rect x="222" y="185" width="56" height="56" rx="8"/>',
    '<path d="M45 245L30 55L112 150L180 30L248 150L330 55L315 245Z"/><rect x="45" y="245" width="270" height="75" rx="14"/><circle cx="100" cy="200" r="31"/><circle cx="180" cy="180" r="36"/><circle cx="260" cy="200" r="31"/>',
    '<path d="M165 120Q60 -10 20 80Q10 180 165 175Z"/><path d="M195 120Q300 -10 340 80Q350 180 195 175Z"/><path d="M165 180Q40 170 45 255Q80 345 165 215Z"/><path d="M195 180Q320 170 315 255Q280 345 195 215Z"/><rect x="152" y="80" width="56" height="210" rx="28"/><path class="ink" d="M170 82Q150 30 125 25M190 82Q210 30 235 25"/>',
    '<path d="M18 300V200Q18 40 180 40Q342 40 342 200V300H288V200Q288 94 180 94Q72 94 72 200V300Z"/><path d="M72 300V200Q72 94 180 94Q288 94 288 200V300H234V200Q234 148 180 148Q126 148 126 200V300Z"/><path d="M126 300V200Q126 148 180 148Q234 148 234 200V300Z"/><path d="M2 335Q-6 275 45 282Q70 250 100 285Q140 285 130 335Z"/><path d="M230 335Q220 285 260 285Q290 250 315 282Q366 275 358 335Z"/>',
    '<rect x="115" y="150" width="130" height="180"/><rect x="35" y="120" width="80" height="210"/><rect x="245" y="120" width="80" height="210"/><path d="M20 120L75 20L130 120Z"/><path d="M230 120L285 20L340 120Z"/><path d="M110 150L180 60L250 150Z"/><path d="M148 330V255A32 32 0 0 1 212 255V330Z"/>',
    '<path d="M50 130L45 15L140 70Z"/><path d="M310 130L315 15L220 70Z"/><circle cx="180" cy="185" r="135"/><circle cx="125" cy="155" r="30"/><circle cx="235" cy="155" r="30"/><path d="M180 275L105 240V330Z"/><path d="M180 275L255 240V330Z"/><circle cx="180" cy="280" r="30"/><path class="ink" d="M165 205H195L180 222ZM180 222V245M120 215L60 205M120 235L65 248M240 215L300 205M240 235L295 248"/>',
    '<path class="ink" d="M180 200Q188 270 180 340"/><path d="M178 285Q90 195 35 285Q105 375 178 285Z"/><path d="M182 285Q270 195 325 285Q255 375 182 285Z"/><circle cx="180" cy="52" r="46"/><circle cx="260" cy="110" r="46"/><circle cx="230" cy="200" r="46"/><circle cx="130" cy="200" r="46"/><circle cx="100" cy="110" r="46"/><circle cx="180" cy="130" r="55"/>'
  ];
  function colour(b, api) {
    clear(b);
    var colors=['#ff7fae','#ff9f5a','#ffd23f','#7ed67e','#5cc8f2','#7d8cf0','#bd8be8','#a9745a'];
    var sw=Math.floor(Math.min(120,(b.clientHeight-50)/4)), picked=colors[0], done=false, swatches=[];
    var holder=el('div','position:absolute;left:20px;top:12px;bottom:12px;right:'+(2*sw+60)+'px',b);
    holder.innerHTML='<svg class="cg-svg" viewBox="-10 -10 380 360" preserveAspectRatio="xMidYMid meet"><rect x="-6" y="-6" width="372" height="352" rx="30" fill="#fffdf8"/><g stroke="#624c74" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">'+PAGES[api.lv%PAGES.length]+'</g></svg>';
    var regions=[].slice.call(holder.querySelectorAll('g > :not(.ink)'));
    holder.querySelectorAll('.ink').forEach(function(x){x.setAttribute('fill','none');x.style.pointerEvents='none';});
    regions.forEach(function(r){
      r.setAttribute('fill','#fff');r.classList.add('cg-region');
      r.addEventListener('pointerdown',function(e){
        if(done||!e.isPrimary)return;r.setAttribute('fill',picked);r.dataset.done='1';api.ping();
        var n=regions.filter(function(x){return x.dataset.done;}).length;api.hint(n+'/'+regions.length);
        if(n===regions.length){done=true;setTimeout(function(){if(api.alive())api.win();},800);}
      });
    });
    function pick(j){picked=colors[j];swatches.forEach(function(q,k){q.style.outline=k===j?'8px solid #624c74':'';q.style.outlineOffset='-4px';});}
    colors.forEach(function(c,i){
      var s=el('div','position:absolute;right:'+(20+(1-i%2)*(sw+10))+'px;top:'+((b.clientHeight-4*(sw+10))/2+(i>>1)*(sw+10))+'px;width:'+sw+'px;height:'+sw+'px;background:'+c+';touch-action:none',b,'cg-tile cg-swatch');
      s.style.background=c;swatches.push(s);bindOne(s,function(){pick(i);api.ping();});
    });
    pick(0);api.hint('0/'+regions.length);
  }

  // Spot the difference. Each thing: [x, y, usual drawing, changed drawing]. Spots are >=50 units apart so hit circles never overlap.
  function dot(x,y,r,c){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';}
  function box(x,y,w,h,c,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" fill="'+c+'"/>';}
  function shape(d,c){return '<path d="'+d+'" fill="'+c+'"/>';}
  function bloom(x,y,c){return dot(x-7,y,7,c)+dot(x+7,y,7,c)+dot(x,y-7,7,c)+dot(x,y+7,7,c)+dot(x,y,5,'#ffd54a');}
  function heart(x,y,c){return shape('M'+x+' '+(y+12)+'C'+(x-22)+' '+(y-4)+' '+(x-9)+' '+(y-19)+' '+x+' '+(y-7)+'C'+(x+9)+' '+(y-19)+' '+(x+22)+' '+(y-4)+' '+x+' '+(y+12)+'Z',c);}
  var SCENES = [
    { back: box(0,0,300,200,'#d7efff')+'<ellipse cx="150" cy="215" rx="230" ry="70" fill="#a8e2ad"/>'+box(115,70,70,105,'#f3c6dd')+shape('M108 70L150 30L192 70Z','#b58be8')+box(149,12,2,22,'#765c9b'),
      things: [
        [262,35, dot(262,35,20,'#ffd54a'), ''],
        [160,20, shape('M151 12L175 19L151 28Z','#ee6f6f'), shape('M151 12L175 19L151 28Z','#3f9be0')],
        [150,153, box(136,132,28,43,'#9b6a4a',14), box(136,132,28,43,'#f6c344',14)],
        [50,40, '<g fill="#fff"><ellipse cx="44" cy="42" rx="26" ry="13"/><ellipse cx="62" cy="34" rx="18" ry="12"/></g>', '<ellipse cx="44" cy="42" rx="26" ry="13" fill="#fff"/>'],
        [45,170, bloom(45,170,'#ff8fb5'), ''],
        [150,95, dot(150,95,13,'#8fc7ff'), box(138,83,24,24,'#8fc7ff')],
        [252,170, bloom(252,170,'#b58be8'), bloom(252,170,'#ff936d')],
        [68,120, box(64,125,8,35,'#a9745a')+dot(68,115,22,'#6fc47a'), box(64,125,8,35,'#a9745a')+dot(68,115,22,'#6fc47a')+dot(62,110,5,'#ee4f4f')+dot(76,120,5,'#ee4f4f')],
        [220,85, shape('M220 85q-20 -20 -18 0q2 14 18 0q20 -20 18 0q-2 14 -18 0','#ee6f9f'), ''],
        [105,178, heart(105,178,'#ee6f6f'), '']
      ] },
    { back: box(0,0,300,200,'#fdeaf4')+box(0,150,300,50,'#d9b48f'),
      things: [
        [55,45, box(30,20,50,50,'#8fc7ff',6)+dot(55,45,10,'#ffd54a'), box(30,20,50,50,'#8fc7ff',6)+dot(55,45,10,'#fff')],
        [150,40, heart(150,40,'#ee6f9f'), heart(150,40,'#8fd18a')],
        [245,45, dot(245,45,22,'#fff')+'<path d="M245 32V45H256" stroke="#624c74" stroke-width="4" fill="none"/>', dot(245,45,22,'#8fd18a')+'<path d="M245 32V45H232" stroke="#624c74" stroke-width="4" fill="none"/>'],
        [60,140, box(20,130,95,35,'#b58be8',8)+box(20,110,14,55,'#8f6fc4',4), box(20,130,95,35,'#6fb7ee',8)+box(20,110,14,55,'#8f6fc4',4)],
        [110,108, dot(100,112,13,'#c98f5e')+dot(92,101,6,'#c98f5e')+dot(108,101,6,'#c98f5e'), ''],
        [185,130, box(182,130,6,45,'#a9745a')+shape('M168 132L177 108H193L202 132Z','#ffd76b'), box(182,130,6,45,'#a9745a')+dot(185,120,15,'#ffd76b')],
        [252,130, box(230,105,45,65,'#f6c9df',6)+dot(252,125,5,'#624c74')+dot(252,148,5,'#624c74'), box(230,105,45,65,'#f6c9df',6)+dot(252,125,5,'#624c74')],
        [150,180, '<ellipse cx="150" cy="180" rx="35" ry="13" fill="#8fd18a"/>', '<ellipse cx="150" cy="180" rx="35" ry="13" fill="#ff936d"/>'],
        [215,185, dot(215,184,11,'#ee6f6f'), '']
      ] },
    { back: box(0,0,300,200,'#e4f6ff')+box(0,120,300,80,'#b9e6b0'),
      things: [
        [40,35, dot(40,35,22,'#ffd54a'), dot(40,35,13,'#ffd54a')],
        [130,40, '<ellipse cx="130" cy="40" rx="32" ry="14" fill="#fff"/>', ''],
        [230,45, shape('M230 20L250 45L230 70L210 45Z','#ee6f9f'), shape('M230 20L250 45L230 70L210 45Z','#8fd18a')],
        [70,105, box(66,110,8,45,'#a9745a')+dot(70,100,26,'#6fc47a'), box(66,110,8,45,'#a9745a')+shape('M44 125L70 72L96 125Z','#6fc47a')],
        [150,150, '<ellipse cx="150" cy="152" rx="40" ry="20" fill="#8fc7ff"/>'+dot(150,148,9,'#ffd54a'), '<ellipse cx="150" cy="152" rx="40" ry="20" fill="#8fc7ff"/>'],
        [235,130, box(212,120,46,35,'#f3c6dd')+shape('M205 120L235 95L265 120Z','#b58be8'), box(212,120,46,35,'#f3c6dd')+shape('M205 120L235 95L265 120Z','#ee6f6f')],
        [40,175, bloom(40,175,'#ff8fb5'), bloom(40,175,'#b58be8')],
        [100,180, bloom(100,180,'#fff'), ''],
        [205,180, dot(205,182,10,'#ee6f6f')+dot(205,171,6,'#624c74'), ''],
        [270,178, bloom(270,178,'#ff936d'), '']
      ] }
  ];
  function spot(b, api) {
    clear(b);
    var total=api.lv<2?3:api.lv<5?4:5, scene=SCENES[api.lv%SCENES.length];
    var pick=shuffle(scene.things.slice()).slice(0,total), found=[], done=false;
    var w=Math.floor(Math.min((b.clientWidth-60)/2,(b.clientHeight-30)*1.5)), top=(b.clientHeight-w/1.5)/2;
    var views=[false,true].map(function(changed,side){
      var d=el('div','position:absolute;left:'+(b.clientWidth/2+(side?8:-w-18))+'px;top:'+(top-5)+'px;width:'+w+'px;border:5px solid #fff;border-radius:18px;overflow:hidden;touch-action:none',b,'cg-view');
      d.innerHTML='<svg viewBox="0 0 300 200" style="display:block;width:100%">'+scene.back+scene.things.map(function(t){return changed&&pick.indexOf(t)>=0?t[3]:t[2];}).join('')+'</svg>';
      d.addEventListener('pointerdown',function(e){
        if(done||!e.isPrimary)return;
        var r=d.firstChild.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*300,y=(e.clientY-r.top)/r.height*200;
        var near=function(t){return Math.hypot(t[0]-x,t[1]-y)<25;}, hit=pick.find(near);
        if(!hit){api.again();return;}
        if(found.indexOf(hit)>=0)return;
        found.push(hit);api.ping();api.hint(found.length+'/'+total);
        views.forEach(function(v){v.firstChild.insertAdjacentHTML('beforeend','<circle cx="'+hit[0]+'" cy="'+hit[1]+'" r="23" fill="none" stroke="#ed3f8f" stroke-width="5"/>');});
        if(found.length===total){done=true;api.win();}
      });
      return d;
    });
    views[1].dataset.diffs=pick.map(function(t){return t[0]+','+t[1];}).join(' ');
    api.hint('0/'+total);
  }

  function tune(b, api) {
    clear(b);
    var f=frame(b), names=['kitten','bunny','puppy','pony'], colors=['#f6c9df','#dfd4fa','#c9eaff','#c8f0dd'], notes=[261.6,329.6,392,523.3];
    var round=0, seq=[], input=0, busy=false, active=null;
    var size=Math.max(80,Math.min(260,Math.floor(Math.min((f.w-100)/4,(f.h-150)/2)))), gap=20, total=size*4+gap*3, left=(f.w-total)/2, top=(f.h-size)/2;
    var pads=[];
    function tone(i){
      var p=pads[i];b.dataset.played=(b.dataset.played||'')+i;p.classList.add('cg-lit');setTimeout(function(){p.classList.remove('cg-lit');},300);
      if(api.sound()){try{var C=window.AudioContext||window.webkitAudioContext, ctx=tone.ctx||(tone.ctx=new C()), o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=notes[i];g.gain.value=.12;o.connect(g);g.connect(ctx.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.28);o.stop(ctx.currentTime+.3);}catch(_){}}
    }
    function length(){return 2+Math.min(3,Math.floor(api.lv/2))+(round===2?1:0);}
    function playback(){
      if(!api.alive())return; busy=true;input=0;b.dataset.ready='';b.dataset.seq=seq.join('');api.music(false);
      var i=0;function step(){if(!api.alive())return;if(i>=seq.length){busy=false;b.dataset.ready='1';return;}tone(seq[i++]);setTimeout(step,650);} step();
    }
    function schedule(){busy=true;b.dataset.ready='';setTimeout(function(){if(!api.alive())return;playback();},2600);}
    function begin(){seq=[];for(var i=0;i<length();i++)seq.push(Math.floor(Math.random()*4));schedule();}
    for(var j=0;j<4;j++){
      var p=el('div','position:absolute;left:'+(left+j*(size+gap))+'px;top:'+top+'px;width:'+size+'px;height:'+size+'px;background:'+colors[j]+';display:flex;align-items:center;justify-content:center;touch-action:none',b,'cg-tile cg-pad');
      p.innerHTML=api.icon(names[j]);pads.push(p);
      (function(k,node){bindOne(node,function(){if(busy||!api.alive())return;tone(k);node.dataset.hit=1;if(k!==seq[input]){api.again();schedule();return;}input++;if(input===seq.length){round++;api.hint(round+'/3');if(round>=3){busy=true;api.music(true);api.win();}else{begin();}}});})(j,p);
    }
    var replay=el('div','position:absolute;left:'+(f.w-105)+'px;top:20px;width:85px;height:85px;background:#ffd76b;display:flex;align-items:center;justify-content:center;font-size:50px',b,'cg-tile');
    replay.textContent='👂';bindOne(replay,function(){if(!busy)schedule();});
    api.hint('0/3');begin();
  }

  window.CastleGames = { maze: maze, sudoku: sudoku, odd: odd, colour: colour, tune: tune, spot: spot };
})();
