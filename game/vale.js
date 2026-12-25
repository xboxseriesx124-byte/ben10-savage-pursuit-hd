// Waterfall valley. Background plates are painted once at the renderer's
// chosen resolution. Coordinates, plant placement and waterfall phases are
// independent of pixel density and of the order in which plates are built.
window.ValeScene=(()=>{
  'use strict';
  const {PI,sin,cos,max,min,abs}=Math, TAU=2*PI, contours=new Map();
  const day = {
    sky:['#168dcc','#54c6da','#ffe994','#ffeac1'],
    cloud:'#fffad3',cloudLow:'#ffdf90',cloudBase:'#ffe9a9',
    sun:'#fffbe7',halo:'#fff86d',mist:'#b1f5d9',pool:'#63c8c5',
    far:['#65c5bd','#78daba','#b1ecc6','#cfefbc'],
    ridge:['#399cad','#4bbaa3','#76d891','#c2ec8b'],
    wall:['#246f83','#298983','#43ad82','#8bd675'],
    tree:['#175660','#216b67','#27835f','#55af55','#9eda4c'],
    rock:['#0e4c58','#256063','#457766','#81935f','#bdba58'],
    wood:['#0c2937','#133e43','#325342','#676842','#a18d43','#ddc156'],
    green:['#062f36','#0d4b42','#176449','#39823c','#78aa2a','#b1d52e','#edfa73'],
    flower:['#9b3223','#ff6332','#ffbc3b'],water:['#0da5b0','#40d9d6','#a0faf1','#e3ffed'],
    shaft:'#fff29a'
  };
  const dusk={
    sky:['#71419b','#fb726e','#ffb443','#ffdb7c'],
    cloud:'#fff0a8',cloudLow:'#eb7569',cloudBase:'#ffba67',
    sun:'#fff9c2',halo:'#ffd34c',mist:'#ffbb93',pool:'#bb7894',
    far:['#c47790','#df8294','#ffa97d','#ffbd71'],
    ridge:['#92568b','#b56588','#e27b80','#ffd065'],
    wall:['#5d487f','#765888','#ac687e','#f4a457'],
    tree:['#363968','#494c67','#67556a','#b07355','#e9ac4d'],
    rock:['#282d53','#493e61','#6a4c66','#975f53','#da8f40'],
    wood:['#201c37','#322847','#4f3850','#854645','#bc673d','#f8a146'],
    green:['#161e3a','#222e44','#334747','#4e6541','#8a832d','#e2a626','#ffda66'],
    flower:['#b2294c','#fb4551','#ffad3d'],water:['#546a9d','#75a7bc','#ffd3b1','#ffedb8'],
    shaft:'#ffcf5d'
  };
  let c,p,seed,arena,evening;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function rng(a,b){return a+(b-a)*rand();}
  function pose(x=0,y=0,a=0,sx=1,sy=1){
    c.save();c.translate(x,y);if(a)c.rotate(a);if(sx!==1||sy!==1)c.scale(sx,sy);
  }
  function end(){c.restore();}
  function gradient(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
  }
  function glow(x,y,r,color,amount=1){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.42,color+'69');g.addColorStop(1,color+'00');
    const a=c.globalAlpha;c.globalAlpha*=amount;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=a;
  }
  function path(d,fill,edge,w=1.4){
    let shape=contours.get(d);
    if(!shape){shape=new Path2D(d);contours.set(d,shape);}
    if(fill){c.fillStyle=fill;c.fill(shape);}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(shape);}
  }
  function line(d,color,w){path(d,null,color,w);}
  function shape(color,...values){
    c.beginPath();c.moveTo(values[0],values[1]);for(let i=2;i<values.length;i+=2)c.lineTo(values[i],values[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function dot(x,y,r,h,color){
    c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);c.fillStyle=color;c.fill();
  }
  function veil(x,y,w,h,...colors) {
    c.fillStyle=gradient(x,y,x,y+h,...colors);c.fillRect(x,y,w,h);
  }
  function cloud(x,y,r,s){
    pose(x,y,0,r,s);
    path('M-104 5L-61 0Q-57 -7 -44 -7Q-38 -19 -24 -16Q-14 -31 4 -26Q23 -44 42 -29Q52 -22 54 -9L64 -11L73 -6L90 -5L121 2L61 3L42 7L-32 5Z',p.cloud);
    path('M-76 5L-57 2L-38 0Q-35 -10 -22 -9L-16 -6Q-7 -21 6 -13Q19 -32 32 -21L35 -14Q50 -17 57 -7L80 -3L94 2L51 4L29 8L-16 6Z',p.cloudBase);
    path('M-58 4L-25 2Q-16 -2 -4 -1Q4 -13 17 -7L24 -4L42 -5L51 -1L81 3L38 6L-8 5Z',p.cloudLow);
    path('M-35 9H5L-13 11Z M48 9L95 7L81 10Z M-101 0L-73 -3L-80 -1Z',p.cloud);end();
  }
  // Broad canopies built in three cel values. The angular fringe catches the sun.
  function crown(x,y,r,h,tones,detail=0) {
    const a=tones[0],b=tones[1],d=tones[2],e=tones[3];
    pose(x,y,0,r/52,h/30);
    path('M-53 5L-45 -4L-46 -9L-35 -11L-32 -17L-23 -19L-20 -25L-12 -24L-4 -31L10 -29L13 -26L21 -26L30 -18L37 -18L39 -12L47 -10L45 -4L54 3L47 8L42 5L37 11L21 9L13 15L5 10L-7 14L-13 10L-22 12L-32 6L-41 10L-42 5Z',a);
    path('M-50 3L-41 -5L-42 -8L-27 -14L-21 -23L-10 -22L-4 -30L9 -29L15 -23L22 -25L28 -18L37 -16L37 -9L45 -8L42 -5L50 0L42 -1L39 4L26 1L16 7L14 0L2 4L-1 -2L-11 4L-21 0L-22 5L-29 -1L-40 2L-39 -1Z',b);
    path('M-42 -8L-32 -14L-22 -18L-21 -24L-11 -23L-4 -31L8 -29L14 -25L22 -24L29 -18L37 -16L34 -10L24 -13L28 -7L16 -11L10 -5L3 -9L-8 -4L-8 -10L-20 -7L-17 -13L-32 -8L-30 -12Z',d);
    path('M-28 -16L-21 -23L-11 -23L-4 -31L8 -29L14 -25L21 -25L30 -17L24 -20L20 -16L16 -21L10 -17L11 -22L3 -21L-3 -16L-4 -22L-12 -17L-12 -20Z',e);
    if(detail){
      for(let i=0;i<15;i++){
        const xx=rng(-44,43),yy=-20+abs(xx)*.32+rng(-3,8);
        shape(i%3?d:e,xx-5,yy+2,xx-1,yy-3,xx+3,yy-1,xx+9,yy-2,xx+1,yy+3,xx,yy);
      }
    }
    end();
  }
  function parasol(x,y,h,r,pal,detail=0){
    pose(x,y,0,1,h/93);
    path('M-11 3L-6 -22L-7 -64L-26 -78L-38 -93L-19 -81L-4 -72L-6 -89L0 -102L5 -90L2 -71L24 -83L35 -98L33 -81L9 -62L4 -49L6 -12L13 2Z',pal[0]);
    path('M2 -4L3 -46L8 -63L29 -83L12 -63L5 -44L6 -18L11 2Z',pal[1]);end();
    crown(x-r*.45,y-h*.88,r*.58,r*.27,pal,detail);
    crown(x+r*.49,y-h*.94,r*.51,r*.22,pal,detail);
    crown(x,y-h,r*.8,r*.36,pal,detail);
  }
  function crag(x,y,r,h,pal) {
    pose(x,y,0,r/50,h/170);
    path('M-74 175L-67 106L-45 88L-42 44L-32 27L-21 21L-18 6L-3 -3L20 2L22 13L31 22L34 53L42 68L49 115L65 129L73 175Z',pal[0]);
    path('M-67 113L-46 91L-44 44L-32 27L-19 18L-16 8L-2 -2L14 6L5 18L7 48L-4 65L-2 83L-15 112L-18 152L-45 175H-68Z',pal[1]);
    path('M-41 45L-28 32L-28 53L-18 23L-12 20L-21 65L-13 52L-19 89L-30 96L-34 122L-46 128L-39 93L-51 98L-47 76L-42 84Z M-13 20L-6 5L5 6L-2 32L-11 47Z',pal[2]);
    path('M-33 29L-20 20L-16 9L-3 -1L6 1L0 6L-8 7L-15 23L-22 26L-26 42Z M-49 90L-40 68L-38 80L-28 61L-37 86Z',pal[3]);
    path('M11 11L17 16L23 63L17 51L20 82L12 65L15 41L8 44Z M26 60L32 64L40 96L30 86L29 114L19 138L25 96Z',pal[1]);
    end();
    crown(x,y+1,r*.66,r*.41,pal);
    crown(x-r*.43,y+h*.16,r*.53,r*.28,pal);
    crown(x+r*.64,y+h*.36,r*.38,r*.24,pal);
  }
  // The distant cone is quiet on the way in. At dusk the broken upper
  // rim catches the last light, with a pair of incandescent lava trails.
  function volcano(){
    pose(188,138);
    path('M-12 9Q-29 -7 -19 -16Q-48 -23 -29 -44Q-42 -65 -17 -71Q-18 -101 16 -90Q32 -110 52 -93Q85 -108 97 -84Q139 -90 146 -65Q91 -67 71 -56Q86 -38 55 -32L43 -33Q53 -16 21 -9L14 5Z',
      gradient(0,-99,0,11,'#6b466782','#90516fe6','#f99c63'));
    path('M-21 -16Q-40 -29 -25 -39Q-30 -56 -13 -57Q-1 -73 16 -59Q32 -74 42 -57L62 -56Q44 -50 40 -38Q25 -42 18 -30Q-6 -36 -5 -24L5 -7Z','#d3696f');
    path('M-23 -36Q-30 -49 -13 -50Q-7 -60 5 -56L0 -51Q-15 -53 -13 -46Z M9 -16Q8 -26 31 -26L40 -31Q40 -23 26 -21L15 -16Z','#ffab66');
    glow(0,8,69,'#ffb543',.7);
    path('M-151 145L-123 114L-94 99L-75 73L-53 62L-39 41L-18 2L-9 -1L2 4L12 1L22 4L38 33L50 41L62 66L85 76L99 99L145 144L173 195H-154Z','#875384');
    path('M-140 140L-70 90L-43 73L-48 95L-32 75L-17 47L-21 52L-3 8L9 19L-2 4L-18 2L-40 42L-54 60L-75 74L-96 99Z','#c06887');
    path('M-24 28L-14 2L-8 2L-31 58L-30 44L-57 81L-55 71L-72 82L-50 58Z M12 3L23 5L35 31L46 42L65 75L44 58L44 51L26 33L28 45Z','#f08d71');
    path('M-30 24L-17 1L-9 -1L3 4L18 1L28 15L13 7L7 12L1 9L-6 17L-13 5Z M-19 23L-33 52L-34 47L-50 64L-33 40Z','#ffd869');
    path('M5 6L14 19L15 31L30 55L29 62L53 93L29 69L23 54L10 33L11 21L3 11L-3 27L-12 34L-19 64L-39 87L-23 62L-16 33L-7 24L-2 6Z','#ffac50');
    line('M-19 4L-10 1L0 5L16 2L21 5M12 24L13 30L23 45M-6 25L-14 33L-18 48','#fff3a4',1.7);
    end();
  }
  function distant() {
    const sky=p.sky,off=arena?0:78;
    veil(0,0,600,520,sky[0],sky[1],sky[2],sky[3]);
    const sx=arena?313:evening?426:345,sy=off+(evening?149:83);
    glow(sx,sy,207,p.halo,.9);glow(sx,sy,102,p.sun,.84);
    dot(sx,sy,evening?36:25,evening?36:25,p.sun);
    cloud(49,off+37,1.36,.94);cloud(167,off+62,.77,.56);cloud(409,off+33,.45,.37);cloud(529,off+82,1.31,1.12);
    cloud(224,off+109,.88,.67);cloud(533,off+124,.69,.53);cloud(-8,off+134,.92,.71);
    // Karst escarpments recede towards the central source of light.
    for(const [x,y,r] of [[-6,72,103],[136,135,61],[210,108,59],[266,160,59],[359,152,53],[425,107,61],[471,141,58],[577,98,92]]){
      crag(x,y+off,r,268,p.far);
    }
    if(evening)volcano();
    veil(0,off+89,600,260,p.mist+'00',p.mist+'96',p.mist);
    for(const [x,y,r] of [[7,81,110],[134,178,79],[179,188,69],[390,197,60],[523,112,82],[609,77,73]]){
      crag(x,y+off,r,273,p.ridge);
    }
    for(let i=0;i<21;i++) {
      const x=i*33-26,y=off+271-abs(x-300)*.14+rng(-4,18);
      parasol(x,y,rng(31,77),rng(20,49),p.ridge);
    }
    for(let i=0;i<20;i++)crown(i*35-42,off+273+rng(-4,10),rng(56,84),rng(19,43),p.ridge);
    veil(0,off+129,600,395,p.mist+'00',p.mist+'da',p.mist,p.pool);
    glow(315,off+215,148,p.sun,.34);
    for(let j=0;j<6;j++) {
      pose(277+10*j,off+107-9*sin(j*.8),-.09+j*.065,.42+j*.056,.49);
      path('M-9 -3Q-4 -5 0 0Q4 -4 8 -2Q4 -2 0 3Q-3 -1 -9 -3Z',p.wall[0]);end();
    }
  }
  // Coordinates are shared by the baked falls and the animated ribbons.
  const falls={
    1:[[178,304,42,167],[228,322,13,136],[552,347,21,121],[844,259,53,181],[906,268,15,182],[1123,354,16,125]],
    2:[[168,207,23,90],[311,174,44,125],[348,175,10,111],[464,228,17,82]],
    3:[[127,322,25,112],[408,252,37,150],[735,285,31,144],[896,332,29,116],[1149,230,51,187]]
  };
  function waterfall(x,y,w,h) {
    pose(x,y,0,w/40,h/140);
    const z=p.water;
    path('M-25 3Q-22 -2 -15 -4L20 -3L26 10L22 20L24 87L30 137L-32 137L-22 92L-21 30Z',
      gradient(-22,0,22,0,z[0],z[1],z[2],z[1],z[0]));
    path('M-24 4L-13 -1L4 -1L-3 7L-7 54L-8 26L-12 67L-14 15L-18 27L-19 9Z M11 4L21 -2L19 31L17 19L13 61L14 14Z',z[2]);
    path('M-23 4L-13 -3H19L21 2L11 1L5 7L2 27L2 7L-3 3L-12 5L-17 14L-17 7Z M-17 38L-15 54L-17 116L-20 123Z M10 16L12 65L10 106L8 101Z',z[3]);
    path('M-24 112L-12 127L-8 106L-4 117L5 96L6 122L17 102L23 121L26 116L34 142H-29Z',gradient(0,107,0,142,z[2]+'33',z[3]));
    end();
    for(let i=0;i<9;i++){
      const r=rng(.15,.51)*w;
      dot(x+rng(-.87,.87)*w,y+h-rng(1,9),r,r*.74,z[2]+'bd');
    }
    glow(x,y+h,w*1.8,p.mist,.88);
  }
  function shelf(x,y,r,h) {
    const k=p.rock;
    pose(x,y,0,r/144,h/162);
    path('M-150 11L-124 -6L-84 -11L-68 -29L-17 -38L14 -24L43 -24L62 -2L119 -3L144 13L126 49L124 99L105 107L105 167L-161 167Z',k[0]);
    path('M-145 12L-121 2L-99 8L-86 24L-82 66L-62 52L-44 54L-35 24L-7 14L21 55L48 65L64 58L78 37L111 29L135 14L123 55L112 80L112 105L99 107L68 166H-141Z',k[1]);
    path('M-28 20L-11 10L20 26L23 51L9 47L14 83L-6 73L-7 50L-20 63L-14 106L-35 89L-35 56Z M89 46L108 25L109 47L97 57L91 87L78 79Z M-143 16L-100 17L-88 38L-93 67L-105 43L-117 46L-127 102L-136 55Z',k[2]);
    path('M-21 25L-6 19L12 30L4 33L-6 26L-16 32L-29 57Z M89 40L106 29L95 49L87 51L81 65Z M-116 19L-97 22L-94 33L-109 26L-121 27Z',k[3]);
    end();
    for(let i=0;i<8;i++) {
      const xx=x+r*(i/3.7-1),yy=y-h*.144*max(0,1-abs(i-3.27)*.41);
      crown(xx,yy,rng(.29,.42)*r,rng(10,23),p.wall,1);
    }
    for(let j=0;j<4;j++)crown(x+r*rng(-.96,.85),y+h*rng(.23,.58),r*rng(.19,.33),rng(10,19),p.tree);
  }
  function midTree(x,y,r,h,turn) {
    const a=p.tree;
    pose(x,y,turn,r/40,h/260);
    path('M-28 29Q-3 -34 -12 -136L-42 -176L-63 -212L-48 -206L-31 -177L-9 -164L-7 -216L-28 -241L-15 -241L0 -220L16 -252L6 -199L10 -175L42 -198L61 -231L49 -193L11 -154L7 -107L14 -23L38 28Z',a[0]);
    path('M-10 0L-3 -57L-6 -144L-41 -179L-17 -162L-3 -143L-1 -167L-4 -211L2 -218L-1 -196L6 -164L31 -183L6 -152L2 -137L6 -89L4 -73L8 -28L17 -6Z',a[1]);
    path('M8 -58L2 -115L5 -151L27 -177L10 -153L7 -109Z M-3 -152L-5 -181L-2 -189L1 -180Z',a[2]);
    line('M-36 -178Q-19 -111 2 -130Q17 -112 44 -190',a[0],2.75);
    line('M-35 -175Q-8 -85 42 -182',a[0],1.3);
    for(const d of [[-51,-205,52,17],[-17,-231,66,20],[46,-222,62,22],[18,-245,69,27],[-52,-170,38,16],[30,-167,34,13]])crown(...d,a,1);
    end();
  }
  function bridge(x,y,k,fallen=false){
    pose(x,y,0,k,k);
    const d=p.wall[0], lit=p.wall[2];
    // The two cables share the same sag as the hand-cut planks.
    for(const side of [-1,1]){
      pose(0,0,0,side,1);
      const last=fallen?110:0;
      for(let i=1;i<=18;i++){
        const u=(i-1)*8.5;
        if(u<last)continue;
        const angle=-.0031*u;
        pose(u,38-.00155*u*u,angle);
        shape(d,-.25,0,8,0,7,3.2,-.25,3.9);
        shape(lit,-.25,0,8,0,7,.92,-.25,1.3);
        if(i%3===0){
          line('M0 2L-.6 -16',d,1.25);
          if(i===15)line('M-2 2Q5 30 12 46L9 47L12 58',d,1.05);
        }
        end();
      }
      if(fallen){
        line('M111 19Q87 43 84 83L77 110M118 3Q125 78 88 86',d,1.8);
        for(let i=0;i<5;i++)shape(d,107-i*5,29+i*12,114-i*5,33+i*12,112-i*5,37+i*12,104-i*5,32+i*12);
      }else{
        line('M0 40Q76 40 153 3M0 23Q76 23 153 -14',d,1.6);
        line('M0 25Q76 25 153 -12',lit,.7);
      }
      line('M148 11L147 -21M152 10L151 -20',d,2.4);
      end();
    }
    end();
  }
  // Weathered, moss-covered jaguars watch the arena. All faces are baked
  // into the middle plane so the playable ledges stay in front of them.
  function guardian(x,y,k){
    pose(x,y,0,k,Math.abs(k));
    const [shadow,dark,stone,warm,edge]=evening?['#36355c','#514264','#815874','#b46f56','#ffb34b']:['#194f58','#235e60','#39796b','#7f9a64','#b6be59'];
    path('M-46 7L-43 -59L-31 -81L-30 -128L-42 -147L-33 -160L-7 -146L22 -147L30 -134L26 -107L35 -95L31 -74L15 -68L16 -56L38 -47L43 12Z',stone,shadow,2.5);
    path('M-46 7L-43 -58L-31 -75L-31 -127L-41 -146L-33 -157L-18 -141L-17 -92L-4 -66L-8 -31L-18 -26L-13 9Z',dark);
    path('M-37 -146L-31 -151L-20 -139L-28 -135ZM-26 -126L18 -135L32 -120L23 -106L8 -100L-11 -104L-24 -114Z',shadow);
    path('M-28 -134L16 -147L29 -133L36 -123L23 -121L11 -125L-17 -118Z',warm,shadow,2);
    path('M-7 -114L19 -120L13 -110L6 -108Z M11 -125L23 -137L29 -132L26 -129Z','#ecce6f');
    path('M-25 -104L-12 -96L-3 -81L9 -73L8 -60L-17 -68Z',stone,shadow,2);
    path('M-7 -99L15 -104L21 -112L40 -103L40 -90L31 -85L0 -89Z',warm,shadow,2);
    path('M11 -104L23 -110L41 -104L35 -97L19 -97Z M-5 -90L33 -87L26 -75L5 -76Z',dark,shadow,1.5);
    path('M9 -88L15 -87L12 -75ZM30 -87L34 -86L28 -79Z',edge);
    path('M-38 -57L-4 -52L21 -58L33 -52L25 -41L-3 -38L-41 -45Z',warm,shadow,2);
    path('M-37 -57L-3 -53L22 -58L26 -56L-3 -49L-32 -53Z',edge);
    line('M-29 -43L-21 -26L-26 -20L-12 -4M21 -44L14 -31L19 -25L12 -18M-23 -129L-15 -122L-20 -107',dark,2);
    path('M-15 -48L-4 -60L9 -47L-4 -31Z',dark,shadow,1.8);
    path('M-9 -48L-4 -54L2 -47L-4 -39Z',edge);
    crown(-12,-148,26,12,p.tree,1);crown(-34,-139,20,9,p.wall,1);
    creeper(-29,-144,47,.7);creeper(-19,-146,26,.6,true);
    crown(-21,-15,35,17,p.tree,1);crown(27,-9,26,11,p.wall);
    end();
  }
  function mid(mode) {
    const oy=arena?0:133;
    if(!arena){
      bridge(285,269,.97,evening);
      bridge(907,269,.86,!evening);
    }
    const trees=arena?
      [[25,317,61,303,-.07],[116,303,44,192,.06],[477,302,40,201,-.06],[545,334,62,312,.06]]:
      [[-12,326,49,282,-.06],[99,276,37,205,.08],[421,331,51,274,.17],[496,294,49,213,-.06],
       [738,312,41,247,-.15],[996,285,37,223,.05],[1070,363,65,329,.07]];
    for(const [x,y,r,h,a] of trees)midTree(x,y+oy,r,h,a);
    if(arena){
      parasol(313,179,43,52,p.ridge,1);
      parasol(363,183,39,28,p.ridge);
      shelf(303,175,78,121);
      shelf(83,209,98,123);shelf(560,226,119,128);
    }else{
      for(const [x,y,w,h] of falls[mode]) {
        parasol(x-25,y-12,48,44,p.wall,1);
        shelf(x-27,y+2,w>22?100:68,h+20);
      }
    }
    for(const f of falls[mode])waterfall(...f);
    if(arena){guardian(91,298,.98);guardian(509,298,-.98);}
    else guardian(evening?493:1041,448,evening?-1.32:1.23);
    for(let i=0;i<23;i++){
      const x=i*52+7,y=oy+308-abs(152-(x%305))*.11+rng(7,24);
      crown(x,y,rng(43,66),rng(17,40),p.wall,1);
      shape(p.wall[0],x-54,y+4,x+47,y+3,x+64,y+153,x-57,y+173);
    }
    }
  function midLight(){
    const oy=arena?0:133;
    veil(0,oy+96,1200,210,p.mist+'00',p.mist+'24',p.mist+'dc');
    veil(0,oy+306,1200,174,p.mist+'dc',p.pool+'e2',p.tree[0]);
  }
  function lowerGrove(){
    const oy=arena?0:133;
    const g=p.green;
    for(let i=0;i<18;i++){
      const x=i*66.67+4,y=oy+356+17*sin(i*1.17)+rng(2,17);
      const r=rng(70,93),h=rng(29,52);
      shape(p.tree[0],x-r*.78,y+3,x+r*.72,y+1,x+r*.98,y+163,x-r*.92,y+150);
      crown(x,y,r,h,p.tree,1);
    }
    for(let i=0;i<23;i++){
      const x=i*52.14+5,y=oy+413+32*sin(i*1.68)+rng(2,24);
      shape(g[1],x-40,y+3,x+39,y+3,x+45,y+154,x-45,y+149);
      crown(x,y,rng(51,79),rng(20,47),[g[1],g[2],g[3],g[4]],1);
    }
  }
  // Broad leaves have cut-out edges and a single hard central vein.
  function leaf(x,y,angle,size,index=3,flip=1) {
    const a=p.green;
    pose(x,y,angle,size*flip,size);
    path('M0 0Q-7 -6 -8 -17L-4 -16L-9 -20L-7 -28L-4 -25L-6 -32Q-3 -41 6 -44Q9 -35 11 -31L8 -29L11 -29L11 -22L5 -17L10 -19L7 -10Z',a[index],a[0],1.3);
    path('M0 0L-1 -8L1 -21L6 -43L10 -31L7 -29L10 -28L10 -23L4 -16L9 -18L6 -11Z',a[index-1]);
    path('M-7 -22L-6 -28L-2 -23L-5 -31L-3 -35L3 -41L0 -31L-.4 -24L-3 -26L-2 -19Z',a[index+1]);
    line('M0 0Q-1 -16 4 -35',a[min(index+1,6)],1.36);end();
  }
  function fern(x,y,size,flip=1,warm=false) {
    pose(x,y,0,size*flip,size);
    for(const [ang,r,j] of [[-1.31,.86,2],[1.36,.85,2],[-1.03,1,3],[.97,1,3],[-.37,1.23,3],[.53,1.23,4],[-.87,.71,4],[.09,.75,5],[1.64,.68,3]]) {
      leaf(0,0,ang+rng(-.09,.09),r*rng(.94,1.13),j,ang<0?-1:1);
    }
    if(warm){
      for(let j=0;j<5;j++){
        pose(0,-5+j*1.3,-.47+j*.26,.76,.9+.17*sin(j));
        path('M0 0Q-7 -11 -4 -21L1 -16L-3 -27L2 -34L6 -22L2 -21L5 -17Z',p.flower[1],p.flower[0],1.43);
        path('M-1 -1L-3 -12L1 -11L2 -28L4 -23L1 -20L4 -17Z',p.flower[2]);end();
      }
    }
    end();
  }
  function creeper(x,y,length,scale=1,fresh=false) {
    const a=p.green;
    pose(x,y,0,scale,scale);
    length/=scale;
    const f=i=>3*sin(i*.053);
    c.beginPath();c.moveTo(0,0);
    for(let i=0;i<length;i+=4)c.lineTo(f(i),i);
    c.lineWidth=2.23;c.strokeStyle=a[1];c.stroke();
    for(let i=4;i<length;i+=rng(6,10)){
      const d=i%2>1?1:-1;
      pose(f(i),i,.08*d,d,1);
      path('M0 1L4 2L6 10L.78 6Z',a[fresh?4:3],a[1],.65);
      path('M1.16 2L4 3L5 8Z',a[fresh?6:4]);end();
    }end();
  }
  function bark(x,y,sx,sy){
    const b=p.wood,a=p.green;
    pose(x,y,0,sx,sy);
    line('M28 32C89 131 171 45 212 10',a[0],5.4);
    line('M76 65Q136 89 177 37',a[3],1.79);
    line('M37 36Q116 141 156 37',a[0],2.4);
    line('M42 7Q182 108 274 10',a[0],3.2);
    line('M76 51Q171 86 239 35',a[3],1.62);
    for(const [x0,y0,len,z] of [[68,43,121,.9],[101,70,42,.72],[116,44,45,.7],[142,39,84,.78],[155,40,42,.62],[196,32,61,.76],[226,22,42,.63]])creeper(x0,y0,len,z);
    // One unbroken silhouette runs from the buttress roots into the canopy.
    const trunk='M-101 329L-60 274L-22 181L-16 119L-39 64L-82 -9L-63 -59L-6 -106L29 -59L33 6Q56 28 99 7Q167 -31 214 -19Q267 -20 321 7L292 10L317 21Q263 8 216 19L189 32Q147 36 107 58L78 89Q45 120 46 175L59 229L91 286L115 367L69 331L28 279L58 339L12 311L-17 334Z';
    path(trunk,gradient(-22,90,58,135,b[0],b[1],b[2]),b[0],4.2);
    path('M-61 -24L-19 -19L-8 35L11 62L43 49L51 34L68 33L97 19L143 3L181 -4L230 -10L284 1Q217 1 158 19L70 54L36 95L27 134L20 102L7 163L22 243L12 219L1 248L-4 280L-48 326L-15 248L-25 255L-14 218L-5 120L-11 89L-5 84L-37 44Z',b[1]);
    path('M25 -14L22 21L54 34L87 24L53 48L17 80L-9 25L4 42L-4 -8Z M45 142L44 186L54 224L82 276L105 333L69 282L37 234L29 214L38 221L28 173L40 122Z M-11 177L-8 99L4 76L11 92L.6 119L5 107L-3 139Z',b[3]);
    path('M9 48L19 66L35 53L40 46L34 50L26 49L21 55Z M23 132L40 93L76 66L117 47L171 24L231 6L266 5L222 16L198 27L145 37L109 55L80 81L47 125L43 151L41 138L28 173Z',b[2]);
    path('M44 163L55 224L70 254L54 239L40 213L38 178Z M44 126L53 98L100 54L134 42L113 55L74 85Z M128 40L189 15L219 13L189 27L168 28L183 21Z',b[4]);
    path('M41 101L69 74L83 69L58 95L45 118Z M72 253L49 214L50 223L58 244Z M110 48L134 33L177 21L154 31Z',b[5]);
    line('M-8 23L1 58L11 69L13 87M19 108L34 83L56 67M11 112L16 131L13 185L22 203L27 237M34 245L55 277L93 301M9 249L-2 289L-31 316M70 43L115 26L135 13M143 15L208 2',b[0],2.5);
    line('M17 41L13 29L18 3M-2 123L7 101M-29 265L-6 228L-7 209M22 212L29 232M66 77L99 53M172 9L206 4',b[3],1.74);
    // Long segmented lianas bind the trunk to the high branches.
    line('M-51 237Q34 185 48 130Q64 65 174 23Q242 -10 323 15',a[0],7);
    line('M-51 235Q34 182 48 128Q64 64 174 22Q242 -10 323 14',a[3],3.7);
    line('M-41 229Q34 182 48 128Q57 101 79 79',a[4],1.43);
    line('M-13 83Q-7 167 42 201Q50 209 51 215M-8 67Q-6 140 29 179',a[0],4.44);
    line('M-13 83Q-7 167 42 201Q50 209 51 215',a[2],2.07);
    for(const [dx,dy,r,h] of [[11,22,57,19],[66,44,56,14],[142,16,74,22],[232,-4,106,24],[278,12,56,17],[26,196,33,12]]){
      crown(dx,dy,r,h,[a[0],a[1],a[2],a[3]],1);
      crown(dx+3,dy-h*.47,r*.83,h*.92,[a[2],a[3],a[4],a[5]],1);
    }
    for(const [dx,dy,r] of [[4,20,1.13],[61,36,.78],[136,12,.53],[212,-8,.58],[276,4,.74],[31,192,.77]])fern(dx,dy,r,rng(0,1)>.5?1:-1);
    for(const [dx,dy,len,r] of [[45,43,100,.85],[74,36,80,.88],[81,36,62,.59],[110,24,45,.78],[161,21,36,.8],[190,3,39,.8],[255,10,39,.6],[28,193,42,.9]])creeper(dx,dy,len,r,true);
    end();
  }
  function hedge(x,y,size,mirror,flower) {
    pose(x,y,0,size*mirror,size);
    const g=p.green;
    path('M-108 -13L-85 -55L-57 -72L-30 -109L-4 -119L30 -101L49 -66L65 -47L112 -22L117 10L146 35L136 56L151 120L214 226H-176Z',p.rock[0],g[0],2.44);
    path('M-85 -17L-59 -71L-31 -98L11 -106L38 -79L27 -67L7 -85L-5 -44L-27 -25Z M44 -55L61 -48L80 -27L41 -27Z',p.rock[2]);
    path('M-64 -66L-37 -96L-7 -106L28 -99L32 -83L5 -99L-14 -84L-29 -92Z M29 -68L9 -76L-4 -49L10 -67Z',p.rock[3]);
    for(const [a,b,r,h] of [[-27,-104,45,14],[28,-77,39,15],[4,-53,53,20],[55,-24,57,24],[96,-6,51,19],[-51,-14,89,30]]) {
      crown(a,b,r,h,[g[0],g[1],g[2],g[3]],1);
      crown(a+2,b-h*.32,r*.9,h*.73,[g[2],g[3],g[4],g[5]],1);
    }
    fern(-16,-97,.78,-1);
    fern(41,-62,.81,-1);
    fern(63,-22,.82,1,flower);
    fern(-6,-15,1.33);
    fern(101,-2,.51,-1);
    fern(122,12,.45,1);
    fern(87,-3,.75,-1,false);
    for(let i=0;i<4;i++){
      const x=103-i*61,y=21+sin(i*2.33)*11;
      crown(x,y,66,19,[g[0],g[1],g[2],g[3]],1);
      crown(x+28,y+41,58,37,[g[0],g[1],g[2],g[3]],1);
      fern(x+5,y+39,rng(.68,1.01),i%2?-1:1);
    }
    end();
  }
  function foreground() {
    if(arena) {
      bark(-17,16,.93,.95);bark(618,13,-.88,.935);
      hedge(-21,362,1.04,1,true);hedge(613,354,.99,-1,true);
    }else{
      bark(-24,145,.9,1.29);bark(687,157,-.94,1.21);bark(653,112,.76,1.43);
      hedge(-35,540,.93,1,true);hedge(662,557,.97,-1,false);
      hedge(728,541,.82,1,true);hedge(1176,578,.81,-1,true);
      for(let i=0;i<13;i++)crown(i*95+18,42+rng(4,48),rng(80,149),rng(40,102),p.tree,1);
      for(const i of [3,4,8,9])creeper(i*107,72,rng(78,149),.91);
    }
  }
  function tile(fn,mode) {
    if(arena){fn(mode);return;}
    const baseSeed=seed;
    for(let j=-1;j<2;j++){
      seed=baseSeed;pose(j*1200);fn(mode);end();
    }
  }
  function paint(ctx,layer,mode) {
    c=ctx;arena=mode===2;evening=mode===3;p=evening?dusk:day;
    seed=3107593+6337*layer+17*mode;
    c.save();c.lineCap='round';c.lineJoin='round';
    if(layer===0)distant();
    if(layer===1){tile(mid,mode);midLight();tile(lowerGrove,mode);}
    if(layer===2)tile(foreground,mode);
    c.restore();c=null;
  }
  function fx(ctx,t,mode,cam){
    c=ctx;p=mode===3?dusk:day;
    const [x,y]=cam[1]; c.save();
    // Vertical ripples are fixed in the same space as the midground falls.
    for(const [ox,oy,w,h] of falls[mode]){
      const xx=(ox-x+1320)%1200-120,yy=oy-y;
      if(xx<-w||xx-w>600||yy>400||yy+h<0)continue;
      if(mode!==2){const treeX=(xx+cam[2][0]+1200)%1200;if(treeX<48||treeX>1129||abs(treeX-667)<82)continue;}
      c.fillStyle=p.water[3];c.globalAlpha=.65;
      for(let j=0;j<9;j++) {
        const v=(t*(.69+.13*(j%5))+j*.392)%1;
        const dx=xx+w*(sin(j*5.12)*.43+.03*sin(t+j));
        c.fillRect(dx,yy+4+(h*.91)*v,.68+w*.021,h*.084*(1-v)+1.9);
        dot(xx+w*.96*cos(j*8.7)*(1+v*.32),yy+h-2-11*sin(v*PI),1.8-v,1.8-v,p.water[3]);
      }
    }
    // Tiny silhouettes flutter over the ravine. Leaves blow back against
    // the direction of the chase. Only transformed paths are animated.
    for(let i=0;i<(mode===3?9:4);i++){
      const b=t*(1.28+i*.03)+i*5.71;
      if(mode===3){
        pose((i*167+t*47-cam[2][0]*.5+1340)%670-37,34+(i*97+t*16)%319+sin(b)*17,b*.8,1,.48+.24*sin(b));
        c.globalAlpha=.78;
        path('M-6 0Q-2 -6 6 -1Q0 6 -6 0Z',i%3?'#c9663b':'#e9ae40');end();
      }else{
        const flap=.18+abs(sin(b*5.3))*.82;
        pose(91+i*127+35*cos(.4*b),188+58*sin(.73*b)+5*sin(b*3),.43*sin(b),flap,1);
        c.globalAlpha=.85;
        path('M0 1L-4 -3Q-6 0 -2 1L-3 3L0 2L3 3L2 1Q6 0 4 -3Z',i%2?'#fffcd2':'#ffad57','#305754',.68);end();
      }
    }
    const a=.12+.024*sin(t*1.09);
    c.globalCompositeOperation='screen';c.globalAlpha=1;
    const ox=(mode===2?356:375)+sin(t*.38)*7;
    const beam=gradient(0,0,0,344,p.shaft+'4d',p.shaft+'21',p.shaft+'00');
    shape(beam,ox-49,0,ox-36,0,ox-331,314,ox-376,334);
    shape(beam,ox-25,0,ox+33,0,ox-291,360,ox-374,350);
    shape(beam,ox+92,0,ox+117,0,ox-129,323,ox-186,349);
    shape(beam,ox+56,0,ox+60,0,ox-232,355,ox-241,350);
    c.globalAlpha=.17;glow(ox-30,120,217,p.shaft,.9);
    for(let i=0;i<34;i++){
      const b=t*.59+i*7.91, v=(i*.47639+t*.055)%1;
      c.globalAlpha=max(0,(.41+a+.34*sin(b*2.33))*sin(v*PI));
      const dx=((i*241.7+t*7+sin(b)*11-cam[2][0]*.41+1200)%648)-24;
      const dy=369-v*352+9*sin(i+t);
      dot(dx,dy,.57+i%4*.33,.75+i%3*.34,p.sun);
    }
    c.restore();c=null;
  }
  return {paint,fx};
})();
