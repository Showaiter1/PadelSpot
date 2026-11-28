// PadelSpot Final – browser-only university demonstration.
// No server, real account, payments, or live club booking integration.
const STORAGE_BOOKINGS = 'padelspot_demo_bookings_v1';
const STORAGE_USER = 'padelspot_demo_user_v1';
const $ = id => document.getElementById(id);
const getJSON = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
const getBookings = () => getJSON(STORAGE_BOOKINGS, []);
const saveBookings = bookings => localStorage.setItem(STORAGE_BOOKINGS, JSON.stringify(bookings));
const getUser = () => getJSON(STORAGE_USER, null);
const findCourt = id => COURTS.find(c => c.id === id);
const safe = value => String(value).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const params = new URLSearchParams(window.location.search);

// Show the signed-in visitor's name in navigation. This is NOT authentication.
const navSignIn = $('nav-signin');
if (navSignIn && getUser()) navSignIn.textContent='Hi, ' + getUser().name.split(' ')[0];

// Courts page: filter the original six court cards by search and area.
const searchInput = $('court-search'); const areaFilter = $('area-filter');
const cards = [...document.querySelectorAll('.court-card')];
function filterCourts(){
  if (!searchInput || !areaFilter) return;
  const q=searchInput.value.trim().toLowerCase(), area=areaFilter.value;
  let shown=0;
  cards.forEach(card=>{
    const visible=card.dataset.name.toLowerCase().includes(q) && (area==='all'||card.dataset.area===area);
    card.hidden=!visible; if(visible)shown++;
  });
  $('results-count').textContent=`${shown} court${shown===1?'':'s'}`;
  $('no-results').hidden=shown!==0;
}
if(searchInput&&areaFilter){
 searchInput.addEventListener('input',filterCourts);areaFilter.addEventListener('change',filterCourts);
 $('reset-filters').addEventListener('click',()=>{searchInput.value='';areaFilter.value='all';filterCourts();});filterCourts();
}

// Sign-in form: demo identity is stored in this browser only.
const signinForm=$('signin-form');
if(signinForm){
 const existing=getUser();
 if(existing){$('full-name').value=existing.name;$('phone').value=existing.phone;}
 signinForm.addEventListener('submit',ev=>{
 ev.preventDefault();const name=$('full-name').value.trim(),phone=$('phone').value.trim();
 if(name.length<2){$('signin-error').textContent='Please enter your name (at least 2 characters).';return;}
 if(!/^\+?\d{8,15}$/.test(phone.replace(/[\s-]/g,''))){$('signin-error').textContent='Enter a phone number with 8 to 15 digits.';return;}
 localStorage.setItem(STORAGE_USER,JSON.stringify({name,phone}));
 $('signin-error').textContent='';window.location.href='courts.html';
 });
}

// Details page: uses the same court data as the original midterm.
const detailsRoot=$('details-root');
if(detailsRoot){
 const court=findCourt(params.get('court'));
 if(!court){ detailsRoot.innerHTML='<div class="empty-state"><h2>Court not found</h2><a href="courts.html">Back to Courts</a></div>'; }
 else{
 const visual=court.image?`<img src="${safe(court.image)}" alt="${safe(court.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.hidden=false"><span class="placeholder" hidden>Photo unavailable</span>`:'<span class="placeholder">Photo unavailable</span>';
 detailsRoot.innerHTML=`<div class="detail-layout"><div class="detail-image">${visual}</div><div class="detail-copy"><span class="eyebrow">BAHRAIN PADEL VENUE</span><h2>${safe(court.name)}</h2><p>📍 ${safe(court.location)}</p><div class="detail-meta">${court.facilities.map(x=>`<span>${safe(x)}</span>`).join('')}</div><p>This is a real venue listed in our student directory. Prices and live court availability are not connected to the club.</p><a class="btn btn-primary" href="booking.html?court=${encodeURIComponent(court.id)}">Try Demo Booking →</a><p class="soft small">Booking here will not reserve an actual court.</p></div></div>`;
 }
}

