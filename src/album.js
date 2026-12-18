// Lightweight view for devices without WebGL.
export function album(config, urls) {
  const panel = document.createElement('main');
  panel.className = 'album';
  panel.innerHTML = `
  <div class="topline">
    <i>❧ Florilegium</i>
    <button class="song">▷ Muzică</button>
  </div>
  <div class="inside">
    <div class="cover">
      <img src="./assets/textures/icon.svg" width="72" height="72" alt="">
      <h2></h2><p></p>
      <button class="open">Deschide cadoul　→</button>
    </div>
    <section class="leaf" hidden>
      <div class="paper" aria-live="polite">
        <small></small>
        <img hidden alt="">
        <p></p>
      </div>
      <div class="turn">
        <button aria-label="Înapoi">‹</button>
        <button class="next">Următorul bilet　›</button>
      </div>
    </section>
  </div>
  <nav hidden><button>Bilețele</button><button>Fotografii</button><button>Scrisoare</button><button>Acasă</button></nav>
  <div class="info">Ediția fără 3D　·　Pentru atelier, deschide linkul într-un browser cu WebGL.</div>`;
  const el = s => panel.querySelector(s);
  panel.style.setProperty('--view', 'url("' + urls.get('./assets/textures/carte1.webp') + '")');
  el('h2').textContent = 'Pentru ' + config.nume;
  el('.cover p').textContent = config.dedicatie;
  const track = new Audio(config.melodii[0].src);
  track.loop = true;
  track.volume = .45;
  el('.song').onclick = async () => {
    try {
      if (track.paused) await track.play(); else track.pause();
      el('.song').textContent = track.paused ? '▷ Muzică' : 'Ⅱ Pauză';
    } catch { el('.song').textContent = 'Reîncearcă'; }
  };
  const nav = [...panel.querySelectorAll('nav button')];
  let mode = 3;
  const pages = [0,0,0];
  const sets = [config.motive,config.media,[config.scrisoare]];
  function show(m,step=0) {
    mode = m;
    el('.cover').hidden = m !== 3;
    el('.leaf').hidden = el('nav').hidden = m === 3;
    if (m === 3) return;
    nav.forEach((b,i)=>b.setAttribute('aria-pressed',String(m===i)));
    const n = sets[m].length;
    const pos = pages[m] = (pages[m]+step+n)%n;
    const photo = m === 1;
    const img = el('.paper img');
    el('.paper').classList.toggle('photo',photo);
    img.hidden = photo === false;
    const note = photo && config.bookPhotoCount ? config.carti[0].pagini[pos] : '';
    el('.paper p').hidden = photo && !note;
    el('.paper').classList.toggle('hasNote', !!note);
    if (photo) el('.paper p').textContent = note || '';
    el('.paper small').textContent = m===2 ? 'Scrisoarea' : (photo ? 'Fotografia ' : 'Motivul ') + (pos+1) + ' din ' + n;
    if (photo) {
      img.src = config.media[pos].src;
      img.alt = config.media[pos].titlu;
    } else {
      el('.paper p').textContent = sets[m][pos];
    }
    el('.turn').hidden = n===1;
    el('.next').textContent = photo ? 'Următoarea fotografie　›' : pos===n-1 ? 'Vezi din nou　↻' : 'Următorul bilet　›';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      el('.paper').animate?.([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:280});
  }
  nav.forEach((b,i)=>b.onclick=()=>show(i));
  el('.open').onclick=()=>show(0);
  el('.turn button').onclick=()=>show(mode,-1);
  el('.next').onclick=()=>show(mode,1);
  document.body.replaceChildren(panel);
}

