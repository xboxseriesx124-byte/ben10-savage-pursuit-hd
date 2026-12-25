// One vector rig for each Tennyson, shared by field sprites and radio portraits.
// All positions are in drawing units. Animation time is in seconds.
(() => {
  "use strict";
  const ink = "#0c0e1b", white = "#fbffff",
    skin = "#ffcf98", peach = "#e68b58", gold = "#ffe6b3", rust = "#934032",
    orange = "#fa7725", copper = "#b6361c", flame = "#ffad31",
    blue = "#366cbe", sea = "#203a7c", sky = "#74b8ff",
    lilac = "#eeeaff", mauve = "#aaaed9",
    red = "#ad1834", wine = "#621633", scarlet = "#ff4c36",
    denim = "#344368", navy = "#18213f", steel = "#637fa5";
  const { sin, cos, abs, PI, min, max } = Math;
  const cache = new Map();

  const unit = x => min(1,max(0,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = t => unit(t)**2*(3-2*unit(t));

  // Locomotion comes from the actor's own step clock. The torso pivots
  // around the hips, so the gun and the palms follow the same body motion.
  function frame(isMax,m,action=0) {
    const phase = m?.phase || 0, jump = +(m?.state==="jump"),
      fall = +(m?.state==="fall"), land=unit(m?.landing || 0),
      run = m?.state==="move" ? unit(m.speed ?? 1) : 0,
      attack = action ? 0 : unit(m?.attack || 0),
      reach = smooth(attack/.39)*smooth((1-attack)/.26),
      recoil = smooth((attack-.5)/.075)*smooth((.76-attack)/.185),
      aim = m?.aim || 0, height = isMax ? 368 : 327,
      scale = (isMax ? 84 : 62)/(height-4),
      hip = isMax ? 221 : 178,
      lean = action ? 0 : run*(isMax ? .13 : .19)+.12*jump-.058*fall+.19*land-.075*recoil,
      bob = action ? 0 : run*(3+5*cos(phase*2))+land*26-4*jump+2*fall,
      stride = sin(phase)*run,
      active = !!(run || jump || fall || land || attack);
    return {height,scale,hip,lean,bob,phase,jump,fall,land,run,attack,reach,recoil,aim,stride,active};
  }
  // The world draws the projectile independently. Derive the release
  // socket from the exact same shoulder, elbow and barrel as the rig.
  window.familyMuzzle = (who,motion) => {
    const max = who==="max",
      {scale,hip,bob,lean,height,aim}=frame(max,{...motion,attack:.5});
    const x=(max?103:76)-55, y=105-hip,
      first = max ? 66 : 50, second = max ? 54 : 50,
      offset = max ? .15 : .12, bend = max ? -.1 : -.12,
      tip = max ? 85 : 24, rise = max ? -19 : 0;
    return {
      x: scale*(x*cos(lean)-y*sin(lean)+first*cos(aim+offset)+second*cos(aim+bend)+tip*cos(aim)-rise*sin(aim)),
      y: scale*(hip+bob-height+x*sin(lean)+y*cos(lean)+first*sin(aim+offset)+second*sin(aim+bend)+tip*sin(aim)+rise*cos(aim))
    };
  };

  function paint(c, who, t = 0, talking = false, full = false, action = 0, motion = null) {
    action = action>0 && action<1 ? action : 0;
    if (who !== "gwen" && who !== "max") return;
    const isMax = who === "max", thick = full ? 4.7 : 2.65,
      time = t + (isMax ? 0.8 : 0),
      breath = sin(time * (isMax ? 2.7 : 3.55)),
      talk = talking ? 1 : 0,
      syllable = talk * max(0, .3 + .45 * sin(23*time) + .27 * cos(14*time)),
      blink = max(0, 1 - 10 * abs((time % (isMax ? 3.85 : 3.3)) - 2.1)),
      raise = talk * (.56 + .44 * sin(5*time)),
      gaze = sin(2*time) > .72 && !talk ? -1.1 : 0;

    const move=frame(isMax,motion,action), animated=full && move.active,
      swinging=animated && !action;
    function path(d) {
      if (!cache.has(d)) cache.set(d, new Path2D(d));
      return cache.get(d);
    }
    function shape(d, color, width = thick, edge = ink) {
      const p = path(d);
      if (color) {
        c.fillStyle = color;
        c.fill(p);
      }
      if (width) {
        c.strokeStyle = edge;
        c.lineWidth = width;
        c.stroke(p);
      }
    }
    function fill(d, color) { shape(d, color, 0); }
    function line(d, width = 1.45, color = ink) { shape(d, null, width, color); }
    function dot(x,y,rx,ry,color) {
      c.beginPath();
      c.ellipse(x,y,rx,ry,0,0,PI*2);
      c.fillStyle = color;
      c.fill();
    }
    function pivot(x,y,angle = 0,sx = 1,sy = 1) {
      c.save();
      c.translate(x,y);
      if (angle) c.rotate(angle);
      if (sx !== 1 || sy !== 1) c.scale(sx,sy);
    }
    function back() { c.restore(); }

    // Clip irises to the upper and lower lids. The eyes close at different
    // times on each character, even if both are standing beside the RV.
    function eye(x, y, far) {
      const s = far ? .69 : 1;
      const sclera = isMax ? "M-7 -1L-3 -3L6 -2Q4 5 -2 4Q-5 3 -7 -1Z" :
        "M-9 -3Q-2 -7 7 -2L8 1Q7 7 .3 7Q-6 7 -9 -3Z";
      pivot(x, y, far ? -.09 : .025, far ? -s : 1, 1);
      if (blink > .82) {
        line(isMax ? "M-7 -1Q0 3 6 0" : "M-11 -1Q-3 5 7 0", 2.3);
      } else {
        pivot(0,0,0,1,1-.94*blink);
        fill(sclera, white);
        c.save();
        c.clip(path(sclera));
        const dx = (far ? -1 : 1) * ((isMax ? 1.7 : 2.65) + gaze);
        if (isMax) {
          dot(dx,.05,2.45,3.75,ink);
          dot(dx-.6,-1.1,.6,.6,white);
        } else {
          dot(dx,.4,5.4,6.85,ink);
          dot(dx,.7,4.4,5.7,"#2a934f");
          dot(dx,3.2,3.8,2.85,"#9deb3f");
          dot(dx,.25,2.32,4.65,ink);
          dot(dx-1.35,-1.55,1.32,1.32,white);
        }
        back();
        line(sclera, 1.42);
        if (!isMax) {
          fill("M-13 -6L-9 -4Q-1 -8 7 -2Q0 -4 -8 -2L-10 -1L-13 -3L-10 -3Z",ink);
        }
        back();
      }
      back();
    }
    function mouth(x,y) {
      pivot(x,y,isMax ? -.025 : -.055);
      if (syllable < .17) {
        line(isMax ? "M-13 -2Q-5 1 0 .8L9 -.4" : "M-8 -.7Q-4 1 0 .6L5 0",1.85);
      } else {
        pivot(0,0,0,(isMax ? 1.36 : 1) * (.82+.2*cos(time*14)), .35+.68*syllable);
        shape("M-9 -1Q0 -2 7 -1Q6 5 2 5.6L-3 5Q-7 3 -9 -1Z","#48192a",1.6);
        fill("M-7 -1Q-2 -1.6 6 -.9L5 1L-5 1Z",white);
        fill("M-4 3Q-1 2 3 3L4 4Q0 6 -4 3Z","#ef7b6c");
        back();
      }
      back();
    }

    function gwenHead() {
      const hair = "M42 65Q35 78 21 76L25 71L12 71L19 64L10 61Q19 58 19 43Q15 24 31 13Q48 1 66 7Q81 5 91 21Q99 31 94 47L93 60L100 65L93 66L97 72L87 70L90 76Q76 77 71 66Z";
      shape(hair,orange);
      fill("M40 26Q36 56 18 63L25 64L18 69L31 67L25 74Q37 73 43 61L76 63L89 74L85 66L92 69L88 61L94 64L91 54L89 27Z",copper);
      const face = "M36 30L60 17L86 26Q93 35 91 48L90 54L92 58L89 60L87 67L76 79L71 80L48 70L39 60Q30 63 28 53Q26 45 34 46L38 48Z";
      shape(face,skin);
      fill("M33 46L41 22L70 17L88 29L90 45Q86 31 74 30L79 35L55 30L57 34L48 30L43 48L39 53L36 49Z",peach);
      fill("M30 51Q34 54 39 52L43 50L47 61L54 68L72 78L51 69L40 58Q36 61 31 56Z",peach);
      line("M31 51Q35 48 37 55L34 54",1.25,rust);
      dot(36,59,3.1,3.1,ink);
      dot(36,59,1.9,1.9,blue);
      dot(35.4,58.4,.85,.85,sky);
      fill("M51 57L61 57L54 60ZM83 56L89 54L86 58Z",gold);
      eye(59,47,false);
      eye(84,46,true);
      pivot(59,38-2.7*raise,-.13*raise);
      fill("M-12 2L-7 -2Q-2 -3 9 1L9 3L-6 .3Z",ink);
      back();
      pivot(83,37-raise,.11*raise);
      fill("M-6 2L1 -2L5 -.6L2 0L-6 4Z",ink);
      back();
      fill("M76 53L79 57L75 59L72 57Z",peach);
      line("M77 54L79 57L76 58",1.3);
      mouth(73,66);
      line("M72 71L75 70.5",.96,rust);
      const fringe = "M39 54L35 47Q31 44 28 49Q17 45 19 33Q22 15 39 9Q51 3 65 7Q84 5 92 23Q96 30 94 43Q91 31 80 27L86 33Q72 32 59 24L64 30L46 25Q46 39 39 54Z";
      shape(fringe,orange);
      fill("M23 34Q26 16 44 10Q56 6 65 9Q82 8 89 22Q78 15 68 15L73 19L46 15L39 20L38 17Z",flame);
      fill("M24 42L34 26L34 35L44 25L42 41L39 51L35 46Q31 43 28 47Z",copper);
      fill("M26 30L35 18L34 23L46 14L43 19L56 14L52 19L69 16L63 19L74 22Q52 18 42 23L43 20Z","#ffdc60");
      line("M64 10Q59 11 55 18M68 11L72 14",1.15,copper);
      shape("M31 33L43 29L44 32L33 37Z",blue,1.65);
      line("M33 33.5L41 31",1.1,sky);
    }

    // Compute each ankle first, then solve an equal-length knee chain.
    // The planted foot travels backwards; the returning heel folds up.
    function leg(near) {
      const {phase,run,jump,fall,land,hip,bob,height}=move;
      const p = phase+(near?0:PI), side = near ? -1 : 1;
      const contact = smooth((.49-cos(p))/.87),
        heel = contact*(.66+.34*sin(p)),
        hipX = 55+side*(isMax?30:14)*(1-.61*run),
        hipY = hip+bob,
        rest = 55+side*(isMax?41:29),
        plant = hipX - (isMax?68:70)*sin(p) - 22*heel,
        angle = run*contact*(.43+.57*sin(p)) +
            (near ? .85 : .06)*jump + (near ? .49 : -.12)*fall,
        sole = isMax ? 34 : 25,
        x = mix(rest,plant,run) + side*14*land +
          (near?-39:19)*jump + (near?-22:12)*fall + 4*side*(jump+fall)*sin(6*time),
        // A tilted shoe is supported by its toe or heel, not the ankle.
        toe = max(0,(isMax?58:35)*sin(angle),-(isMax?28:18)*sin(angle)),
        y = height-sole - max(run*heel*(isMax?60:71),toe*run-sole*(1-cos(angle))) -
          (near?54:64)*jump - (near?35:21)*fall - 4*(jump+fall)*cos(6*time),
        dx=x-hipX, dy=y-hipY,
        len=Math.hypot(dx,dy),
        long=isMax?64:66, bend=Math.acos(min(1,len/(2*long))),
        dir=Math.atan2(dy,dx), a=dir-bend, b=dir+bend,
        size=max(1,len/(2*long));
      pivot(x,y,angle);
      if(isMax) {
        shape("M-25 -10L23 -13L33 3Q62 5 60 21L58 31L-28 31L-31 17Z",near?"#7b3736":"#572431");
        fill("M-26 9L-7 16L23 -5L32 3L9 23L-26 20Z","#351c2b");
        fill("M27 16L42 7Q54 9 56 17Z","#bd6550");
        fill("M-28 19L58 21L56 30L-26 30Z",ink);
        line("M-22 24L53 26",1.8,"#a2584f");
      } else {
        shape("M-12 -15L9 -14L13 4L-11 4Z",near?skin:peach);
        shape("M-15 -8L-3 -5L12 -10L20 1Q40 4 38 18L34 23L-19 23L-20 16Z",near?blue:sea);
        fill("M-16 8L-1 10L17 0L29 4L15 7L6 14L-16 14Z",white);
        fill("M-17 15L35 14L34 21L-17 21Z",white);
        line("M-17 15L35 14M9 0L16 -3",2,ink);
      }
      back();
      const cloth=isMax?(near?denim:"#273253"):(near?white:"#d0daee"),
        shade=isMax?navy:(near?mauve:"#838bb4"),
        thigh=isMax?"M-11 -34L65 -29Q93 -26 93 1Q92 28 65 28L4 35Q-22 35 -13 6Z":"M-7 -18L65 -16Q82 -14 82 0Q80 17 65 17L4 18Q-13 17 -8 2Z",
        shin=isMax?"M0 -29L35 -28L42 -24L57 -29L62 29L42 31L36 27L0 28Q-27 28 -27 0Q-26 -29 0 -29Z":"M0 -16L34 -17L40 15L1 17Q-17 16 -17 0Q-16 -16 0 -16Z";
      pivot(hipX,hipY,a,size,1);
      shape(thigh,cloth);
      pivot(long,0,b-a);
      if (!isMax) shape("M29 -13L62 -10L64 10L31 12Z",near?skin:peach);
      shape(shin,cloth);
      back();
      fill(thigh,cloth);
      fill(isMax?"M0 0L28 17L73 14L63 27L3 33L-9 23L-9 -17Z":"M0 4L41 9L67 4L71 14L4 16L-6 10L-4 -14Z",shade);
      pivot(long,0,b-a);
      fill(shin,cloth);
      if(isMax) {
        fill("M-23 7L-4 14L28 15L39 8L37 18L58 15L59 27L42 28L36 24L0 26Q-19 26 -23 7Z",shade);
        fill("M1 -26L28 -25L31 -20L13 -18Z",steel);
        line("M54 -26L56 26M-8 -17L6 -10L3 -20",2.1,navy);
      } else {
        fill("M-14 3L0 8L35 5L37 14L4 15Q-12 15 -14 3Z",shade);
        line("M28 -15L32 15",2.3,sea);
      }
      back();
      back();
    }
    function articulatedLegs() {
      pivot(55,move.hip+move.bob);
      shape(isMax?"M-58 -16L53 -16L45 16L14 28L-47 12Z":"M-23 -13L23 -12L19 11L2 20L-18 11Z",isMax?navy:mauve);
      back();
      leg(false);
      leg(true);
      pivot(55,move.hip+move.bob);
      if(isMax) {
        fill("M-42 -19L41 -16L41 4L10 17L-34 11Z",denim);
        line("M21 2L22 10L13 13",2.1,navy);
      } else {
        fill("M-20 -12L21 -11L18 6L1 12L-19 6Z",white);
        line("M11 1L11 6L7 8",1.5,mauve);
      }
      back();
    }

    function gwenLegs() {
      shape("M60 244L88 244L95 304L73 308Z",peach);
      fill("M76 271L89 269L93 300L81 299Z",skin);
      shape("M23 247L46 250L30 310L10 304Z",skin);
      fill("M19 268L44 263L35 291L32 276L18 276Z",peach);
      shape("M33 166L78 166Q92 193 88 217L95 271L65 275L57 212L48 242L42 276L10 272L25 218L23 192Z",white);
      fill("M32 169L78 170L82 184L41 182L34 190L30 223L16 270L39 273L38 263L23 263L40 223L43 194L60 203L72 272L65 273L57 212L54 211L41 274L13 270L27 218L25 193Z",mauve);
      fill("M67 212L80 223L87 209L82 229Z",mauve);
      line("M31 176Q43 182 79 177M71 182L71 197L65 201M14 263L42 268M65 266L93 263",2.8,sea);
      shape("M71 293L84 295L96 291L103 302Q126 303 125 317L122 323L69 323L67 315Z",blue);
      fill("M70 310L95 309L104 303L118 308L104 310L99 315L70 315Z",white);
      fill("M70 316L123 314L122 321L70 321Z",white);
      line("M71 315L122 314M96 301L103 299",2.3,ink);
      shape("M10 291L21 296L35 292L38 303Q54 307 51 319L48 324L3 324L0 317Z",blue);
      fill("M5 308L20 311L38 303L46 308L35 310L26 316L4 315Z",white);
      fill("M3 316L49 315L47 322L4 322Z",white);
      line("M3 316L49 315M30 302L38 301",2,ink);
    }
    function gwenBody() {
      // The far hand curls behind her waist. The near arm lays over the shirt.
      if (full) gwenPoint();
      else {
        shape("M64 91L81 93Q89 93 95 107L110 139L91 151L71 126Z",blue);
        fill("M81 105L98 138L106 136L91 148L76 124Z",sea);
      }
      shape("M46 64L65 70L65 87L76 93L63 107L37 94L46 87Z",skin);
      fill("M47 68L64 72L64 85L47 81Z",peach);
      shape("M30 96L42 89Q57 99 66 88L78 94L88 123L80 149L84 173Q53 179 24 170L34 139Z",lilac);
      fill("M33 100L44 111L42 139L47 153L65 162L37 159L47 173L27 169L37 136Z",mauve);
      line("M39 91Q56 107 70 91",3.6,sea);
      const cat = "M52 119L51 106L60 113L70 113L78 105L78 119Q83 133 67 134Q50 135 52 119Z";
      fill(cat,sea);
      fill("M54 119L64 122Q59 128 54 119ZM68 122L77 118Q74 127 68 122Z",white);
      line("M59 120L59 124M73 119L73 124",1.55,ink);
      if (swinging) return gwenPoint(true);
      if (full) {
        shape("M4 137L22 144L36 158L48 158L56 163L53 168L45 165L49 176L43 182L30 180L-2 154Z",skin);
        fill("M1 146L34 174L46 174L42 180L32 178L1 153Z",peach);
        line("M34 166L47 165M37 171L46 172M37 175L45 176",1.8,rust);
      }
      shape("M41 93Q22 88 14 106L-7 139L13 154L28 141L40 116Q45 107 41 93Z",blue);
      fill("M38 106L17 133L4 131L13 138L-2 140L12 151L26 139Z",sea);
      fill("M33 95Q22 96 15 109L6 129L21 108Z",sky);
      line("M-2 134L18 149",2,ink);
    }
    function maxHead() {
      const hair = "#bcc9d9", cool = "#7988a3";
      shape("M21 28L32 12L71 12L86 17L92 26L93 40L98 49L97 54L94 56L98 66L93 83L87 87L55 86L33 74L27 58Q13 60 11 45Q10 36 20 37Z",skin);
      fill("M15 39L25 23L67 17L84 22L90 31L76 27L66 29L63 24L45 31L38 44L35 49L30 49L28 41Z",peach);
      fill("M13 44L21 50L28 48L34 44L39 56L53 70L42 67L59 81L87 83L92 80L87 85L55 84L35 73L27 56Q15 58 13 44Z",peach);
      line("M16 43Q19 38 25 46L21 46L23 51",1.6,rust);
      fill("M42 47L59 44L63 48L50 52ZM92 43L96 50L92 52ZM68 75L88 74L84 78L72 79Z",gold);
      eye(57,40,false);
      eye(86,39,true);
      line("M48 43L45 46M51 46L56 48M87 44L91 43",1.15,rust);
      line("M54 29L65 27L75 28M61 24L69 23",1.04,rust);
      pivot(57,35-2*raise,-.09*raise);
      fill("M-17 2L-12 -4L-6 -6L7 -2L12 -3L10 4L5 4L-9 0Z",ink);
      back();
      pivot(85,34-2*raise,.1*raise);
      fill("M-9 -1L-6 -1L1 -5L6 -3L8 1L3 0L-6 5L-9 4Z",ink);
      back();
      fill("M66 44L69 51L88 52L82 56L69 56L63 50Z",peach);
      line("M80 42L89 50L85 53L72 53L68 51M62 52L57 57L56 62M90 55L92 60",1.65);
      fill("M74 45L80 45L86 50L72 50Z",gold);
      mouth(74,61);
      line("M68 68L77 69L82 68M53 63L59 67",1.22,rust);
      const crown = "M15 37L10 25L14 26L13 18L16 19L16 12L24 14L27 9L38 9L40 6L56 7L62 4L67 7L77 6L76 9L85 9L84 12L92 15L91 19L96 25L93 35L86 25L73 21L68 24L64 20L40 25L36 31L36 46L29 46L26 39L21 36Z";
      shape(crown,hair);
      fill("M14 27L21 31L19 21L28 27L31 20L46 17L38 22L34 29L34 44L30 44L27 38L20 34L16 35Z",cool);
      fill("M21 17L38 11L36 14L56 10L53 14L64 9L65 17L60 13L42 19L47 15L29 20L32 17Z",white);
      fill("M70 10L72 14L81 13L91 22L83 18L79 19Z",white);
      line("M70 15L68 20M56 17L52 20M28 32L31 36M75 17L80 20",1.25,cool);
    }

    // Petals are clipped to each shirt panel, including the moving sleeves.
    function flower(x,y,r,angle=0) {
      pivot(x,y,angle,r,r);
      for (let i=0;i<5;i++) {
        fill("M0 0C-3 -1 -6 -7 -3 -8Q-2 -11 1 -9Q6 -10 4 -5Z",scarlet);
        c.rotate(PI*.4);
      }
      dot(0,0,1.9,1.9,wine);
      back();
    }
    function maxLegs() {
      shape("M72 320L122 313L136 334Q167 337 161 358L156 364L69 364L65 344Z","#672e33");
      fill("M72 340L99 345L129 329L134 338L108 354L70 352Z","#3c1e2d");
      fill("M132 348L144 339Q155 340 157 348Z","#ba6250");
      fill("M68 351L158 351L156 362L70 362Z",ink);
      line("M73 355L155 355",2,"#995957");
      shape("M-14 319L32 320L43 340Q71 348 58 366L-17 366L-21 348Z","#672e33");
      fill("M-15 336L1 344L31 332L42 339L21 355L-16 354Z","#3c1e2d");
      fill("M39 345L28 351L55 353Q53 347 39 345Z","#ba6250");
      fill("M-18 351L59 355L57 364L-15 364Z",ink);
      line("M-14 355L54 358",2,"#995957");
      shape("M-10 195L116 197L117 239L128 283L124 306L132 325L105 335L71 332L67 314L71 308L54 250L36 296L41 305L34 334L8 340L-18 331L-12 308L-17 301L-9 247Z",denim);
      fill("M-8 199L113 209L114 230L74 244L90 295L101 304L83 300L78 312L107 328L74 329L70 315L75 309L54 244L32 295L37 306L31 332L12 335L23 320L13 315L26 311L25 293L31 246L10 232L-5 229Z",navy);
      fill("M-5 250L3 261L-8 303L1 310L-10 307ZM111 244L123 279L119 288L117 276Z",steel);
      line("M88 230L85 244L73 246M9 237L26 247M54 248L50 238M-14 324L7 331L33 326M73 324L101 328L126 319",2.8,ink);
    }
    function maxBody() {
      if (full) maxThrow();
      shape("M21 63L80 68L87 94L65 120L20 100Z",peach);
      const body = "M15 78L-5 90L-16 142L-20 204L-28 217L5 225Q73 237 132 214L128 202Q143 173 118 123L121 96L85 80L68 99L37 81Z";
      shape(body,red);
      c.save();
      c.clip(path(body));
      fill("M2 84L45 111L34 150L61 176L32 166L39 199L105 214L48 219L11 213L15 221L-29 219L-12 103Z",wine);
      fill("M107 114L120 129L131 164L114 148Z","#ef2e35");
      flower(37,111,1.35);
      flower(101,116,1.7,.5);
      flower(129,167,1.45);
      flower(52,163,1.8,.4);
      flower(5,181,1.8,-.5);
      flower(87,188,1.5,-.84);
      flower(121,217,1.7,-.15);
      flower(31,221,1.5);
      back();
      fill("M44 92L69 100L87 87L74 128Z",steel);
      fill("M50 94L68 98L83 89L76 102L58 108Z",denim);
      line("M74 126Q101 164 97 219",1.9,wine);
      for(let i=0;i<4;i++) dot(84+min(10,i*5),136+i*24,2.2,2.2,ink);
      shape("M18 70L32 71L55 96L75 125L40 107L26 112L29 98L13 88Z",red);
      fill("M21 76L38 88L59 110L36 98L36 103L18 87Z",scarlet);
      shape("M87 76L99 87L102 103L90 99L75 125L84 89Z",red);
      fill("M89 82L98 97L89 94L82 105Z",scarlet);
      if (swinging) return maxThrow(true);
      if (full) {
        pivot(0,123,.032*breath);
        c.translate(0,-123);
        shape("M-34 132L8 141L-2 163Q7 178 5 195L8 201L17 209Q21 217 15 221L9 218L5 232L-2 237L-22 235L-30 228L-33 215L-29 205L-42 171L-43 160Z",skin);
        fill("M-35 134L5 142L1 155L-19 151L-32 158L-34 169L-24 204L-29 216L-26 226L-16 230L5 227L1 233L-18 234L-27 228L-31 216L-27 206L-40 168Z",peach);
        fill("M-13 164L-7 168L0 189L-5 185Z",gold);
        line("M-3 161L-13 162L-7 166M-25 204L-16 202",1.75,rust);
        line("M10 218L4 214L4 209L-3 209M-18 234L-22 222M-9 235L-13 223M0 233L-4 223",2,rust);
        back();
      }
      const sleeve = "M13 83Q-27 72 -34 102L-48 141L7 156L24 116Q31 98 13 83Z";
      shape(sleeve,red);
      c.save();
      c.clip(path(sleeve));
      fill("M-45 125L-28 104L-31 118L-4 135L23 100L28 117L8 158L-50 141Z",wine);
      flower(-5,102,1.65,.5);
      flower(-30,135,1.75,-.4);
      line("M-45 133L11 148",2,wine);
      back();
    }
    // Far arm controls use a shoulder rotation and an absolute elbow angle.
    // Both gestures reach the gameplay effect's launch point halfway through.
    function pose(angles) {
      let i=1;
      while (i<angles.length-1 && action>angles[i][0]) i++;
      const [start,a1,b1] = angles[i-1], [end,a2,b2] = angles[i];
      const f = (action-start)/(end-start), smooth = f*f*(3-2*f);
      return [a1+(a2-a1)*smooth,b1+(b2-b1)*smooth];
    }
    function armAngles(near) {
      const {aim,lean,reach,recoil,attack,run,stride,jump,fall,land}=move;
      const winding = sin(PI*min(1,attack/.44)), swing=(near?1:-1)*stride;
      let a=near?1.93:1.09,b=near?1.36:1.48;
      a=mix(a,1.83-.91*swing,run);
      b=mix(b,.51-.94*swing,run);
      if(jump) {a=near?2.67:.88;b=near?1.88:-.79;}
      if(fall) {a=near?2.96:.41;b=near?2.46:.06;}
      if(jump || fall) b+=.11*sin(time*6.1)*(near?-1:1);
      a=mix(a,near?2.52:.59,land);
      b=mix(b,near?1.9:.12,land);
      if(near) {
        a=mix(a,2.22+.12*swing,.84*reach);
        b=mix(b,.77-.1*swing,.90*reach);
      } else {
        a=mix(a,aim-lean+(isMax ? .15 : .12)+.43*recoil+.64*winding,reach);
        b=mix(b,aim-lean-(isMax ? .1 : .12)-.54*recoil-.64*winding,reach);
      }
      return [a,b,near?b:mix(b,aim-lean-.12*recoil,reach)];
    }

    function castHand() {
      shape("M-9 -8L0 -12L9 -25Q16 -26 15 -19L11 -11L19 -20Q27 -23 25 -15L19 -5L24 -9Q31 -7 27 -1L20 9L6 14L-7 10Z",skin,3.3);
      fill("M-7 6L8 6L19 -1L23 -1L18 8L6 12L-7 9Z",peach);
      line("M8 -7L12 -10M14 2L20 -5M19 6L23 2",1.7,rust);
      const r=6+3*move.reach+sin(time*17);
      dot(24,0,r*1.5,r*1.5,"#37c5ff68");
      dot(24,0,r,r,"#5ffbff");
      dot(24,0,r*.53,r*.53,white);
    }
    function blaster() {
      // The fingers wrap over the grip, the index stays inside the guard.
      shape("M2 -13L10 -17L29 -7L22 17L3 18Z",navy,3.8);
      shape("M7 -13L37 -13L33 4L21 7L13 2Z",denim,3);
      fill("M20 -9L33 -9L30 1L21 2Z",ink);
      shape("M-8 -12Q1 -18 12 -11L28 -9L33 -5L30 -1L23 -2L23 12L16 17L6 16L-8 11Z",skin,3.6);
      fill("M-6 6L15 10L21 5L21 11L15 15L5 14L-6 11Z",peach);
      line("M21 -3L14 -4M23 3L14 2M22 9L13 7",2,rust);
      shape("M-5 -31L11 -36L38 -34L47 -28L79 -27L83 -23L83 -12L60 -11L50 -6L8 -8L-9 -18Z","#455471");
      fill("M-4 -18L12 -18L24 -23L49 -23L46 -10L10 -10Z",navy);
      fill("M-4 -29L13 -33L37 -31L43 -25L18 -27L13 -23L-3 -22Z","#baddf7");
      shape("M45 -31L65 -31L71 -26L66 -10L47 -10L41 -15Z","#fd762a",3.4);
      fill("M46 -28L64 -28L66 -24L45 -23Z","#ffc544");
      line("M53 -21L51 -14M60 -21L58 -14",2.6,wine);
      line("M8 -15L17 -15L24 -20L36 -19",3.3,"#ff9642");
      shape("M76 -27H85V-11H76Z",steel,3);
      fill("M81 -22H86V-16H81Z","#ffd85f");
    }

    function gwenPoint(near=false) {
      const casting = swinging && !near && move.attack>.16 && move.attack<.86;
      const [a,b,wrist] = swinging ? armAngles(near) : pose([
        [0, .76+.035*breath, 2.75+.035*breath], [.16, 1.11, 1.03], [.34, .54, -.67],
        [.5, .09, -.14], [.73, .09, -.14], [.88, .92, .42], [1, .76+.035*breath, 2.75+.035*breath]
      ]);
      pivot(near?31:76,105,a);
      // Palm, extended finger and curled knuckles.
      pivot(50,0,b-a);
      if (casting) {
        shape("M-6 -10L49 -8L51 10L-7 11Z",skin);
        fill("M-6 3L49 5L49 9L-6 10Z",peach);
        pivot(50,0,wrist-b);
        castHand();
        back();
      } else {
        const point = action > .24 && action < .87;
        shape(point ?
            "M-6 -10L38 -7L50 -12L60 -12L60 -8L52 -5L70 -6Q77 -6 76 0L71 2L58 3L55 13L40 14L33 8L-8 11Z" :
            "M-6 -10L38 -7L45 -13L59 -10L64 3L55 13L40 14L33 8L-8 11Z",skin);
        fill("M-3 3L34 4L40 10L53 9L53 11L42 12L33 7L-4 8Z",peach);
        line("M46 2L57 3M46 7L56 8",1.85,rust);
      }
      back();
      shape("M-11 -6Q-6 -16 10 -15L53 -12L53 13L6 17Q-16 15 -11 -6Z",blue);
      fill("M1 9L20 8L45 4L36 10L51 6L51 11L6 15Z",sea);
      fill("M-3 -10L12 -13L44 -11L10 -7Z",sky);
      line("M46 -11L46 11",2,ink);
      back();
    }

    // Keep a single continuous skin outline across the two bones. The upper
    // arm extends below the shirt cuff so the elbow stays visible when bent.
    function maxThrow(near=false) {
      const idle = .045 * breath;
      let a,b,wrist;
      if (swinging) [a,b,wrist] = armAngles(near);
      else {
        [a,b] = pose([
          [0,1.04+idle,1.44+idle],[.12,.94,.5],[.3,.36,-1.08],
          [.405,-.13,-1.15],[.5,-.03,-.09],[.62,.28,.36],
          [.84,.97,1.18],[1,1.04+idle,1.44+idle]
        ]);
        [wrist] = pose([
          [0,1.35+idle,0],[.12,.34,0],[.32,-.24,0],[.41,-.23,0],
          [.5,0,0],[.68,.56,0],[.84,1.13,0],[1,1.35+idle,0]
        ]);
      }
      const upper = "M25 -22L67 -18Q84 -17 84 0Q84 18 66 18L25 22Z",
        fore = "M0 -18Q16 -20 30 -16L54 -12L57 12L23 18L0 18Q-18 17 -18 0Q-18 -16 0 -18Z";
      pivot(near?3:103,105,a);
      shape(upper, skin);
      pivot(66,0,b-a);
      shape(fore, skin);
      back();
      fill(upper, skin);
      fill("M31 -19L56 -18L50 5L68 17L40 19L33 11Z",peach);
      pivot(66,0,b-a);
      fill(fore, skin);
      fill("M-16 -1Q-8 12 14 11L54 7L54 11L25 17L1 17Q-15 15 -16 -1Z",peach);
      fill("M3 -16Q15 -18 33 -13L12 -10Z",gold);
      if (a-b > .42) line("M6 -17L12 -9M4 -12L7 -8",1.5,rust);
      pivot(54,0,wrist-b);
      if (swinging && !near && move.attack>.09 && move.attack<.94) blaster();
      else if (action > 0 && action < .5) {
        // Open palm under the case, knuckles behind, thumb in front.
        shape("M-9 -10Q-3 -14 3 -12L17 -6L32 -8L43 -14Q51 -13 48 -5L42 6L30 13L12 15L2 12L-9 11",skin);
        fill("M-10 7L12 10L35 5L47 -5L40 5L29 11L13 13L-8 10Z",peach);
        shape("M-3 -32L36 -32L39 -29L39 -2L36 1L-3 1L-6 -2L-6 -29Z",white,3.5);
        fill("M-4 -7L37 -7L37 -1L-4 -1Z","#a8c6da");
        fill("M13 -27H21V-19H29V-11H21V-4H13V-11H5V-19H13Z","#14a456");
        shape("M-10 -8Q-7 -16 3 -17L8 -16Q12 -11 5 -8L4 -4L7 3L0 7L-9 6",skin,2.7);
        fill("M-13 -6L-7 -9L-3 3L-7 8L-13 6Z",skin);
        fill("M4 -8Q1 1 8 2L4 6L0 1Z",peach);
        shape("M15 12L21 4L33 2L36 -6Q40 -11 45 -7L44 3L35 12L26 14",skin,2.7);
        line("M24 9L36 6L40 1M31 11L38 9",1.35,rust);
      } else if (action >= .5 && action < .83) {
        shape("M-8 -11L3 -11L14 -22Q20 -24 22 -17L16 -8L40 -11Q46 -10 43 -5Q50 -4 47 1L42 4Q45 8 36 10L29 14L12 14L-8 11",skin);
        fill("M-9 6L16 8L38 5L33 9L28 12L14 12L-9 10Z",peach);
        line("M42 -5L25 -3M42 4L24 3M35 10L23 9M13 -6L7 -1",1.8,rust);
      } else {
        shape("M-9 -11L2 -13L13 -18Q20 -19 20 -13L27 -8L29 6L21 14L9 15L-8 11",skin);
        fill("M-8 7L12 10L26 6L20 12L11 13L-8 10Z",peach);
        line("M19 -13L11 -6L13 1M26 -4L21 -1M28 4L21 7",1.9,rust);
      }
      back();
      back();
      const sleeve = "M-19 -18Q-8 -35 12 -28L43 -23L44 22L7 29L-20 15Z";
      shape(sleeve,red);
      c.save();
      c.clip(path(sleeve));
      fill("M0 12L29 6L39 10L44 1L44 22L3 27Z",wine);
      flower(16,-10,1.6,.53);
      flower(36,18,1.15,.3);
      line("M36 -24L37 24",2,wine);
      back();
      back();
    }

    c.save();
    c.lineCap = c.lineJoin = "round";
    if (full) {
      const height = isMax ? 368 : 327, scale = (isMax ? 84 : 62)/(height-4);
      c.scale(scale,scale);
      c.translate(-55,-height);
      if (animated) {
        if (move.run || move.jump || move.fall || move.land) articulatedLegs();
        else if (isMax) maxLegs();
        else gwenLegs();
        c.translate(55,move.hip+move.bob);
        c.rotate(move.lean);
        c.translate(-55,-move.hip);
      } else if (isMax) maxLegs();
      else gwenLegs();
    } else {
      c.beginPath();
      c.rect(0,0,120,120);
      c.clip();
      if (isMax) c.translate(4,0);
      else {
        c.translate(10,1);
        c.scale(.91,.91);
      }
    }

    if (!animated) c.translate(0,breath*(full ? 1.5 : .6));
    if (isMax) maxBody();
    else gwenBody();
    const tilt = sin(action * PI) * (isMax ? .068 : -.1) - move.lean*.62 + move.reach*move.aim*.25 + .04*move.land;
    pivot(54,77+breath*.75+raise*.65,tilt+.015*sin(time*2.3)+.032*raise);
    c.translate(-54,-77);
    if (isMax) maxHead();
    else gwenHead();
    back();
    back();
  }
  window.paintFamily = (ctx,who,t,talking) => paint(ctx,who,t,talking,false);
  window.paintFamilyFull = (ctx,who,t,talking,action=0,motion=null) => paint(ctx,who,t,talking,true,action,motion);
})();
