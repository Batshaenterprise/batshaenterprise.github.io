/* A lightweight perspective renderer for the landing-page flock. No libraries or remote assets. */
(() => {
  const TAU = 2*Math.PI;
  const rand = (a,b) => a+Math.random()*(b-a);
  const range = n => Array.from({length:n},(_,i)=>i);
  const color = {body:[128,99,74], belly:[176,157,132], head:[120,108,94],
    wing:[137,104,78], feather:[96,75,59], tip:[67,54,48], tail:[98,79,65], bill:[51,44,41], eye:[30,26,24]};
  const body=[];
  const tri = (into,a,b,c,tone) => into.push([a,b,c,tone]);
  const quad = (into,a,b,c,d,tone) => {tri(into,a,b,c,tone);tri(into,a,c,d,tone);};

  function ellipsoid(center,size,tone,lower=tone,rows=6,cols=12) {
    const points=range(rows+1).map(i=>range(cols).map(j=>{
      const a=i*Math.PI/rows, b=j*TAU/cols;
      return [center[0]+size[0]*Math.sin(a)*Math.cos(b), center[1]+size[1]*Math.cos(a), center[2]+size[2]*Math.sin(a)*Math.sin(b)];
    }));
    for (let i=0;i<rows;i++) for(let j=0;j<cols;j++){
      const k=(j+1)%cols;
      quad(body,points[i][j],points[i][k],points[i+1][k],points[i+1][j],i>=rows*.57?lower:tone);
    }
  }
  ellipsoid([0,-.015,-.04],[.31,.32,.65],color.body,color.belly);
  ellipsoid([0,.135,.49],[.205,.216,.265],color.head,color.belly,5,10);
  ellipsoid([-.111,.187,.65],[.035,.032,.039],color.eye,color.eye,3,6);
  ellipsoid([.111,.187,.65],[.035,.032,.039],color.eye,color.eye,3,6);
  quad(body,[-.08,.12,.68],[.08,.12,.68],[.043,.07,.94],[-.043,.07,.94],color.bill);
  tri(body,[-.08,.12,.68],[0,.02,.70],[0,.064,.98],color.bill);
  tri(body,[.08,.12,.68],[0,.02,.70],[0,.064,.98],color.bill);
  ellipsoid([0,-.075,.53],[.13,.105,.164],[60,48,41],[67,54,45],4,9);
  for(const side of [-1,1]) for(let i=0;i<4;i++){
    const x=side*(.025+i*.055);
    quad(body,[x,-.014,-.57],[x+side*.061,-.02,-.60],[x*1.8+side*.098,-.07,-.96+i*.05],[x*1.8,-.055,-1.02+i*.048],color.tail);
  }

  function wingShape() {
    const faces=[];
    const leading=[[.14,.015,.34],[.53,.08,.33],[.97,.11,.19],[1.45,.09,.14],[1.84,.01,.03],[2.22,-.04,-.11],[2.46,-.09,-.28]];
    const trailing=[[.13,-.015,-.17],[.51,0,-.31],[.95,.035,-.30],[1.37,.018,-.25],[1.77,-.05,-.30],[2.18,-.09,-.31],[2.46,-.09,-.28]];
    for(let i=0;i<leading.length-1;i++) {
      quad(faces,leading[i],leading[i+1],trailing[i+1],trailing[i],i<3?color.wing:color.feather);
      const a=leading[i], b=leading[i+1], c=trailing[i+1], d=trailing[i];
      quad(faces,[a[0],a[1]-.06,a[2]],[d[0],d[1]-.045,d[2]],[c[0],c[1]-.045,c[2]],[b[0],b[1]-.05,b[2]],color.belly);
    }
    for(let i=0;i<10;i++){
      const x=.48+i*.165, l=.42+.17*Math.sin(i*.32);
      const a=[x,-.025,-.23],b=[x+.17,-.025,-.20],c=[x+.28,-.12,-.24-l],d=[x+.18,-.135,-.26-l];
      quad(faces,a,b,c,d,i>6?color.tip:color.feather);
      tri(faces,d,c,[x+.26,-.13,-.29-l],color.tip);
    }
    return faces;
  }
  const wing=wingShape();
  const rotX = ([x,y,z],a) => [x,Math.cos(a)*y-Math.sin(a)*z,Math.sin(a)*y+Math.cos(a)*z];
  const rotY = ([x,y,z],a) => [Math.cos(a)*x+Math.sin(a)*z,y,-Math.sin(a)*x+Math.cos(a)*z];
  const rotZ = ([x,y,z],a) => [Math.cos(a)*x-Math.sin(a)*y,Math.sin(a)*x+Math.cos(a)*y,z];
  const xyz = (a,b,c,t) => (1-t)**2*a+2*t*(1-t)*b+t*t*c;
  const mix = (a,b,t) => a+(b-a)*t;
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];

  function wingPoint(p,side,flap,twist) {
    const wrist=.97;
    const out=Math.max(0,p[0]-wrist);
    const bent=out?[wrist+out*Math.cos(twist),p[1]+out*Math.sin(twist),p[2]-out*.11]:p;
    const q=rotZ([bent[0]-.16,bent[1],bent[2]],flap);
    return [side*(q[0]+.16),q[1],q[2]];
  }

  const PASS_MS=20500;
  const ease = (low,high,value) => {
    const q=Math.max(0,Math.min(1,(value-low)/(high-low)));
    return q*q*(3-2*q);
  };

  function render(ctx,bird,t,w,h) {
    const [x,y,z]=bird.route;
    const pos=[xyz(...x,t)*w,xyz(...y,t)*h,xyz(...z,t)];
    const tangent=([a,b,c]) => 2*((1-t)*(b-a)+t*(c-b));
    const heading=[tangent(x),tangent(y),tangent(z)];
    const yaw=Math.atan2(heading[0],heading[2]*2);
    const seconds=t*bird.duration/1000;
    const phase=(seconds*bird.rate+bird.phase)*TAU;
    const stroke=Math.sin(phase)+.15*Math.sin(phase*2);
    const group=(seconds/bird.period+bird.phase)%1;
    // Short wingbeat groups flow into tucked bounds; both ends have zero slope.
    const beat=ease(.01,.13,group)*(1-ease(.57,.82,group));
    const flap=mix(-.38,stroke*.70,beat);
    const twist=beat*.23*Math.sin(phase-.78);
    const pitch=Math.atan2(heading[1]*h,Math.hypot(heading[0]*w,heading[2]*110))-.045*beat;
    const bank=bird.direction*(bird.bank*Math.sin(t*TAU-.68)+.055*Math.sin(seconds*TAU*.54+bird.phase));
    pos[1]+=.62*Math.sin(phase)*beat+.8*Math.sin(group*TAU);
    const scale=bird.scale*(w<660?.73:1)*mix(.87,1.06,pos[2]);
    const alpha=ease(0,.08,t)*(1-ease(.91,1,t))*.84;
    const draw=[];
    function transform(p) { return rotY(rotX(rotZ(p,bank),pitch),yaw); }
    function add(faces, mapper) {
      for(const [a,b,c,tone] of faces){
        const A=transform(mapper(a)), B=transform(mapper(b)), C=transform(mapper(c));
        const U=sub(B,A), V=sub(C,A);
        const n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];
        const l=Math.hypot(...n);
        if(l<.0001) continue;
        const light=.75+.28*Math.abs((n[0]*-.23+n[1]*.91+n[2]*.3)/l);
        const depth=(A[2]+B[2]+C[2])/3;
        draw.push({A,B,C,tone,light,depth});
      }
    }
    add(body,p=>p);
    for(const side of [-1,1]) add(wing,p=>wingPoint([p[0]*mix(.29,.76,beat),p[1],p[2]-Math.max(0,p[0]-.8)*(.38*(1-beat))],side,flap,twist));
    draw.sort((a,b)=>a.depth-b.depth);
    const project=p=>{
      const perspective=5.9/(5.9-p[2]);
      return [pos[0]+p[0]*scale*perspective,pos[1]-p[1]*scale*perspective];
    };
    ctx.globalAlpha=alpha;
    for(const {A,B,C,tone,light} of draw) {
      const a=project(A), b=project(B), c=project(C);
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();
      const shade="rgb("+tone.map(x=>Math.round(x*light)).join(",")+")";
      ctx.fillStyle=shade;
      ctx.strokeStyle=shade;
      ctx.lineWidth=.38;
      ctx.fill();ctx.stroke();
    }
    ctx.globalAlpha=1;
  }

  function launch(i,pass,bands) {
    const lane=i%3;
    const direction=(lane===2?-1:1)*(pass%2?-1:1);
    const px=x=>direction>0 ? x : 1-x;
    const offset=rand(-.042,.052)+Math.floor(i/3)*.064;
    const focus=lane===1 ? (bands?.logo??.28) : lane===2 ? (bands?.path??.46) : .17;
    const route=[
      [px(rand(-.13,-.055)),px(rand(.34,.68)),px(rand(1.055,1.14))],
      [focus-.07+offset,focus+.065+offset,focus-.03+offset],
      [rand(.28,.55),rand(.43,.72),rand(.40,.67)]
    ];
    const delay=i*rand(480,840)+rand(30,290);
    return {route,delay,duration:rand(.88,1)*PASS_MS-delay,
      direction,scale:rand(4.5,6.2),bank:rand(.14,.23),phase:rand(.13,.91),
      rate:rand(8.1,9.6),period:rand(.74,1.0)};
  }
  function newFlock(width,pass,bands,last) {
    const min=width<660?3:4, max=width<660?6:8;
    let n=min+Math.floor(Math.random()*(max-min+1));
    if(n===last)n=n===max?min:n+1;
    return range(n).map(i=>launch(i,pass,bands));
  }

  window.createBatshasBirds = canvas => {
    const ctx=canvas?.getContext("2d");
    if(!ctx)return null;
    let pass=0,bands=null,flock=[];
    const rhythm=PASS_MS+950;
    let w=0,h=0,frame=0,previous=null,elapsed=0,lastPaint=-100,playing=false;
    function paint(){
      if(!w || !h)return;
      ctx.clearRect(0,0,w,h);
      const count=Math.min(w<660?6:8,flock.length);
      for(let i=0;i<count;i++){
        const bird=flock[i], t=(elapsed-bird.delay)/bird.duration;
        if(t>0 && t<1)render(ctx,bird,t,w,h);
      }
    }
    function resize(){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width || !rect.height)return;
      const ratio=Math.min(devicePixelRatio,1.55);
      w=rect.width; h=rect.height;
      const hero=canvas.closest(".hero-top");
      const mark=hero.querySelector(".bat-lockup-type")||hero.querySelector(".hero-logo");
      const visible=[...hero.querySelectorAll(".bat-journey-map")].find(el=>el.getClientRects().length);
      const normalize=el=>{
        if(!el)return null;
        const v=el.getBoundingClientRect();
        return Math.max(.11,Math.min(.74,(v.top+v.height/2-rect.top)/h));
      };
      bands={logo:normalize(mark)||.27,path:normalize(visible)};
      if(!flock.length)flock=newFlock(w,pass,bands,0);
      canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      paint();
    }
    new ResizeObserver(resize).observe(canvas);
    resize();
    function tick(now){
      frame=0;
      if(!playing)return;
      if(previous!==null)elapsed+=now-previous;
      previous=now;
      if(elapsed>=rhythm){
        elapsed%=rhythm;
        pass++;
        flock=newFlock(w,pass,bands,flock.length);
        lastPaint=-100;
      }
      if(elapsed-lastPaint>=31){paint();lastPaint=elapsed;}
      frame=requestAnimationFrame(tick);
    }
    return {setPlaying(on){
      const next=Boolean(on);
      if(next===playing)return;
      playing=next;previous=null;
      if(playing)frame=requestAnimationFrame(tick);
      else {
        if(frame){cancelAnimationFrame(frame);frame=0;}
        if(w && h)ctx.clearRect(0,0,w,h);
      }
    }};
  };
})();