// Booking: date, time and local demo record. Duplicate slot bookings blocked locally.
const bookingForm=$('booking-form');
if(bookingForm){
 const select=$('booking-court'),date=$('booking-date'),time=$('booking-time'),duration=$('booking-duration');
 COURTS.forEach(c=>{const opt=document.createElement('option');opt.value=c.id;opt.textContent=c.name;select.appendChild(opt);});
 const requested=params.get('court');if(findCourt(requested))select.value=requested;
 // Local date avoids timezone shifts on systems east of UTC.
 const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 date.min=today();date.value=today();
 for(let hour=8;hour<=23;hour++){for(const minute of [0,30]){const val=`${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;const opt=document.createElement('option');opt.value=val;opt.textContent=val;time.appendChild(opt);}}
 time.value='18:00';
 function summary(){const c=findCourt(select.value);$('booking-summary').innerHTML=`<div><span>Court</span><strong>${safe(c?.name||'Not selected')}</strong></div><div><span>Date</span><strong>${safe(date.value||'—')}</strong></div><div><span>Start</span><strong>${safe(time.value||'—')}</strong></div><div><span>Duration</span><strong>${safe(duration.value)} minutes</strong></div><div><span>Type</span><strong>Demo only</strong></div>`;}
 [select,date,time,duration].forEach(x=>x.addEventListener('change',summary));summary();
 const minutes=s=>{const [h,m]=s.split(':').map(Number);return h*60+m;};
 bookingForm.addEventListener('submit',ev=>{
 ev.preventDefault();$('booking-error').textContent='';$('booking-success').hidden=true;
 const c=findCourt(select.value),d=date.value,t=time.value,length=Number(duration.value),now=new Date();
 if(!c||!d||!t){$('booking-error').textContent='Please fill all fields.';return;}
 if(d<today()||new Date(`${d}T${t}:00`).getTime()<now.getTime()){$('booking-error').textContent='Please choose a future date and time.';return;}
 if(minutes(t)+length>24*60){$('booking-error').textContent='Please choose an earlier time for this duration.';return;}
 const overlap=getBookings().some(b=>b.courtId===c.id&&b.date===d&&minutes(t)<minutes(b.time)+b.duration&&minutes(b.time)<minutes(t)+length);
 if(overlap){$('booking-error').textContent='This demo time overlaps another booking in this browser. Please pick a different time.';return;}
 const item={id:'PS-'+Date.now(),courtId:c.id,courtName:c.name,date:d,time:t,duration:length,name:getUser()?.name||'Guest'};
 saveBookings([...getBookings(),item]);
 $('booking-success').hidden=false;
 $('booking-success').innerHTML=`<strong>✓ Demo booking saved!</strong><p>${safe(item.courtName)} — ${safe(d)} at ${safe(t)} (${length} min)</p><p>This is NOT a real reservation.</p><a href="my-bookings.html">View My Bookings →</a>`;
 $('booking-success').scrollIntoView({behavior:'smooth',block:'nearest'});
 });
}

// My Bookings: render safely, and delete saved demo records.
const list=$('bookings-list');
function renderBookings(){
 if(!list)return;const bookings=getBookings();
 if(!bookings.length){list.innerHTML='<div class="empty-state"><h2>No demo bookings yet</h2><p>Create a practice reservation to see it here.</p><a class="btn btn-primary" href="booking.html">Make a Demo Booking →</a></div>';return;}
 list.innerHTML=bookings.map(b=>`<article class="booking-item"><div><h3>${safe(b.courtName)}</h3><p>${safe(b.date)} · ${safe(b.time)} · ${Number(b.duration)} minutes</p><p>Booking ID: ${safe(b.id)} · Demo only · ${safe(b.name)}</p></div><button class="delete-booking" type="button" data-delete="${safe(b.id)}">Cancel Demo Booking</button></article>`).join('');
 list.querySelectorAll('[data-delete]').forEach(btn=>btn.addEventListener('click',()=>{saveBookings(getBookings().filter(b=>b.id!==btn.dataset.delete));renderBookings();}));
}
renderBookings();

// Contact form: validation and local confirmation; no message is sent.
const contactForm=$('contact-form');
if(contactForm){contactForm.addEventListener('submit',ev=>{
 ev.preventDefault();const name=$('contact-name').value.trim(),msg=$('contact-message').value.trim();
 if(name.length<2||msg.length<5){$('contact-error').textContent='Enter your name and a message of at least 5 characters.';return;}
 $('contact-error').textContent='';$('contact-success').textContent='✓ Demo message accepted. No email was sent.';contactForm.reset();
});}
