// Flooded ruins and the crystal grotto. The two scrolling sheets are
// seamless: any object meeting a vertical edge is also drawn on the other side.
window.RuinasScene=(()=>{
  "use strict"
  const TAU=2*Math.PI, {cos,sin,PI}=Math
  let c,seed,dusk,sea,deep,fire,forest
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  function span(a,b){return a+rand()*(b-a)}
  function at(x,y,angle=0,sx=1,sy=1){c.save();c.translate(x,y);if(angle)c.rotate(angle);if(sx!==1||sy!==1)c.scale(sx,sy)}
  function end(){c.restore()}
  function paths(d){
    if(typeof d==='string')return new Path2D(d)
    if(!Array.isArray(d))return d
    const p=new Path2D()
    p.moveTo(d[0],d[1]);for(let i=2;i<d.length;i+=2)p.lineTo(d[i],d[i+1])
    return p
  }
  function fill(d,color,outline,w=1){
    const p=paths(d)
    if(color){p.closePath();c.fillStyle=color;c.fill(p)}
    if(outline){c.strokeStyle=outline;c.lineWidth=w;c.stroke(p)}
  }
  function line(d,color,w=1){fill(d,null,color,w)}
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function disc(x,y,r,b,color){const p=new Path2D();p.ellipse(x,y,r,b,0,0,TAU);fill(p,color)}
  function ramp(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  function fade(y,h,...colors){return ramp(c.createLinearGradient(0,y,0,h),colors)}
  function aura(x,y,r,col){
    const g=ramp(c.createRadialGradient(x,y,0,x,y,r),[col,col.slice(0,7)+'00'])
    box(x-r,y-r,r*2,r*2,g)
  }
  function repeat(x,y,r,fn){
    x=(x%1200+1200)%1200
    const start=seed
    for(let k=-1;k<=1;k++){
      const xx=x+k*1200
      if(xx+r<0||xx-r>1200)continue
      seed=start;at(xx,y);fn();end()
    }
  }
  function canopy(x,y,r,shade,top,light,detail=1){
    // Clusters of overlapping leaf masses give an irregular scalloped edge.
    at(x,y,0,r,r*.67)
    const strip=new Path2D()
    strip.moveTo(-1,0);strip.lineTo(-.76,-.48);strip.lineTo(-.2,-.86)
    strip.lineTo(.4,-.79);strip.lineTo(.81,-.33);strip.lineTo(1,.08)
    strip.lineTo(.65,.4);strip.lineTo(-.83,.34);fill(strip,shade)
    for(let i=-4;i<=4;i++){
      const u=i*.21,v=-Math.sqrt(1-u*u)*.63+span(-.12,.12),a=span(.18,.35)
      disc(u,v,a,a,shade)
      disc(u-.03,v-.08,a*.78,a*.69,top)
      if(detail){
        for(let j=0;j<4;j++){
          const b=span(-a*.69,a*.7),d=span(-a*1.13,-a*.62)
          fill([u+b-.06,v+d+.1,u+b,v+d,u+b+.08,v+d+.01,u+b+.03,v+d+.05],light)
        }
      }
    }
    end()
  }
  function cloud(x,y,s,base,edge){
    at(x,y,0,s,s)
    fill('M-79 12Q-69 5 -52 6Q-51 2 -43 3Q-37 -6 -20 -3Q-10 -19 9 -15Q23 -13 25 -6Q35 -9 41 -3L53 -2L62 4L88 8L58 12L72 14L-32 15L-23 13Z',base)
    fill('M-78 12L-53 8L-62 12L4 11L-3 14L61 11L73 14L-33 15L-24 13ZM3 18L69 17L36 20Z',edge)
    end()
  }
  function peaks(y,height,base,light,phase){
    const points=[]
    for(let x=-20;x<650;x+=17){
      const n=cos(x*.032+phase)*.22+cos(x*.049+phase)*.14
      const h=y-height*(.49+n+span(-.095,.11))
      points.push(x,h)
    }
    fill([...points,650,530,-20,530],base)
    for(let k=2;k<points.length-2;k+=2){
      const x=points[k],h=points[k+1]
      if(h<=points[k-1]){
        const sign=x<370?1:-1
        fill([x,h,x+sign*14,h+19,x+sign*9,h+18,x+sign*17,h+38,x+sign*5,h+26,x,h+7],light)
      }
    }
  }
  function obelisk(x,y,s,color){
    at(x,y,0,s,s)
    fill('M-14 0L-13 -40H-19V-49L-13 -50L-11 -57H-7L-2 -80H2L7 -57H11L13 -50L18 -49V-40H13L14 0Z',color)
    end()
  }
  function sunset(){
    box(0,0,600,520,fade(0,410,...(dusk?
      ['#1a2850','#62446d','#c65370','#ff934f','#ce8e88']:
      ['#643e6a','#e67562','#ffbc57','#ffe99a','#e2b66a'])))
    const x=360,y=dusk?250:202
    aura(x,y,188,dusk?'#ff743dc7':'#ffdc5adb')
    aura(x,y,95,dusk?'#ffac5aff':'#fffcafee')
    disc(x,y,44,44,dusk?'#ffda78':'#fffaca')
    disc(x,y,40,40,dusk?'#ffe7a0':'#fffddd')
    if(dusk)for(let j=0;j<80;j++)disc(span(0,600),span(0,127),rand()*.88,.7,'#ffefcd99')
    for(const v of [[-4,59,1.6],[225,31,.8],[445,74,1.3],[590,90,1.8],[39,135,1.7],[181,145,1.13],[271,178,.53],[509,159,1.3],[486,201,1.1],[96,196,.66]]){
      cloud(...v,dusk?'#79396091':'#e6695687',dusk?'#ff9d6788':'#ffe98aa1')
    }
    for(let i=0;i<30;i++){
      const x0=span(-50,610),y0=span(59,243),length=span(20,112)
      fill([x0,y0,x0+length,y0-2,x0+length*.66,y0+1.5],dusk?'#ffa55b75':'#fff6b783')
    }
    // Broken mountain silhouettes, ending in a high ruined viaduct.
    peaks(342,172,dusk?'#b05d75':'#e6915f',dusk?'#e57b71':'#f9bb6f',2.11)
    const color=dusk?'#815170':'#be7a5d'
    for(let i=0;i<7;i++){
      at(342+i*43,250)
      fill('M0 67V0H44V67H39V26Q22 2 6 26V67Z',color)
      box(-1,-3,46,5,color)
      end()
    }
    for(const [x0,y0,s] of [[79,255,1.13],[111,267,.82],[418,250,.86],[522,256,1.05],[555,252,.63]])obelisk(x0,y0,s,color)
    // Long buttresses reach behind the rising skyline of the nearer ridge.
    for(const [x0,y0,s] of [[79,255,1.13],[111,267,.82],[418,250,.86],[522,256,1.05],[555,252,.63]]){
      at(x0,y0,0,s,s)
      fill("M-13 -2H13L16 2V9L21 13L19 22L26 28V114H-26V28L-19 22L-21 13L-16 9V2Z",color)
      fill("M-16 0V7H-13V0M8 -19H10V-39H8Z",dusk?'#ac5d76':'#e69e6a')
      for(let k=-1;k<=1;k++)box(6*k-1.5,-31,3,7,dusk?'#5a4565':'#996059')
      end()
    }
    peaks(365,141,dusk?'#604866':'#9c7260',dusk?'#a45b70':'#d69261',-.82)
    for(let i=0;i<45;i++){
      const x0=i*14,y0=307+sin(x0*.022)*13
      canopy(x0,y0,span(15,34),dusk?'#4f435f':'#79665a',dusk?'#6d4b64':'#ad7a58','#f8bd7488',0)
    }
    box(0,239,600,126,fade(239,365,dusk?'#ff946800':'#ffe5a400',dusk?'#ffa06691':'#ffeaa0c5'))
    box(0,365,600,155,fade(365,515,fire,sea,deep))
  }
  function vine(x,y,len,wind=0,s=1){
    const dx=wind+span(-7,8)
    const a=new Path2D()
    a.moveTo(x,y);a.bezierCurveTo(x+dx,y+len*.3,x-dx*.6,y+len*.58,x+wind,y+len)
    line(a,forest,2*s)
    line(a,'#8eaf514f',.75*s)
    for(let j=0;j<7;j++){
      const u=span(.13,.96),v=1-u,X=x+3*dx*u*v*v-1.8*dx*u*u*v+wind*u*u*u,Y=y+len*u
      at(X,Y,span(-.42,.42),s*(j%2?1:-1),s)
      fill('M0 0Q-8 3 -6 13L-2 7L0 8Z',j%3?'#30735a':'#69904c',forest,.7)
      fill('M-6 12L-3 4L-1 2L-4 9Z','#baca57')
      end()
    }
  }
  function glyph(x,y,s,col){
    at(x,y,0,s,s)
    line('M-4 -14L0 -18L4 -14L0 -9ZM0 -9V6L-6 0V-4M0 6L6 0V-5M-5 11L0 16L5 11M0 16V22',col,1.9)
    end()
  }
  // A carved solar calendar on the first sanctuary, with a feathered
  // lintel and a lit interior when the party returns across the lagoon.
  function sanctuary(x,y,s,solar){
    const dark=dusk?'#252747':'#293c4a',stone=dusk?'#6b4763':'#746151'
    const edge=dusk?'#c36e68':'#d49654',light=dusk?'#51f8da':'#ffe890'
    at(x,y,0,s,s)
    if(dusk){
      fill('M-3 -180L-24 -409H24L3 -180Z',fade(-406,-180,'#4af2ff00','#74fff472'))
      fill('M-1 -180L-4 -396H4L1 -180Z',fade(-382,-181,'#bfffff00','#baffdcb0'))
      aura(0,-184,51,'#45eadd70')
    }
    for(const side of [-1,1]){
      at(0,0,0,side,1)
      fill('M8 -181L23 -185L32 -194L50 -194L39 -177L23 -164L10 -164Z',stone,dark,1.7)
      fill('M17 -180L31 -185L38 -192L46 -192L37 -179L22 -168L14 -168Z',edge)
      line('M18 -177L32 -181L40 -190M23 -171L31 -175L36 -180',dark,1.9)
      fill('M26 -174L33 -182L46 -178L49 -172L31 -168Z',dark)
      for(let i=0;i<3;i++){
        const x=30+6*i,y=-178+2*i
        fill([x,y,x+9,y-4,x+6,y+4,x+1,y+6],edge,dark,1.3)
      }
      // The stair runs alternate dark masonry, eroded faces and raised gold trim.
      for(let j=0;j<6;j++){
        const h=-27-j*14, l=52-j*4
        fill([l,h,l+7,h-7,l+13,h,l+7,h+4],dark)
        line([l+2,h,l+7,h-5,l+11,h],edge,1.2)
        if(dusk)box(l+6,h-2,2,3,light)
      }
      fill('M20 -107L26 -115L32 -113L33 -101L55 -94L53 -89L30 -91L28 -88L17 -91Z',stone,dark,1.2)
      fill('M21 -108L28 -109L31 -101L46 -97L32 -98L28 -94L24 -98Z',edge)
      fill('M24 -103L30 -101L28 -98Z',light)
      line('M20 -89L39 -10M27 -88L50 -9',dark,2)
      for(let i=0;i<5;i++)line([24+i*3.4,-83+i*14,27+i*3.4,-77+i*14,30+i*3.4,-82+i*14],edge,1.4)
      end()
    }
    at(0,-181)
    if(solar){
      disc(0,0,21,21,dark);disc(0,0,18,18,edge);disc(0,0,15,15,stone)
      for(let j=0;j<12;j++){
        at(0,0,TAU*j/12)
        fill('M-2.3 -14L-1.3 -18H1.3L2.3 -14Z',dark)
        if(j%3===0)fill('M-3 -19L0 -26L3 -19Z',edge,dark,1.1)
        end()
      }
      disc(0,0,10,10,dark);disc(0,0,7,7,edge)
      fill('M0 -7L5 0L0 7L-5 0Z',light)
    }else{
      fill('M-17 5L-14 -10L0 -25L14 -10L17 5L0 19Z',dark,stone,1.7)
      fill('M0 -18L10 -6L8 2L0 12L-8 2L-10 -6Z',edge)
      fill('M0 -13L5 -3L0 7L-5 -3Z',light)
      if(dusk)aura(0,0,21,'#58fbed9f')
    }
    end()
    fill('M-12 -114V-143L-7 -150H7L12 -143V-114Z',fade(-150,-114,dark,dusk?'#1c9d9d':'#323c45',dusk?'#86fbd3':'#765a42'))
    for(let i=-1;i<=1;i++)box(i*5-1,-140,2,26,dark)
    for(let i=0;i<5;i++)box(-13-i*.55,-111+i*3.5,26+i*1.1,1.25,dusk?'#81e3c8':'#eba459')
    if(dusk)aura(0,-114,22,'#74ffea78')
    end()
  }
  function temple(s){
    at(0,0,0,s,s)
    const plane=dusk?'#434064':'#47616b',sunlit=dusk?'#885069':'#937765',dark=dusk?'#283558':'#254653',outline=dusk?'#333552':'#34505b'
    // The stepped walls wrap around a narrow, sunlit stairway.
    for(let j=0;j<8;j++){
      const w=122-j*11,y=-j*14
      fill([-w,y,w,y,w-6,y-16,-w+6,y-16],plane,outline,1.4)
      fill([-w,y,-w+6,y-16,-w*.2,y-16,-w*.25,y],sunlit)
      fill([w*.65,y,w-6,y-16,w,y],dark)
      box(-w,y-16,w*2,4,dark);box(-w,y-16,w*1.6,1.4,fire)
      for(let k=-2;k<=2;k++)box(k*w*.35+6,y-12,1.4,9,outline)
      if(j%3===1)canopy(-w+1,y-12,12,forest,'#416e5b','#d4ba5d')
    }
    fill([-31,7,-14,-114,13,-114,32,7],sunlit,dark,2)
    for(let j=0;j<32;j++)box(-28+j*.44,-j*3.5,56-.88*j,1.3,dark)
    for(const sign of [-1,1]){
      fill([30*sign,0,14*sign,-115,21*sign,-115,41*sign,0],dark)
      fill([31*sign,0,15*sign,-115,18*sign,-115,35*sign,0],plane)
    }
    box(-33,-166,66,57,plane)
    box(-33,-166,10,57,sunlit)
    fill('M-14 -111V-143L-8 -153H8L14 -143V-111Z',dark)
    for(let side of [-1,1]){
      box(18*side-2,-157,5,41,outline)
      glyph(18*side,-136,.56,fire)
      obelisk(31*side,-157,.39,dark)
    }
    box(-39,-170,78,10,dark);box(-39,-170,76,2.5,fire)
    box(-30,-178,60,8,plane);box(-24,-186,48,8,dark)
    fill('M-17 -186L-5 -201H4L17 -186Z',sunlit)
    fill('M-10 -170L0 -181L10 -170L0 -157Z',dark)
    fill('M-5 -170L0 -176L5 -170L0 -165Z',fire)
    canopy(-23,-168,16,forest,'#497664','#99ae5e')
    canopy(28,-162,11,forest,'#58795a','#9fb75d')
    vine(-33,-165,53,2,.63);vine(34,-166,33,3,.7)
    end()
  }
  function column(height,s,angle,near=false){
    at(0,0,angle,s,s)
    const h=height/s,L=near?'#294654':dusk?'#38415d':'#41626a',D=near?'#0c2635':'#1e4150',edge=near?'#647464':'#b08b68'
    fill([-22,0,-18,-h+5,-13,-h+4,1,-h-9,10,-h-7,19,-h+5,21,0],L,D,2)
    fill([-21,0,-17,-h+6,-10,-h+5,-13,0],edge)
    fill([12,0,12,-h+3,19,-h+8,21,0],D)
    fill([-18,-h+5,0,-h-10,10,-h-7,18,-h+4,3,-h+10],edge,D,1.1)
    for(let j=34;j<h-15;j+=47){
      box(-19,-j,38,2,D);box(-3,-j,17,1.5,edge)
      if(j+45<h)glyph(0,-j-25,.77,near?'#50afa5':'#81cdc0')
      if(rand()<.56)line([19,-j,10,-j+4,14,-j+12,10,-j+18],D,1.2)
    }
    box(-24,-22,48,7,D);box(-25,-22,41,2,edge)
    fill('M-24 -15H25L33 0H-31Z',L,D,2)
    line([-18,-h+14,-3,-h+19,17,-h+13],D,4)
    canopy(7,-h+6,12,forest,'#417158','#acb751')
    vine(13,-h+5,Math.min(h-8,span(30,65)),2,near?1:.7)
    end()
  }
  function cascade(x,y,w,h){
    at(x,y)
    fill([0,0,w,0,w+3,h,w*.66,h,w*.5,h-13,w*.31,h,-4,h],fade(0,h,'#fce5b4','#add4bd','#54939e'))
    for(let j=0;j<12;j++){
      const X=rand()*w
      box(X,rand()*12,span(.4,2.1),h*span(.42,.86),j%3?'#fffbd35b':'#40879892')
    }
    for(let j=0;j<15;j++)disc(span(-5,w+4),h+span(-4,1),span(2,8),span(1,4),'#a7dcce72')
    end()
  }
  function mid(){
    const level=425
    // Low vegetation, stairs, ruined terraces and falls along the far bank.
    for(let i=0;i<60;i++){
      const x=i*20,y=level-88+sin(x*TAU/600)*23+span(-14,11),r=span(18,48)
      repeat(x,y,70,()=>{
        box(-r*.7,0,r*1.4,130,dusk?'#424260':'#4c6866')
        canopy(0,0,r,dusk?'#414461':'#46665f',dusk?'#6b5462':'#657b58',dusk?'#bd7867':'#c8a15e')
      })
    }
    for(let [x,y,s] of [[16,403,.74],[213,411,1.15],[675,390,.81],[960,424,1.39]]){
      repeat(x,y,190,()=>{
        temple(s)
        if(s>1)sanctuary(0,0,s,x===213)
      })
    }
    for(let [x,h,s,a] of [[63,163,.75,-.08],[111,108,.69,.18],[510,214,.83,.08],[565,129,.68,.21],[780,156,.95,-.25],[1126,190,.84,.09]]){
      repeat(x,level,130,()=>column(h,s,a))
    }
    for(let x=0;x<1200;x+=48){
      const h=span(24,64)
      repeat(x,level-h,80,()=>{
        fill([-46,88,-38,-1,6,-8,29,6,40,100],dusk?'#263b54':'#2b545a')
        fill([-27,6,0,2,8,13,18,36,7,25,4,51,-8,13,-20,22],dusk?'#60445a':'#55715e')
        canopy(-9,-2,33,forest,dusk?'#45595d':'#32715b',dusk?'#97845c':'#afaf54')
        if(rand()>.7)cascade(3,3,span(8,21),h)
      })
    }
    // Two cataracts spill over the escarpment. Add them after the cliffs
    // so the ledges behind the sheets of water don't truncate the falls.
    for(const [x,y,w] of [[315,371,23],[832,374,26],[885,376,9]]){
      cascade(x,y,w,level-y)
      box(x-1,y-1,w+2,2,'#d9e4b9')
      line([x-5,y-1,x-3,y+2,x-2,y+12,x-4,y+26],'#355c55',2)
      canopy(x-13,y,13,forest,'#456356','#90ab59')
      canopy(x+w+8,y,10,forest,'#43604d','#a7b15d')
      vine(x-4,y-1,23,2,.59)
    }
    box(0,317,1200,108,fade(317,425,'#a4dbce00',dusk?'#f9967846':'#ffd37653'))
    box(0,level,1200,175,fade(level,555,dusk?'#b68283':'#79b6a0',sea,deep))
    // Reflections are painted with the temple plane, never recomputed
    // during scrolling. The wave highlights below break up the silhouette.
    for(const [x,w] of [[213,71],[960,97]]){
      at(x,425,0,w/74,1)
      fill('M-81 0H81L72 8L61 9L67 17L45 17L53 25L33 24L39 28L31 37L29 70L13 71L18 78L1 88L-10 79L-30 73L-35 36L-45 34L-39 24L-61 17L-59 11L-76 8Z',fade(0,88,'#15274786','#121d3641','#13274400'))
      for(let j=0;j<13;j++){
        const y=5+j*4,w=32-j*1.5
        box(-w+sin(j*4.4)*7,y,2*w,1.1,dusk?'#60f2e767':'#ffc36452')
      }
      end()
    }
    for(let i=0;i<530;i++){
      const x=rand()*1200,y=425+rand()**2*163,w=span(3,34)
      repeat(x,y,40,()=>fill([-w*.5,0,w*.31,-1.2,w*.5,.3,-w*.12,span(.5,2.8)],i%4===1?'#ffda8885':i%4?'#22475355':'#9de6d84f'))
    }
    for(const [x,w] of [[315,23],[832,26],[885,9]]){
      for(let i=0;i<27;i++)disc(x+span(-6,w+5),425+span(-2,3),span(1,9),span(1,3),'#bceadb53')
      for(let i=0;i<32;i++)box(x+span(-6,w),426+span(1,36),span(1,12),span(.65,2),'#b8eada5c')
    }
    for(let j=0;j<90;j++){
      const x=span(293,431),y=span(426,510)
      box(x,y,span(2,19),span(.45,1.33),'#ffce8168')
    }
  }
  function leafFan(x,y,s,colA,colB,tip){
    at(x,y,0,s,s)
    for(let j=-3;j<=3;j++){
      at(0,0,j*.4+span(-.075,.075),span(.58,1.14),span(.67,1.21))
      fill('M0 3Q-11 -13 -4 -22L-3 -18L0 -32Q9 -23 5 -17L7 -18L5 -10Z',colA,deep,1)
      fill('M0 0L-2 -23L0 -31L4 -23L0 -24Z',colB)
      fill('M0 -31L3 -25L0 -27L-2 -23Z',tip)
      line('M0 -3L-.5 -16L-4 -13',colB,.7)
      end()
    }
    end()
  }
  function bough(){
    const shape='M-96 -190Q-119 -69 -53 -4L-89 55L-44 40L-50 46L-15 25L31 45L72 33L61 40Q104 22 110 -17L142 -29L131 -25Q180 -24 224 -63Q177 -43 132 -45Q60 -56 21 -71L-57 -103Z'
    fill(shape,'#102b38','#0b1d2d',2.7)
    fill('M-92 -100L-61 -45L-32 -57L11 -31L23 -32L47 -14L103 -27L86 -9L61 0L83 -1L43 18L15 21L51 28L61 22L78 21L56 33L32 39L16 35L5 27L-9 25L-40 9Z','#25454a')
    fill('M-58 -35L-35 -44L-1 -20L16 -17L27 -7L11 -10L21 0L50 2L64 -1L33 11L3 7L-9 -9L-27 -12Z','#566352')
    fill('M-52 -32L-11 -14L6 -9L-5 -9L9 4L-21 -10L-28 -18Z','#9c8555')
    line('M-42 -3Q-15 31 61 16L90 1M6 28Q-11 28 -27 14M-34 4L-19 16L-6 18','#0b212b',2.1)
    for(const v of [[-54,5,41],[3,9,27],[50,6,22],[91,-14,20],[133,-42,24],[178,-51,17],[41,31,20],[-13,21,26]]){
      canopy(...v,forest,dusk?'#365058':'#2f6a53',dusk?'#9a8058':'#7cae55')
    }
    // Leaves grow in uneven bursts along the branch and its old cuts.
    let stable=seed
    for(const [x,y,s] of [[-58,4,.93],[89,-12,.72],[8,8,.78],[164,-54,.49]]){
      leafFan(x,y,s,forest,dusk?'#3b5255':'#467349',dusk?'#bb7659':'#b5bc5f')
    }
    for(const [x,y,s] of [[-46,17,.78],[20,30,.55],[73,7,.48]]){
      at(x,y,PI-.58,s,s)
      leafFan(0,0,.85,forest,dusk?'#263958':'#265247',dusk?'#598078':'#91a755')
      end()
    }
    seed=stable
    for(const v of [[-19,24,51],[21,30,69],[86,-1,45],[44,25,94],[66,21,47],[112,-27,86],[157,-30,56]]){
      vine(...v,span(-7,7),.9)
    }
    line('M-19 22Q-4 113 45 32Q93 70 108 -16',forest,3)
    line('M-19 20Q-4 110 45 29Q93 67 108 -19','#608041',1.3)
  }
  function bank(x,y,s){
    at(x,y,0,s,s)
    fill('M-113 2L-91 -7L-86 -15L-38 -18L-10 -26L42 -22L47 -15L70 -13L101 2Z','#142f3e',deep,1.5)
    fill('M-96 -3L-83 -14L-45 -16L-29 -22L13 -18L5 -9L-23 -3L-19 -12L-61 -8Z','#315259')
    fill('M-84 -11L-48 -16L-32 -20L-25 -18L-53 -11Z','#718367')
    for(let j=0;j<6;j++){
      const x=span(-67,58)
      const warm=j===2||j===5
      leafFan(x,span(-15,-8),warm?.67:span(.46,.82),warm?'#8a483a':'#15524a',warm?'#da6b2c':'#499756',warm?'#ffc04c':'#bdd860')
    }
    line('M-112 4L-56 3L-33 6L15 3L47 5L68 3L109 4','#62aca5',1.8)
    for(let i=0;i<8;i++)box(span(-90,73),span(6,17),span(11,39),1.5,'#153747ae')
    end()
  }
  function near(){
    for(const x of [6,563,872]){
      repeat(x,x===872?138:161,248,()=>{
        at(0,0,x===872?-.2:0,x===563?-1:x===872?.83:1,x===872?.84:1)
        bough();end()
      })
    }
    for(let j=0;j<44;j++){
      const x=j*1200/44,y=34+24*sin(x*TAU/600)
      repeat(x,y,96,()=>{
        canopy(0,0,span(55,78),forest,dusk?'#263b49':'#1c4d45',dusk?'#496259':'#536c4c')
        if(j%2===0)vine(0,0,span(53,120),12,1.3)
      })
    }
    for(const [x,y,s,h,a] of [[1,524,1.15,166,.01],[569,507,.93,137,.19],[737,499,.71,101,-.47],[1052,548,1.05,176,.25]]){
      repeat(x,y,180,()=>{
        // The rippled stone shadows fall into the lower body of water.
        at(0,0,0,1,-.52);c.globalAlpha=.37
        fill([-39,0,-19,-h+22,1,-h-9,19,-h,34,0],deep)
        end()
        column(h,s,a,true);bank(-6,1,s)
      })
    }
    for(const [x,y,s] of [[108,531,.58],[420,546,.47],[850,586,.78],[1127,589,.69]]){
      repeat(x,y,130,()=>bank(0,0,s))
    }
    for(let j=0;j<48;j++){
      const x=j*25,y=626+24*sin(x*TAU/400)
      repeat(x,y,78,()=>{
        box(-31,0,63,103,deep)
        canopy(0,0,span(36,58),deep,'#103942','#256252')
        leafFan(0,0,span(.7,1.46),forest,'#326e59','#74af59')
      })
    }
  }
  // The bat arena has a single 600 x 400 composition instead of scroll seams.
  const obsidian='#08172f'
  function crystal(x,y,s,a,blue=false){
    at(x,y,a,s,s)
    const A=blue?'#252d74':'#075a7e',B=blue?'#5753c3':'#148ca1',
      C=blue?'#7a95fb':'#24d5d3',D=blue?'#94dbff':'#75ffeb',E=blue?'#d3f4ff':'#e4ffff'
    fill('M-8 0L-11 -47L-1 -66L10 -48L9 -8L5 0Z',A,obsidian,2.2)
    fill('M-9 -46L-2 -63L-3 -42L-7 -17Z',C)
    fill('M-3 -43L-1 -64L8 -48L4 -43Z',D)
    fill('M-3 -43L4 -43L2 -3L-4 -9Z',B)
    fill('M4 -43L9 -47L7 -7L2 -9Z',C)
    fill('M-2 -42L1 -43L-2 -17ZM4 -43L9 -47L6 -36Z',D)
    fill('M-8 -46L-2 -63L-1 -55L-4 -49L-3 -44Z',E)
    fill('M-6 -14L3 -27L2 -21L-3 -13L4 -16L0 -9Z',C)
    line('M-2 -62L-9 -47L-6 -33M0 -62L7 -50',E,1.16)
    end()
  }
  function cluster(x,y,s,dir=1){
    at(x,y,0,s*dir,s)
    aura(1,-31,64,'#31e3f34a')
    crystal(-12,-5,.64,-.2,true)
    crystal(2,0,1,.18)
    crystal(10,-1,.65,.57)
    crystal(-3,0,.53,-.46)
    crystal(0,5,.42,.11,true)
    crystal(18,3,.49,.93,true)
    fill('M-28 7L-21 -7L-12 -10L-4 -4L2 -6L7 -3L13 -7L24 -5L34 5Z','#0c2944',obsidian,1.54)
    fill('M-25 2L-20 -6L-13 -8L-17 -4L-7 -3L-1 0L-13 -1ZM12 -5L24 -3L26 0L20 -1Z','#206079')
    end()
  }
  function hangingGems(){
    // The geode sits well above the bat's path. It is farther from the
    // camera than the side crystals and takes a cooler, softer edge.
    at(301,0)
    aura(0,24,96,'#56e3fa69')
    fill('M-136 -4L-96 7L-84 27L-56 18L-38 34L-20 24L0 40L26 21L59 28L76 11L109 20L129 -4Z','#0f2a49','#091f3e',2)
    fill('M-110 -2L-83 13L-62 7L-47 20L-82 22L-94 7ZM24 7L53 -3L91 3L69 6L55 24L37 14Z','#1b4c69')
    for(let side of [-1,1]){
      at(0,0,0,side,1)
      fill('M31 15L46 47L52 21L68 14L55 62L51 37L46 55L31 48Z','#193a5c')
      fill('M51 37L58 25L55 54Z','#2a758a')
      line('M72 15L66 44L69 58L72 62M74 13L89 36L95 40L102 37','#0e2949',2)
      // A pair of small, sleeping cave bats with folded wings.
      at(79,30,.16,.77,.77)
      fill('M-6 0L-11 8L-10 19L-6 28L-2 23L2 24L6 28L11 17L9 6L4 0L2 -8L-1 -6L-3 -10Z','#09253f')
      fill('M-7 3L-6 16L7 23L2 16L8 7L5 0L1 10Z','#19435f')
      end()
      end()
    }
    for(const [x,y,z,r] of [[-28,16,.54,-.26],[25,16,.66,.32],[-11,8,.75,-.12],[15,8,.56,.12]]){
      at(x,y,r,z,z)
      fill('M-9 -3L-12 25L-6 48L1 63L9 43L10 -3Z','#326a90','#102f55',1.8)
      fill('M-9 26L1 50L8 17L6 43L0 59Z','#42c4de')
      end()
    }
    fill('M-17 10L-10 2H10L18 14L11 57L0 77L-13 54Z','#13578d','#0d3155',2)
    fill('M-16 11L-9 6L-6 44L-13 53Z M-5 45L11 55L0 75Z','#37c4d0')
    fill('M-8 6L9 6L2 28L6 42L-5 45Z','#237cb0')
    fill('M9 7L16 15L10 54L3 46L3 27Z','#4f9be0')
    fill('M-4 45L3 24L2 44L10 54ZM-12 54L-6 47L-1 71Z','#8dedfa')
    line('M-13 53L0 76L11 55L16 15M-5 45L3 45L10 55','#aafff4',1.2)
    end()
  }
  function submergedArch(){
    const d='#238e9a',edge='#63d5ca'
    for(const side of [-1,1]){
      at(300,265,0,side,1)
      fill('M19 0L28 -8V-49L37 -59L41 -48V-32L47 -24L51 -19L65 -25L69 -39L74 -44L80 0Z',d)
      fill('M32 -51L36 -58L39 -49L36 -33L35 -47ZM44 -22L61 -22L56 -16L50 -15L50 -8Z',edge)
      fill('M-1 -70L19 -62L42 -60L48 -54L44 -47L20 -49L-1 -55Z',d)
      line('M-1 -66L15 -60L35 -58M28 -44V-17',edge,1.4)
      end()
    }
    fill('M300 188L311 201L300 214L289 201Z','#228596')
    fill('M300 194L306 201L300 208L294 201Z','#a0ffe5')
  }
  function cavern(){
    box(0,0,600,520,fade(0,355,'#0e1b44','#115170','#3094a7','#62d0c7','#88f7cf'))
    aura(289,227,191,'#77ffe1ce')
    // Each narrowing arch admits more turquoise light than the previous one.
    const arch='M-440 100V-440H430V105H224L201 29L196 -21L184 -23L151 -69L155 -95L139 -117L123 -125L119 -138L103 -156L85 -158L55 -178L9 -185L-4 -196L-16 -184L-53 -165L-69 -169L-82 -149L-123 -129L-126 -107L-146 -92L-166 -48L-177 28L-203 80Z'
    for(const [s,col,side] of [[.27,'#40b9b8',1],[.51,'#2c96a1',-1],[.77,'#22728e',1],[1.03,'#155375',-1],[1.46,'#103556',1]]){
      at(306,237,0,s*side,s)
      fill(arch,col)
      fill('M-201 51L-182 -48L-159 -91L-163 -73L-125 -121L-129 -106L-147 -91L-169 -45L-180 27Z','#64d2d054')
      fill('M-144 -118L-128 -139L-89 -153L-70 -175L-67 -169L-42 -176L-69 -166L-79 -149L-125 -129Z','#75f2dd42')
      fill('M90 -162L138 -139L150 -113L173 -89L159 -91L178 -71L196 -14L188 -22L154 -71L158 -93L134 -117L120 -131Z','#0b295339')
      line('M-71 -168L-82 -150L-100 -141M-167 -47L-176 4M103 -156L117 -139L125 -131','#6eece55b',1.8)
      end()
    }
    for(let i=0;i<50;i++){
      const x=span(0,600),h=span(13,46)+Math.abs(x-300)*.26
      const color=x<245||x>352?'#216e85':'#5bd2c6'
      fill([x-16,271,x,271-h,x+3,255-h*.65,x+10,264-h*.55,x+17,271],color)
    }
    submergedArch()
    box(0,186,600,93,fade(186,279,'#a5ffe900','#a5ffeb56','#77e6dc82'))
    aura(299,239,93,'#c4ffc7bb')
    for(let i=0;i<14;i++){
      const x=span(225,390),width=span(5,27)
      fill([x,0,x+width,0,x-88,284,x-121-width,284],fade(0,291,'#c3fff500','#c1fff510','#b3fff306'))
    }
    box(0,264,600,256,fade(264,398,'#49baba','#1b7b94','#104565','#0d2141'))
    for(let j=0;j<190;j++){
      const y=span(264,393),x=span(0,600),w=span(4,48)
      fill([x-w*.6,y,x-w*.25,y-1,x+w,y+.3,x+w*.41,y+1.3],j%3?'#12466c70':'#5fe6d86b')
    }
    for(let j=0;j<85;j++){
      const x=span(238,344),y=267+rand()**2*102,w=span(5,43)
      box(x,y,w,span(.55,1.7),y<302?'#a9ffe688':'#61dccb4c')
    }
  }
  function wall(sign){
    at(sign>0?0:600,sign===1?0:7,0,sign,1)
    fill('M-9 310V-10L214 -10L193 16L162 32L151 50L135 54L129 88L105 96L87 128L90 138L70 179L87 205L121 213L134 227L128 246L158 259L195 290L172 303Z','#163a5b',obsidian,2.3)
    fill('M55 245L42 207L55 173L54 142L92 79L142 52L123 94L106 97L87 127L90 140L69 179L89 211L116 216Z','#255173')
    fill('M143 53L133 75L114 86L93 115L86 119L67 167L70 156L75 127L99 88Z','#347791')
    fill('M15 155L25 80L40 66L96 60L72 77L47 87L7 210Z','#102a4b')
    fill('M47 248L77 213L87 212L79 199L87 204L120 212L133 227L112 225L92 240Z','#29748b')
    fill('M87 213L102 218L115 216L129 225L109 222L93 225Z','#46b3ba')
    for(const [x,y,h] of [[82,134,147],[93,123,158],[119,220,68]]){
      box(x,y,4,h,fade(y,y+h,'#3bcbd748','#59ffff7f','#9dfaea50'))
      box(x+.7,y,1.4,h,'#85f5e855')
    }
    fill('M-10 334L0 261L66 236L95 242L119 237L149 258L154 277L189 284L203 294L227 298L240 318Z','#0e3452')
    fill('M105 257L118 241L146 260L152 275L124 268L140 286L123 279L112 283L82 277Z','#255e76')
    for(let j=0;j<5;j++)crystal(140+span(-6,35),278+span(-4,5),span(.35,.91),span(-.2,.66),j%2)
    cluster(117,274,.67)
    line('M-10 311L54 309L142 312L159 309L251 310','#5ba3aa',2)
    fill('M-10 286L-10 377L109 350L189 330L223 312L114 316Z','#102b4c94')
    end()
  }
  function rim(side){
    at(side===1?0:600,0,0,side,1)
    fill('M-10 330V-8H211L168 22L127 31L105 58L83 71L71 108L55 129L52 163L32 173L25 229L41 252L71 254L80 282L111 285L126 300L180 315L189 331Z','#111e3b',obsidian,2.8)
    fill('M35 28L75 11L117 14L161 0L178 4L131 23L81 48L57 81L48 114L11 185L6 153Z','#1d3556')
    fill('M-5 57L34 6L80 -3L47 36L15 126L1 151Z',obsidian)
    fill('M89 36L132 26L111 48L81 69L67 108L58 116L62 80L75 51Z','#295370')
    fill('M101 34L118 31L81 64L70 91L73 64Z','#31839a')
    line('M10 185L25 124L48 92L38 67M10 81L29 52L32 35M34 177L48 162L46 147',obsidian,2)
    for(let j=0;j<8;j++){
      const x=span(51,190),h=span(20,59)
      fill([x-12,0,x-5,h*.62,x+1,h,x+3,h*.44,x+11,0],'#162845',obsidian,1.7)
      fill([x+2,h*.43,x+8,0,x+1,0,x+1,h*.88],'#274e68')
    }
    at(66,30,PI,.66,.66);cluster(0,0,1,-1);end()
    at(101,18,PI,.46,.46);cluster(0,0,1,-1);end()
    for(let j=0;j<4;j++)crystal(span(-4,24),span(245,284),span(1.15,1.82),span(-.25,.6),j%2)
    cluster(48,300,1.47)
    cluster(83,314,.94)
    fill('M-5 404V281L28 271L19 284L66 296L92 285L110 312L152 319L185 347L232 350L248 402Z','#10243b',obsidian,2)
    fill('M-6 294L24 276L18 285L58 294L32 292L18 301L9 318L2 314ZM71 298L92 288L105 312L91 306L78 319L61 318Z','#22637a')
    fill('M24 361L64 323L83 325L69 341L92 352L124 330L157 329L109 355L116 361L62 365Z','#183758')
    cluster(7,375,1.07)
    cluster(132,341,.49)
    end()
  }
  function paint(ctx,layer,mode){
    c=ctx;seed=821+layer*937
    dusk=mode===6
    sea=dusk?'#325673':'#176478'
    deep=dusk?'#101a35':'#092535'
    fire=dusk?'#f9a373':'#ebc475'
    forest=dusk?'#192c45':'#0e3a40'
    c.save();c.lineCap='round';c.lineJoin='round'
    if(mode===5){
      if(layer===0){cavern();hangingGems()}
      if(layer===1){wall(1);wall(-1)}
      if(layer===2){rim(1);rim(-1)}
    }else{
      if(layer===0)sunset()
      if(layer===1)mid()
      if(layer===2)near()
    }
    end();c=null
  }
  function glint(x,y,r){
    at(x,y,0,r,r)
    fill('M0 -1L.13 -.12L.8 0L.14 .14L0 1L-.12 .13L-.8 0L-.13 -.12Z','#ecffff')
    end()
  }
  function fx(ctx,t,mode,cam){
    c=ctx;c.save()
    const arena=mode===5
    if(arena){
      for(let i=0;i<3;i++){
        const u=((t*.68+i*.31)%1),x=[221,301,381][i],y=i===1?76:60
        c.globalAlpha=.53*(1-u)
        box(x,y+u*u*184,1,1+u*6,'#adf5ff')
      }
      for(const [x,y,k] of [[311,55,3.8],[65,206,0],[532,213,2],[120,231,1],[465,256,2],[508,254,3],[95,42,4],[163,53,1],[33,265,8]]){
        const power=Math.max(0,sin(t*1.95+k*1.27))**7
        if(power>.06){c.globalAlpha=power*.8;glint(x,y,2+power*6)}
      }
    }
    const top=arena?264:425-cam[1][1]
    const offset=arena?0:cam[1][0]
    for(let i=0;i<46;i++){
      const x=arena?224+(i*173%157):(i*89-offset+2400)%1200,y=top+(i*83%91)
      if(x>601||y>400)continue
      const k=.5+.5*sin(t*2.8+i*1.36)
      c.globalAlpha=k*.57
      box(x+4*sin(t+i),y+sin(t*2+i),4+k*16,.55+k*.66,arena?'#befff3':'#ffebad')
    }
    if(!arena){
      for(const [xp,y,w] of [[315,371,23],[832,374,26],[885,376,9]]){
        const x=(xp-offset+1240)%1200-40
        if(x>602)continue
        for(let j=0;j<7;j++){
          const yy=(t*48+21*j)%(409-y)
          c.globalAlpha=.24+.15*sin(j*.83+t*3)
          box(x+(13*j)%w,y+yy-cam[1][1]+3,.92,10,'#f6ffee')
          const a=(t*5+j*1.6)%TAU
          disc(x+(17*j)%w,top-1-Math.max(0,sin(a))*(2+j),1+sin(a),1.4,'#d6f7ee')
        }
      }
      if(mode===6)for(const [ox,oy,z] of [[213,411,1.15],[960,424,1.39]]){
        const x=(ox-offset+1230)%1200-30,y=oy-z*181-cam[1][1]
        if(x<0||x>600||y<0||y>400)continue
        const pulse=.5+.5*cos(t*2.3)
        c.globalAlpha=.24+pulse*.48
        glint(x,y,6+5*pulse)
      }
      // Distant silhouettes pass across the sunset in a loose flock.
      for(let j=0;j<5;j++){
        const x=(t*12+40+11*j)%935-90,y=190-cam[0][1]+sin(j*7.3)*11+4*sin(t*.75+j*.32)
        if(x<0||x>605)continue
        const wing=sin(t*5.8+j*1.25)
        c.globalAlpha=.63;line([x-4,y-1-wing*1.2,x-2,y-1.5,x,y,x+2,y-1.3,x+4,y-1-wing*1.4],'#6d3846',.98)
      }
    }
    for(let i=0;i<31;i++){
      const x=(i*113+(arena?0:cam[2][0]*-.6)+sin(t*.49+i)*12+1440)%720-30
      const y=376-((i*71.6+t*(3+i%7))%320)
      c.globalAlpha=.37+.29*sin(t*2.32+i*3)
      disc(x,y,1.1,.9,arena?'#bcfffe':'#ffffa4')
    }
    end();c=null
  }
  return {paint,fx}
})()
