(() => {
  const main = document.querySelector("main");
  const nav = document.querySelector(".site-header .nav");
  if (!main) return;
  main.id ||= "main-content";
  main.tabIndex = -1;
  const skip = document.createElement("a");
  skip.className = "skip-to-main";
  skip.href = "#" + main.id;
  skip.textContent = "Skip to main content";
  document.body.prepend(skip);
  skip.addEventListener("click", () => main.focus({preventScroll:true}));

  const section = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.body.classList.toggle("is-home-page", section === "index.html");
  const portalPages = ["login.html", "register.html", "profile.html", "admin.html"];
  const current = portalPages.includes(section) ? "learners.html" : section;
  const active = (a) => {
    const match = a.getAttribute("href") === current;
    if (match) a.setAttribute("aria-current", section === current ? "page" : "location");
    else a.removeAttribute("aria-current");
    a.classList.toggle("active", match);
  };
  const menuLinks = nav?.querySelector(".nav-links");
  function playLogoCube(mark) {
    if (!window.DOMMatrix) return;
    const mobileBanner = mark.classList.contains("bat-large-mark") && matchMedia("(max-width: 640px), (pointer: coarse)").matches;
    const animate = Boolean(mark.animate)
      && matchMedia("(prefers-reduced-motion: no-preference)").matches
      && (!mobileBanner || scrollY <= 1);
    const scene = document.createElement("span");
    scene.className = "bat-cube-scene";
    scene.setAttribute("aria-hidden", "true");
    const pitch = 11;
    const faces = [
      ["front","z",1,"rotateY(0deg)"],["back","z",-1,"rotateY(180deg)"],
      ["right","x",1,"rotateY(90deg)"],["left","x",-1,"rotateY(-90deg)"],
      ["top","y",-1,"rotateX(90deg)"],["bottom","y",1,"rotateX(-90deg)"]
    ];
    const blocks = [];
    for (const x of [-1,0,1]) for (const y of [-1,0,1]) for (const z of [-1,0,1]) {
      if (!(x || y || z)) continue;
      const at = {x,y,z};
      const el = document.createElement("span");
      el.className = "bat-cubie";
      for (const [face, axis, side, transform] of faces) {
        const tile = document.createElement("span");
        const exposed = at[axis] === side;
        if(exposed && face === "left")continue;
        tile.className = "bat-cube-tile" + (exposed ? " tile-" + face : "");
        tile.style.transform = transform + " translateZ(5.5px)";
        if (face === "front" && exposed) tile.style.backgroundPosition = (x+1)*50 + "% " + (y+1)*50 + "%";
        el.append(tile);
      }
      blocks.push({el, pose:new DOMMatrix().translate(x*pitch,y*pitch,z*pitch)});
      scene.append(el);
    }
    const transforms = {
      x: angle => new DOMMatrix().rotate(angle,0,0),
      y: angle => new DOMMatrix().rotate(0,angle,0),
      z: angle => new DOMMatrix().rotate(0,0,angle)
    };
    const layerTurn = async (axis, layer, angle, animate) => {
      const translation = {x:"m41", y:"m42", z:"m43"}[axis];
      const members = blocks.filter(({pose}) => Math.round(pose[translation]/pitch) === layer);
      if (animate) await Promise.all(members.map(({el,pose}) => {
        const spin = "rotate" + axis.toUpperCase();
        const turn = el.animate([
          {transform:spin+"(0deg) "+pose},
          {transform:spin+"("+angle+"deg) "+pose}
        ],{duration:365,easing:"cubic-bezier(.45,.05,.29,1)",fill:"forwards"});
        return turn.finished.then(() => turn);
      })).then(turns => {
        for (const block of members) {
          block.pose = transforms[axis](angle).multiply(block.pose);
          block.el.style.transform = block.pose.toString();
        }
        for (const turn of turns) turn.cancel();
      });
      else for (const block of members) {
        block.pose = transforms[axis](angle).multiply(block.pose);
        block.el.style.transform = block.pose.toString();
      }
    };
    const moves = [["x",1,90],["y",-1,-90],["z",1,90],["x",0,-90]];
    const destination=mark.querySelector(".bat-cube-well") || mark;
    const makeFace = ([face,,,transform]) => {
      const side=document.createElement("span");
      side.className="bat-solved-face sl-"+face;
      side.style.transform=transform+" translateZ(16.5px)";
      for(let i=0;i<9;i++){
        const sticker=document.createElement("span");
        sticker.className="bat-solved-sticker"+(face==="front"?" bat-solved-front-tile":"");
        if(face==="front")sticker.style.backgroundPosition=(i%3)*50+"% "+Math.floor(i/3)*50+"%";
        side.append(sticker);
      }
      return side;
    };
    const green=makeFace(faces.find(face=>face[0]==="left"));
    scene.append(green);
    const startScrollY = scrollY;
    const stopOnScroll = () => {
      if (Math.abs(scrollY - startScrollY) <= 1) return;
      // Keep the mobile banner stable while its page is moving.
      scene.getAnimations({subtree:true}).forEach(animation => animation.cancel());
      buildSolved();
    };
    const buildSolved = () => {
      if (mobileBanner) removeEventListener("scroll", stopOnScroll);
      if (scene.classList.contains("bat-cube-solved")) return;
      scene.replaceChildren(green,...faces.filter(face=>face[0]!=="left").map(makeFace));
      scene.classList.add("bat-cube-solved");
    };
    (async () => {
      if (animate) for (const move of moves) await layerTurn(...move,false);
      else buildSolved();
      destination.append(scene);
      mark.classList.add("bat-cube-present");
      if (animate) {
        if (mobileBanner) {
          addEventListener("scroll", stopOnScroll, {passive:true});
          if (Math.abs(scrollY - startScrollY) > 1) {
            buildSolved();
            return;
          }
        }
        scene.animate([
          {transform:"rotateX(-20deg) rotateY(31deg)"},
          {transform:"rotateX(-27deg) rotateY(24deg)",offset:.45},
          {transform:"rotateX(-22deg) rotateY(31deg)"}
        ],{duration:1480,easing:"ease-in-out"});
        for (const [axis,layer,angle] of moves.slice().reverse()) await layerTurn(axis,layer,-angle,true);
        buildSolved();
      }
    })().catch(() => buildSolved());
  }

  if (main.querySelector(".bat-journey-map")) {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sky = main.querySelector(".bat-real-flock");
    const skyMotion = new Set();
    let cloudsStarted=false;
    const routes = [...main.querySelectorAll(".bat-journey-map")].map(group=>setupJourney(group,preference));
    const birds=window.createBatshasBirds?.(sky?.querySelector("canvas"));
    const skyControl=main.parentElement.querySelector("[data-sky-motion]");
    let heroInView=true, birdsAllowed=true;
    if (skyControl && birds) {
      skyControl.hidden=false;
      skyControl.addEventListener("click",()=>{
        birdsAllowed=!birdsAllowed;
        skyControl.setAttribute("aria-pressed",String(birdsAllowed));
        skyControl.textContent=birdsAllowed?"Sky motion on":"Sky motion off";
        sync();
      });
    }
    if(sky && "IntersectionObserver" in window) new IntersectionObserver(entries=>{
      heroInView=entries.some(entry=>entry.isIntersecting);
      sync();
    }).observe(sky);
    const mountains=main.querySelector(".bat-mountains");
    let parallaxPending=false;
    function updateMountains(){
      parallaxPending=false;
      if(!mountains || !moving())return;
      const y=Math.min(scrollY,innerHeight);
      mountains.style.setProperty("--ridge-far",-y*.044+"px");
      mountains.style.setProperty("--ridge-mid",-y*.024+"px");
      mountains.style.setProperty("--ridge-near",-y*.009+"px");
    }
    addEventListener("scroll",()=>{if(!parallaxPending && moving()){parallaxPending=true;requestAnimationFrame(updateMountains);}}, {passive:true});
    const between = (a,b) => a + Math.random()*(b-a);
    const moving = () => !preference.matches && !document.hidden;

    const skyMoving=()=>moving() && heroInView && birdsAllowed;

    function drift(cloud,index,first) {
      const w=sky.clientWidth, h=sky.clientHeight;
      if(!w || !h)return;
      const y=(.035+index*.064+between(-.018,.018))*h;
      const scale=[1.16,.80,1.01,.68][index]*between(.9,1.08);
      const width=cloud.offsetWidth*scale;
      const start=first?w*[.05,.48,.72,.24][index]:-width-25;
      const finish=w+25;
      const speed=[17,10,24,13][index]*(w<660?.76:1)*between(.92,1.08);
      const dur=Math.max(1250,(finish-start)*1000/speed);
      const shape=(x,top)=>"translate3d("+x+"px,"+top+"px,0) scale("+scale+")";
      const opacity=[.74,.66,.82,.69][index];
      const run=cloud.animate([
        {transform:shape(start,y),opacity:first?opacity:0},
        {transform:shape(start+(finish-start)*.12,y+1),opacity,offset:.12},
        {transform:shape(start+(finish-start)*.89,y+between(-3,4)),opacity,offset:.89},
        {transform:shape(finish,y+between(-4,5)),opacity:0}
      ],{duration:dur,easing:"linear",fill:"both"});
      skyMotion.add(run);
      if(!skyMoving())run.pause();
      run.finished.then(()=>{
        skyMotion.delete(run);
        run.cancel();
        if(!preference.matches)drift(cloud,index,false);
      }).catch(()=>skyMotion.delete(run));
    }

    const startSky = () => {
      if(!sky || !sky.animate || cloudsStarted || !skyMoving())return;
      cloudsStarted=true;
      sky.querySelectorAll(".bat-cloud").forEach((cloud,i)=>drift(cloud,i,true));
    };
    const sync = () => {
      const enabled=moving(), skyEnabled=skyMoving();
      if(preference.matches){
        for(const run of skyMotion)run.cancel();
        skyMotion.clear();
        cloudsStarted=false;
      } else {
        for(const run of skyMotion) if(run.playState!=="finished")skyEnabled?run.play():run.pause();
        if(skyEnabled)startSky();
      }
      birds?.setPlaying(skyEnabled);
      if(skyControl)skyControl.hidden=preference.matches || !birds;
      if(enabled)updateMountains();
      routes.forEach(route=>route.sync(enabled));
    };
    document.addEventListener("visibilitychange", sync);
    preference.addEventListener("change", sync);
    sync();
  }


  function setupJourney(group, reduced) {
    const steps=[...group.querySelectorAll("button[data-stage]")];
    const content=group.querySelector(".bat-stage-content");
    const title=content.querySelector("strong");
    const copy=content.querySelector("p");
    const graph=group.querySelector(".bat-journey-graph");
    const guide=graph.querySelector(".bat-graph-guide");
    const trail=graph.querySelector(".bat-graph-trail");
    const cursor=graph.querySelector("circle");
    const fractions=[0,.31,.57,.85,1];
    const duration=4050;
    let current=-1, elapsed=0, started=null, frame=0, play=false, manual=false, length=0, stops=[];
    function describe(index,announce=false) {
      if(index===current)return;
      current=index;
      steps.forEach((button,i)=>{
        button.setAttribute("aria-pressed",String(i===index));
        button.closest("li").classList.toggle("is-reached",i<=index);
      });
      content.setAttribute("aria-live",announce?"polite":"off");
      title.textContent=steps[index].querySelector("strong").textContent;
      copy.textContent=steps[index].dataset.stage;
      if(!reduced.matches) {
        content.getAnimations().forEach(a=>a.cancel());
        content.animate([{opacity:.62,transform:"translateY(4px)"},{opacity:1,transform:"none"}],{duration:250,easing:"ease-out"});
      }
    }
    function paint(pos) {
      if(!length)return;
      const step=fractions.slice(0,4).reduce((last,f,i)=>pos>=f?i:last,0);
      if(!manual)describe(step);
      const a=Math.min(2,step);
      const local=Math.min(1,Math.max(0,(pos-fractions[a])/(fractions[a+1]-fractions[a])));
      const eased=local*local*(3-2*local);
      const visible=manual?stops[current]:stops[a]+(stops[a+1]-stops[a])*eased;
      trail.setAttribute("stroke-dasharray",length+" "+length);
      trail.setAttribute("stroke-dashoffset",length-visible);
      const point=guide.getPointAtLength(visible);
      cursor.setAttribute("cx",point.x);
      cursor.setAttribute("cy",point.y);
      cursor.style.opacity=pos>=1||reduced.matches||manual?"0":"1";
    }
    function measure() {
      const bounds=graph.getBoundingClientRect();
      if(!bounds.width || !bounds.height){length=0;return;}
      graph.setAttribute("viewBox","0 0 "+bounds.width+" "+bounds.height);
      const mid=step=>{
        const b=step.querySelector(".bat-stop-name").getBoundingClientRect();
        return [(b.x+b.width/2-bounds.x).toFixed(2),(b.y+b.height/2-bounds.y).toFixed(2)];
      };
      let d="",acc=[];
      steps.forEach((step,i)=>{
        d+=(i?" L ":"M ")+mid(step).join(" ");
        guide.setAttribute("d",d);
        acc.push(guide.getTotalLength());
      });
      trail.setAttribute("d",d);
      stops=acc;length=acc[acc.length-1];
      paint(reduced.matches?0:Math.min(1,elapsed/duration));
      if(play && !manual && !frame && elapsed<duration)frame=requestAnimationFrame(tick);
    }
    function tick(now) {
      frame=0;
      if(!play || manual || reduced.matches || !length)return;
      if(started===null)started=now-elapsed;
      elapsed=Math.min(duration,now-started);
      paint(elapsed/duration);
      if(elapsed<duration)frame=requestAnimationFrame(tick);
    }
    steps.forEach((button,i)=>button.addEventListener("click",()=>{
      manual=true;
      if(frame){cancelAnimationFrame(frame);frame=0;}
      describe(i,true);paint(0);
    }));
    describe(0);
    if("ResizeObserver" in window)new ResizeObserver(measure).observe(group);
    else addEventListener("resize",measure,{passive:true});
    measure();
    return {sync(enabled) {
      play=enabled;started=null;
      if(!enabled && frame){cancelAnimationFrame(frame);frame=0;}
      if(enabled && !manual && !frame && elapsed<duration)frame=requestAnimationFrame(tick);
    }};
  }
  document.querySelectorAll("img.brand-icon, img.hero-logo, img[data-brand-mark]").forEach(mark => {
    const wrapper=document.createElement("span");
    const large=mark.classList.contains("hero-logo");
    wrapper.className=large?"bat-large-mark":"brand-mark";
    if (mark.classList.contains("brand-icon") && mark.closest(".brand")?.querySelector(".brand-text")) mark.alt="";
    mark.before(wrapper);
    wrapper.append(mark);
    if (large) {
      const lockup=document.createElement("span");
      lockup.className="bat-large-lockup";
      lockup.setAttribute("aria-hidden","true");
      const well=document.createElement("span");
      well.className="bat-cube-well";
      const type=document.createElement("span");
      type.className="bat-lockup-type";
      for (const [tag,label] of [["strong","Batshas"],["span","Holdings & Enterprises"],["small","Building Skills. Growing Communities."]]) {
        const part=document.createElement(tag);
        part.textContent=label;
        type.append(part);
      }
      lockup.append(well,type);
      wrapper.append(lockup);
    }
    if ("IntersectionObserver" in window) {
      const watch=new IntersectionObserver(entries=>{
        if (!entries.some(entry=>entry.isIntersecting)) return;
        watch.disconnect();
        playLogoCube(wrapper);
      });
      watch.observe(wrapper);
    } else playLogoCube(wrapper);
  });
  if (nav && menuLinks) {
    nav.setAttribute("aria-label","Main navigation");
    const brand=nav.querySelector("a.brand[href]");
    if(brand && section==="index.html")brand.setAttribute("aria-current","page");
    menuLinks.querySelectorAll("a[href]").forEach(active);
    const profileURL = "https://portal.batshaenterprise.co.za/profile.html";
    const desktopProfile = document.createElement("a");
    desktopProfile.href = profileURL;
    desktopProfile.className = "bat-profile-link";
    desktopProfile.style.gap = ".4rem";
    desktopProfile.style.whiteSpace = "nowrap";
    const userPath = "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1Z";
    const userIcon = document.createElementNS("http://www.w3.org/2000/svg","svg");
    for (const [key,value] of Object.entries({viewBox:"0 0 24 24",width:"20",height:"20",
      fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round",
      "stroke-linejoin":"round","aria-hidden":"true",focusable:"false"})) userIcon.setAttribute(key,value);
    const outline = document.createElementNS(userIcon.namespaceURI,"path");
    outline.setAttribute("d",userPath);
    userIcon.append(outline);
    desktopProfile.append(userIcon,document.createTextNode("My Profile"));
    if (section === "profile.html") desktopProfile.setAttribute("aria-current","page");
    let syncAccountNav = () => {};
    let pendingCheck;
    async function syncSession() {
      pendingCheck?.abort();
      const check = new AbortController();
      pendingCheck = check;
      const timeout = setTimeout(() => check.abort(),60000);
      let signedIn = false;
      try {
        const response = await fetch("https://portal.batshaenterprise.co.za/api/portal/session", {
          credentials:"include", cache:"no-store", redirect:"error", signal:check.signal
        });
        signedIn = response.ok && (await response.json()).authenticated === true;
      } catch {
        // A failed check never grants access or displays a cached account.
      } finally {
        clearTimeout(timeout);
      }
      if (pendingCheck !== check) return;
      pendingCheck = null;
      if (signedIn && !desktopProfile.isConnected) menuLinks.append(desktopProfile);
      if (!signedIn) desktopProfile.remove();
      syncAccountNav(signedIn);
    }
    if (location.origin === "https://batshaenterprise.co.za") {
      void syncSession();
      addEventListener("pageshow",event => { if (event.persisted) void syncSession(); });
      document.addEventListener("visibilitychange",() => {
        if (document.visibilityState === "visible") void syncSession();
      });
    }
    if (typeof HTMLDialogElement !== "undefined" && HTMLDialogElement.prototype.showModal) {
      const icons = {
        Home: "M3 11 12 4l9 7 M5 10v10h5v-6h4v6h5V10",
        Services: "M5 5h14v15H5z M8 9h8 M8 13h8 M8 17h5",
        Learners: "m2 9 10-5 10 5-10 5-10-5Z M6 11v5c4 3 8 3 12 0v-5",
        Projects: "M4 8h6l2 2h8v10H4z M4 8V5h6l2 3h8v2",
        "My Profile": userPath,
        More: "M4 6h16 M4 12h16 M4 18h16",
        About: "M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M5 20v-2c0-3 3-5 7-5s7 2 7 5v2",
        Compliance: "m12 3 7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4",
        Contact: "M4 6h16v12H4z M4 7l8 6 8-6"
      };
      const icon = (type) => {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns,"svg");
        svg.setAttribute("viewBox","0 0 24 24");
        svg.setAttribute("aria-hidden","true");
        svg.setAttribute("class","bat-dock-icon");
        const path = document.createElementNS(ns,"path");
        path.setAttribute("d",icons[type]);
        svg.append(path);
        return svg;
      };
      const item = (label, href) => {
        const el = document.createElement(href ? "a" : "button");
        if (href) { el.href = href; active(el); } else { el.type = "button"; }
        el.append(icon(label),document.createTextNode(label));
        return el;
      };
      const dialog = document.createElement("dialog");
      dialog.className = "bat-menu";
      dialog.id = "bat-menu";
      dialog.setAttribute("aria-labelledby","bat-menu-title");
      const inner = document.createElement("div");
      inner.className = "bat-menu-inner";
      const head = document.createElement("div");
      head.className = "bat-menu-head";
      const title = document.createElement("strong");
      title.id = "bat-menu-title";
      title.textContent = "Explore Batshas";
      const close = document.createElement("button");
      close.type = "button";
      close.setAttribute("aria-label","Close menu");
      const x=document.createElementNS("http://www.w3.org/2000/svg","svg");
      x.setAttribute("viewBox","0 0 24 24");
      x.setAttribute("aria-hidden","true");
      x.setAttribute("class","bat-dock-icon");
      const shape=document.createElementNS("http://www.w3.org/2000/svg","path");
      shape.setAttribute("d","M6 6l12 12 M18 6 6 18");
      x.append(shape);
      close.append(x);
      close.addEventListener("click", () => dialog.close());
      head.append(title,close);
      const dockPages=new Set(["index.html","services.html","learners.html","projects.html"]);
      const extra=[...menuLinks.querySelectorAll("a[href]")]
        .filter(link=>!dockPages.has(link.getAttribute("href")))
        .map(link=>item(link.textContent.trim(),link.getAttribute("href")));
      inner.append(head,...extra);
      dialog.append(inner);

      const dock = document.createElement("nav");
      dock.className = "bat-mobile-dock";
      dock.setAttribute("aria-label","Quick navigation");
      const more = item("More");
      more.setAttribute("aria-haspopup","dialog");
      more.setAttribute("aria-controls",dialog.id);
      more.setAttribute("aria-expanded","false");
      if (!["index.html","services.html","learners.html","projects.html"].includes(current)) more.classList.add("is-section");
      more.addEventListener("click", () => { dialog.showModal(); more.setAttribute("aria-expanded","true"); close.focus(); });
      dialog.addEventListener("close", () => { more.setAttribute("aria-expanded","false"); if (more.offsetWidth) more.focus(); });
      dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
      matchMedia("(max-width:1040px)").addEventListener("change",event => { if (!event.matches && dialog.open) dialog.close(); });
      const projectTab = item("Projects","projects.html");
      const profileTab = item("My Profile",profileURL);
      const extraProject = item("Projects","projects.html");
      dock.append(item("Home","index.html"),item("Services","services.html"),item("Learners","learners.html"),projectTab,more);
      syncAccountNav = signedIn => {
        if (signedIn && !profileTab.isConnected) {
          projectTab.replaceWith(profileTab);
          inner.append(extraProject);
        } else if (!signedIn && profileTab.isConnected) {
          profileTab.replaceWith(projectTab);
          extraProject.remove();
        }
        more.classList.toggle("is-section", !["index.html","services.html","learners.html",signedIn ? "profile.html" : "projects.html"].includes(current));
      };
      document.body.append(dock,dialog);
      document.body.classList.add("bat-dock-ready");
    }
  }
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        if (!entry.target.contains(document.activeElement)) entry.target.classList.add("bat-enter");
        observer.unobserve(entry.target);
      }
    });
    main.querySelectorAll(".intro-grid,.statement,.service-entry,.contact-item,.proof-card,.learner-card,.project-focus,.about-grid > div").forEach(el => observer.observe(el));
  }
  // Update an already installed legacy worker so the cleanup worker can retire it.
  navigator.serviceWorker?.getRegistration().then(reg => reg?.update()).catch(() => {});
})();
