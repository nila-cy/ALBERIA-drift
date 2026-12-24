import {groups,preferenceRows,touchLabels,adjustVolume,lockReason} from './settings.js'
import {qualityNames} from './fidelity.js'
import {difficultyNames} from './race.js'
import {raceTable,raceResult} from './classification.js'
import {icon,brand} from './icons.js'
import {apertures,focusLabels,cabinFocus} from './lens.js'
import {interiorFirst,limitView,photoCount,photoLabels,photoView} from './photo-views.js'
import {OrbitGesture} from './orbit.js'
import {lookouts} from './lookouts.js'
import {sections,LENGTH,STAGE,bridges,tunnels,altitude,clamp,timeStr,finishName} from './route.js'
import {lineup,colours} from './motor.js'
import {designOptions,designFor,raceNumbers} from './livery.js'
import {weatherNames} from './climate.js'
import {tracks} from './audio.js'
const $=id=>document.getElementById(id)
const row=(id,label,pic,right='')=>'<button class="row" data-action="'+id+'">'+(pic?.startsWith('#')?'<span class="ordinal">'+pic.slice(1)+'</span>':pic?icon(pic):'')+'<span>'+label+'</span>'+(right?'<span class="end">'+right+'</span>':'')+'</button>'
const adjust=(id,label,right,pic)=>row(id,label,pic,icon('left',14)+right+icon('arrow',14))
const hints=(...list)=>'<div class="hints">'+list.map(([id,label,key])=>'<button data-action="'+id+'"><kbd>'+key+'</kbd>'+label+'</button>').join('')+'</div>'
const stats=list=>'<div class="dataRows">'+list.map(([label,val])=>'<div><span>'+label+'</span><b>'+val+'</b></div>').join('')+'</div>'
const labels={
  ...touchLabels,
  layout:['کامل','مینیمال'],difficulty:difficultyNames,
  quality:qualityNames,frameLimit:['۶۰ فریم','۳۰ فریم','نمایشگر'],
  sky:['سفر','بعدازظهر','غروب'],weather:weatherNames,
  camera:['تعقیبی','باز','کاپوت','سپر','کابین'],
  track:tracks,assist:['گردش','اسپرت'],gearbox:['خودکار','پدال‌های تعویض دنده'],rival:['خودکار','خودروی راهنما','خاموش']
}
function drawRoute(s,imperial,bookmark){
  const c=$('routeMap').getContext('2d')
  const W=932,H=224
  c.clearRect(0,0,W,H)
  const points=[]
  for(let i=0;i<=480;i++){
    const d=i*50
    points.push([23+i/480*(W-46),156-.343*altitude(d)])
  }
  c.save()
  c.lineWidth=1.5
  c.strokeStyle='#ffffff21'
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,40*i+26);c.lineTo(W,40*i+26);c.stroke()
  }
  c.beginPath()
  c.moveTo(23,182)
  points.forEach(([x,y])=>c.lineTo(x,y))
  c.lineTo(W-23,182);c.closePath()
  const g=c.createLinearGradient(0,31,0,H)
  g.addColorStop(0,'#ffb51256');g.addColorStop(1,'#ffb51202');c.fillStyle=g;c.fill()
  // Bars beneath the longitudinal elevation profile share the portal
  // and abutment stations of the actual road meshes.
  for(const [list,tint] of [[bridges,'#84d5eaad'],[tunnels,'#dadfda7a']]){
    c.fillStyle=tint
    for(const [a,b] of list)c.fillRect(23+a*(W-46)/LENGTH,171,(b-a)*(W-46)/LENGTH,6)
  }
  c.lineJoin='round'
  c.lineWidth=5.1
  const p=Math.round(480*s.d/LENGTH)
  for(const [color,arr] of [['#fff9',points],['#ffb512',points.slice(0,p+1)]]){
    c.strokeStyle=color;c.beginPath();arr.forEach(([x,y])=>c.lineTo(x,y));c.stroke()
  }
  for(let j=0;j<=6;j++){
    const [x,y]=points[j*80]
    c.fillStyle=j*80<=p?'#ffb512':'#eee';c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill()
    c.font='21px Bahnschrift,Arial';c.textAlign='center';c.fillText(imperial?(4*j*.621371).toFixed(j===0?0:1):String(4*j),x,214)
  }
  if(bookmark){
    const [x,y]=points[Math.round(480*bookmark/LENGTH)]
    c.strokeStyle='#81f3e7';c.lineWidth=4
    c.beginPath();c.moveTo(x,y-12);c.lineTo(x+12,y);c.lineTo(x,y+12);c.lineTo(x-12,y);c.closePath();c.stroke()
  }
  const [x,y]=points[p]
  c.strokeStyle='#ffd854';c.lineWidth=4;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.stroke()
  c.fillStyle='#ffb512';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()
  c.restore()
}
export class Menu {
  constructor(app){
    this.app=app
    this.root=$('overlay')
    this.index=0;this.page='';this.history=[];this.group=0
    this.root.addEventListener('input',e=>adjustVolume(this,e.target,false))
    this.root.addEventListener('change',e=>adjustVolume(this,e.target,true))
    this.root.addEventListener('keydown',e=>{
      // The global bindings ignore inputs so arrow keys operate the slider.
      if(e.target.type==='range'&&e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        this.act('back')
      }
    })
    this.root.addEventListener('focusin',e=>{
      const row=e.target.closest('.row')
      if(row&&this.items?.includes(row))this.highlight(this.items.indexOf(row),false)
    })
    this.root.addEventListener('pointerover',e=>{
      const b=e.target.closest('.row')
      if(b&&e.pointerType!=='touch'&&this.items.includes(b))this.highlight(this.items.indexOf(b),false,false)
    })
    this.root.addEventListener('click',e=>{
      const button=e.target.closest('button[data-action]')
      if(button&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'){
        const {action}=button.dataset
        const end=button.querySelector('.end')
        const less=end?.firstElementChild?.contains(e.target)
        if(this.items?.includes(button))this.index=this.items.indexOf(button)
        this.act(action,less?-1:1)
        button.blur()
      }
    })
    this.gesture=new OrbitGesture()
    const canDrag=()=>['photo','garage','workshop'].includes(this.page)&&!this.app.saving
    this.root.addEventListener('pointerdown',e=>{
      if(!canDrag()||e.target.closest('button,.panel,.hints'))return
      if(!this.gesture.start(e.pointerId,e.clientX,e.clientY))return
      this.root.setPointerCapture(e.pointerId)
      this.root.classList.add('dragging')
    })
    this.root.addEventListener('pointermove',e=>{
      if(canDrag()&&this.gesture.move(this.orbit,e.pointerId,e.clientX,e.clientY))this.app.invalidate()
    })
    const release=e=>{
      if(this.gesture.end(e.pointerId))this.root.classList.remove('dragging')
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.root.addEventListener(ev,release)
    this.root.addEventListener('wheel',e=>{
      if(!canDrag()||e.target.closest('.panel,.hints'))return
      e.preventDefault()
      this.zoom(e.deltaY*.034)
    },{passive:false})
  }
  zoom(step){
    if(this.app.saving)return
    this.orbit.fov=clamp(this.orbit.fov+step,18,72)
    this.app.invalidate()
  }
  show(page,select=0){
    this.app.clearInput()
    this.app.audio.paused(true)
    this.gesture.clear()
    this.page=page
    this.index=select
    this.root.hidden=false
    $('hud').hidden=true
    const narrow=['pause','photo'].includes(page)
    this.root.className=page+(narrow?'':' wide')
    if(page==='photo'){
      this.photoIndex=this.app.prefs.camera===4?interiorFirst:0
      this.orbit=photoView(this.photoIndex,this.app.state.carId)
    }else if(page==='garage'||page==='workshop'){
      if(!this.orbit?.garage)this.orbit={azimuth:.759,pitch:.205,radius:7.78,height:.66,fov:37,shift:.193,garage:true}
    }else if(page==='finish'){
      this.orbit={azimuth:-.412,pitch:.176,radius:5.72,height:1.04,fov:46,shift:.186,finish:true}
    }else this.orbit={azimuth:.137,pitch:.246,radius:5.89,height:.966,fov:43,shift:.194}
    this.build()
    this.app.invalidate()
  }
  go(page,select=0){
    this.history.push([this.page,this.index])
    this.show(page,select)
  }
  back(){
    if(!this.page)return
    if(this.page==='lobby')this.app.duo.closeWaiting()
    if(this.page==='duoFinish'){this.app.duo.disconnect();return}
    if(this.history.length){
      const [p,i]=this.history.pop()
      this.show(p,i)
    }else if(this.page==='finish')this.app.restart()
    else this.close()
  }
  close(){
    this.page=''
    this.history=[]
    this.root.hidden=true
    this.root.replaceChildren()
    this.app.clearInput()
    this.app.audio.paused(false)
    $('hud').hidden=this.app.hideHud
    this.app.invalidate()
  }
  build(){
    const {state:s,prefs:p}=this.app
    const event=s.racing||s.competing
    const labelsMap={lobby:'رانندگی خصوصی',duoFinish:'پونتا استلا',exitPair:'پایان رانندگی؟',pause:'توقف',race:'مسابقه جاده‌ای',standings:'جدول رتبه‌بندی',endRace:'ترک مسابقه',settings:'تنظیمات',garage:'گاراژ',workshop:'طراحی',controls:'کنترل‌ها',route:'مسیر',lookouts:'نقاط شروع دیدنی',viewpoint:'سفر',trial:'مسابقه زمانی',finish:'پایان',splits:'زمان‌بندی بخش‌ها',restart:'شروع دوباره',endTrial:'ترک مسابقه زمانی',travel:'سفر',bookmark:'ادامه'}
    const km=km=>(km*(p.imperial?.621371:1)).toFixed(1)+(p.imperial?' mi':' km')
    const car=lineup[s.carId]
    const mark=this.app.journey.option(s)
    const bookmark=mark?row('bookmark','رانندگی ذخیره‌شده','pin',km(mark/1000)):''
    const times=s.sectorTimes.length?row('splits','زمان‌بندی بخش‌ها','flag'):''
    const normalHints=hints(['resume','رانندگی','W'],['select','انتخاب','تأیید'],['back','بازگشت','خروج'])
    const backHint=hints(['select','انتخاب','تأیید'],['back','بازگشت','خروج'])
    let body='',footer=normalHints
    if(this.page==='pause'){
      const challenge=s.competing?row('standings','جدول رتبه‌بندی','chequers',s.race.place+' / '+s.race.total)+row('endRace','ترک مسابقه','road'):
        (s.racing?'':row('race','مسابقه جاده‌ای','chequers'))+row('trial',s.racing?'ترک مسابقه زمانی':'مسابقه زمانی','timer')
      body='<nav>'+row('resume','ادامه بازی','resume')+(event&&s.started?'':row('garage','تغییر خودرو','car'))+
        (!event&&this.app.duo.online?row('lobby','رانندگی خصوصی','duo'):'')+bookmark+row('route','نقشه مسیر','pin')+challenge+times+
        row('photo','حالت عکاسی','photo')+row('settings','تنظیمات','tune')+row('controls','کنترل‌ها','controls')+row('restart','شروع دوباره','restart')+'</nav>'
      if(s.pair){
        const t=s.pair.peer
        body='<nav>'+row('resume','ادامه بازی','resume')+
          (t.active?row('duo-regroup','ملحق شدن','duo'): '')+
          row('photo','حالت عکاسی','photo')+row('settings','تنظیمات','tune')+row('controls','کنترل‌ها','controls')+
          row('exitPair','پایان رانندگی خصوصی','close')+'</nav>'
      }
      footer=hints(['select','انتخاب','تأیید'],['resume','ادامه بازی','خروج'])
      if(matchMedia('(pointer:coarse)').matches){
        const shortcuts=[['repairDrive','تعمیر','R']]
        if(!event)shortcuts.unshift(['pilotDrive',s.autopilot?'لغو حرکت خودکار':'حرکت خودکار','V'])
        footer=hints(...shortcuts)
      }
    }
    if(this.page==='lobby'){
      body=this.app.duo.markup(adjust)
      footer=this.app.duo.waiting?(!this.app.duo.busy?'':hints(['back','لغو','خروج'])):hints(['back','بازگشت','خروج'])
    }
    if(this.page==='duoFinish'||this.page==='exitPair'){
      const done=this.page==='duoFinish'
      body='<div class="stack"><p class="driveNote">'+(done?'You reached the lighthouse. Stay connected while the other car finishes, or end the drive for both cars.':'هر دو راننده به حالت تک‌نفره بازمی‌گردند.')+'</p>'+
        (done?'':row('resume','ادامه رانندگی','resume'))+row('duo-leave','پایان برای هر دو','close')+'</div>'
      footer=done?'':backHint
    }
    if(this.page==='controls'){
      const keys=[['شتاب‌گیری',['W','↑']],['ترمز / دنده عقب',['S','↓']],['فرمان',['A','D','←','→']],['ترمز دستی',['Space']],['تعویض دنده با پدال‌ها',['Z','X']],['بازیابی و تعمیر',['R']],['دوربین',['C']],['نگاه به چپ / راست',['Q','E']],['نگاه به عقب',['B']],['حرکت خودکار',['V']],['حالت عکاسی',['P']],['نمایش / پنهان‌کردن رابط',['H']],['صدا / آهنگ بعدی',['M','N']],['تمام‌صفحه',['F']],['توقف',['خروج']]]
      body='<div class="stack">'+stats(keys.map(([name,keys])=>[name,keys.map(v=>'<kbd>'+v+'</kbd>').join('')]))+'<div class="detail">دسته بازی · با اهرم چپ فرمان دهید. ماشه‌ها برای گاز و ترمز هستند. با اهرم راست اطراف را ببینید یا آن را پایین بکشید تا به عقب نگاه کنید. در حالت تعویض دستی، LB و RB دنده را عوض می‌کنند. A برای ترمز دستی، Y برای دوربین، X برای بازیابی و Menu برای توقف است. در حالت عکاسی، C را برای جابه‌جایی بین سه نمای بیرونی و چهار نمای کابین فشار دهید. برای دیافراگم و فوکوس از F و G یا LB و RB استفاده کنید.</div></div>'
      if(matchMedia('(pointer:coarse)').matches){
        const sliding=p.steering===0
        body='<div class="stack touchGuide">'+
          [['steer','فرمان',sliding?'برای فرمان دادن، به چپ یا راست بکشید. با رها کردن، فرمان به مرکز برمی‌گردد.':'یکی از جهت‌ها را نگه دارید. برای پیچیدن، انگشت را بین دو دکمه حرکت دهید.'],
          ['brake','پدال‌ها','برای گاز از پدال بلند و برای ترمز از پدال پهن استفاده کنید. برای حرکت به عقب، هنگام توقف ترمز را نگه دارید. برای کم‌کردن فشار، انگشت را به پایین بکشید.'],
          ['rear','دوربین‌ها','برای تغییر زاویه، روی منظره‌یاب بزنید. آینه را نگه دارید تا پشت سر را ببینید.'],
          ['tune','شخصی‌سازی','برای جابه‌جایی پدال‌ها یا تغییر فرمان و اندازه کنترل‌ها، تنظیمات را باز کنید و بخش لمسی را انتخاب کنید.'],
          ['restart','تعمیر','برای تعمیر خودرو روی هشدار آسیب بزنید. همچنین می‌توانید از منوی توقف، گزینه تعمیر را انتخاب کنید.']].map(([pic,title,desc])=>
            '<div>'+icon(pic)+'<div><b>'+title+'</b><p>'+desc+'</p></div></div>').join('')+'</div>'
      }
      footer=hints(['back','بازگشت','خروج'])
    }
    if(this.page==='settings'){
      body=preferenceRows(this.app,labels,this.group)
      footer=hints(['nextTab','دسته‌بندی','Q / E'],['decrease','کمتر','←'],['increase','بیشتر','→'],['back','بازگشت','خروج'])
    }
    if(this.page==='garage'){
      const paint=p.paints[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.year+'</div><div class="subhead">'+car.name+'</div><div class="detail">'+car.type+'</div>'+
       stats([['قدرت',car.power+' hp'],['وزن خالص',car.weight.toLocaleString('en-US')+' kg'],['حداکثر سرعت',Math.round(car.speed*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')]])+
       '<div class="kicker">'+colours[paint][0]+'</div><div class="swatches">'+colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+'</div>'+
       lineup.map((v,i)=>row('car-'+i,v.name,'#0'+(i+1),s.carId===i?icon('check'):'')).join('')+
       row('workshop','شخصی‌سازی','tune',icon('arrow',15))+'</div>'
      footer=hints(['decrease','رنگ','←'],['increase','رنگ','→'],['front','چرخاندن','C'],['back','انجام شد','خروج'])
    }
    if(this.page==='workshop'){
      const paint=p.paints[s.carId]
      const order=p.designs[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.name+'</div><div class="subhead">'+colours[paint][0]+(order[0]===2?' &nbsp; Nº '+raceNumbers[s.carId]:'')+'</div>'+
        '<div class="swatches">'+colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+'</div>'+
        adjust('repaint','رنگ',colours[paint][0])+
        designOptions.map((choices,i)=>adjust('order-'+i,['Livery','پایان','Wheels'][i],choices[order[i]])).join('')+
        row('factory','بازگردانی به حالت اولیه','restart')+'</div>'
      footer=hints(['decrease','قبلی','←'],['increase','بعدی','→'],['front','چرخاندن','C'],['back','انجام شد','خروج'])
    }
    if(this.page==='route'){
      body='<div class="stack"><div class="kicker">گذرگاه سرا &nbsp; / &nbsp; '+km(24)+'</div><canvas id="routeMap" width="932" height="224"></canvas>'+bookmark+
       (event?'':row('lookouts','نقاط شروع دیدنی','view',icon('arrow',15)))+
       sections.map((v,i)=>row('sector-'+i,v.name,'#0'+(i+1),km(i*4))).join('')+
       '<p class="detail">'+(event?'برای شروع از بخش دیگری، مسابقه را تمام کنید یا از آن خارج شوید.':'برای شروع رانندگی از آنجا، یک بخش را انتخاب کنید.')+'</p></div>'
      footer=backHint
    }
    if(this.page==='lookouts'){
      body='<div class="stack"><div class="kicker">گذرگاه سرا &nbsp; / &nbsp; '+km(24)+'</div>'+
        lookouts.map(({d,name},i)=>row('site-'+i,name,'#'+String(i+1).padStart(2,'0'),km(d/1000))).join('')+'</div>'
      footer=backHint
    }
    if(this.page==='viewpoint'){
      const site=lookouts[this.site]
      body='<div class="stack"><div class="kicker">'+site.section+' &nbsp; / &nbsp; '+km(site.d/1000)+'</div><div class="subhead">'+site.name+'</div>'+
        '<div class="detail">'+site.description+'</div><br>'+row('siteNow','شروع رانندگی','resume')+row('back','بازگشت','left')+'</div>'
      footer=backHint
    }
    if(this.page==='race'){
      body='<div class="stack"><div class="kicker">گذرگاه سرا &nbsp; / &nbsp; '+km(24)+'</div><div class="subhead">شش خودرو تا '+finishName+'</div>'+
        '<div class="detail">با فشردن گاز شروع کنید. اولین خودرویی که از خط پایان عبور کند برنده است. مراقب نقاط ترمزگیری خیس و خودروهای کندتر در تونل‌ها باشید.</div>'+
        raceTable(s,p)+row('raceNow','شروع مسابقه','chequers')+adjust('set-difficulty','سختی',difficultyNames[p.difficulty])+row('back','بازگشت','left')+'</div>'
      footer=backHint
    }
    if(this.page==='standings'){
      body='<div class="stack"><div class="kicker">'+difficultyNames[s.race.difficulty]+' &nbsp; / &nbsp; '+km(24)+'</div><div class="subhead">'+(s.finished?raceResult(s):timeStr(s.timing))+'</div>'+
        raceTable(s,p)+row('back','بازگشت','left')+'</div>'
      footer=backHint
    }
    if(['restart','trial','endTrial','endRace','travel','bookmark'].includes(this.page)){
      const message={
        restart:['بازگشت به ابتدا','کل مسیر از ابتدا شروع خواهد شد.','شروع دوباره','restartNow'],
        trial:['یک جاده، شش بخش.','تمام مسیر را رانندگی کنید: '+km(24)+' to '+finishName+' با زمان رقابت کنید. ترافیک و حرکت خودکار غیرفعال‌اند. برخوردها و بازیابی‌ها به زمان اضافه می‌کنند. زمان‌گیری با فشردن گاز آغاز می‌شود.','شروع مسابقه زمانی','trialNow'],
        endRace:['رفتن به رانندگی آزاد','این مسابقه پایان می‌یابد و از همین‌جا با خودروی تعمیرشده ادامه می‌دهید.','ترک مسابقه','endRaceNow'],
        endTrial:['رفتن به رانندگی آزاد','این تلاش پایان می‌یابد و رانندگی را از همین‌جا ادامه می‌دهید.','ترک مسابقه زمانی','endTrialNow'],
        bookmark:[sections[Math.floor(mark/STAGE)].name,'ادامه از '+km(mark/1000)+' با خودروی '+car.name+'. خودرو تعمیرشده و متوقف‌شده در نقطه شروع خواهد بود.','ادامه رانندگی','bookmarkNow'],
        travel:[sections[this.choice||0].name,'با خودروی فعلی و رنگ انتخابی، رانندگی تازه‌ای را از اینجا آغاز کنید.','شروع رانندگی','travelNow']
      }[this.page]
      const line=this.app.trial.target(p.rival)
      const rival=line===this.app.trial.best&&line?'بهترین رکورد سایه':line?(p.rival===0?'خودکار':'خودروی راهنما'):'خاموش'
      body='<div class="stack"><div class="subhead">'+message[0]+'</div><div class="detail">'+message[1]+'</div>'+
        (this.page==='trial'?stats([['بهترین رکورد شخصی',p.best?timeStr(p.best):'—']]):'<br>')+
        row(message[3],message[2],'resume')+(this.page==='trial'?adjust('set-rival','رقیب',rival+(line?' · '+timeStr(line.duration):'')):'')+row('back','بازگشت','left')+'</div>'
      footer=backHint
    }
    if(this.page==='splits'){
      body='<div class="stack"><div class="kicker">'+(s.competing?'مسابقه جاده‌ای':s.racing?'مسابقه زمانی':'رانندگی آزاد')+' &nbsp; / &nbsp; '+car.name+'</div>'+
        this.app.sectors.table(s,this.app.trial,p)+row('back','بازگشت','left')+'</div>'
      footer=backHint
    }
    if(this.page==='finish'&&s.competing){
      const h=s.race.place===1?'برنده':s.race.place+' of '+s.race.total
      labelsMap.finish=h
      body='<div class="stack"><div class="kicker">'+difficultyNames[s.race.difficulty]+' &nbsp; / &nbsp; '+finishName+' &nbsp; / &nbsp; '+km(24)+'</div>'+
        '<div class="subhead">'+timeStr(s.timing)+(s.race.place>1?' &nbsp; <small>+'+s.race.leaderGapTime.toFixed(3)+' s</small>':'')+'</div>'+
        raceTable(s,p)+row('restartNow','مسابقه دوباره','restart')+times+row('freeNow','رانندگی آزاد','road')+row('photo','حالت عکاسی','photo')+'</div>'
      footer=hints(['select','انتخاب','تأیید'])
    }else if(this.page==='finish'){
      body='<div class="stack"><div class="kicker">'+(s.racing?(this.app.record?'رکورد شخصی جدید':'مسابقه زمانی'):'رانندگی کامل شد')+'</div><div class="subhead">'+finishName+'</div>'+
        stats([['مسافت',km((LENGTH-s.entry)/1000)],['زمان',timeStr(s.timing)],['بیشترین سرعت',Math.round(s.peak*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')],s.racing?['جریمه‌ها','+'+s.penalty+' ثانیه']:['سبقت‌ها',String(s.passes)]])+
        row('restartNow',s.racing?'تکرار مسابقه':'رانندگی دوباره','restart')+times+(s.racing?row('freeNow','رانندگی آزاد','road'):row('trialNow','مسابقه زمانی','timer'))+row('photo','حالت عکاسی','photo')+(s.racing?'':row('route','نقشه مسیر','pin'))+'</div>'
      footer=hints(['select','انتخاب','تأیید'])
    }
    if(this.page==='photo'){
      const seated=!!this.orbit.seat
      const title=photoLabels[this.photoIndex]+(seated?' · برای چرخاندن دید، بکشید':' · برای چرخش، بکشید')
      const focus=seated?cabinFocus:focusLabels
      this.root.innerHTML='<div class="tip">'+title+' &nbsp; · &nbsp; Scroll or pinch to zoom</div>'+
        '<div class="focusRing"><button data-action="aperture" aria-label="Aperture" title="Aperture (F)">'+icon('iris',18)+apertures[this.orbit.aperture]+'</button>'+
        (this.orbit.aperture?'<button data-action="focus" aria-label="Focus distance" title="Focus distance (G)">'+icon('view',17)+focus[this.orbit.focus]+'</button>':'')+'</div><div class="hints">'+
        ['front','set-sky','download','back'].map((a,i)=>'<button data-action="'+a+'">'+icon(['view','sun','save','close'][i])+' '+['دوربین','نور','ذخیره تصویر','خروج'][i]+'</button>').join('')+'</div>'
    }else{
      const meta=car.name+'<i></i><span class="dim">'+km(s.d/1000)+'</span>'
      this.root.innerHTML='<div class="panel">'+brand+'<h1>'+labelsMap[this.page]+'</h1>'+body+'</div><div class="breadcrumb">'+meta+'</div>'+footer
    }
    if(this.page==='lobby')this.app.duo.bind()
    if(this.page==='route')drawRoute(s,p.imperial,mark)
    this.items=Array.from(this.root.querySelectorAll('.row'))
    // Keep headings visible on short screens when opening a page. Otherwise
    // scrolling the first action into view skips the brief above a race grid.
    this.highlight(this.index,false,this.index!==0)
  }
  highlight(i,notify=true,scroll=true){
    if(!this.items?.length)return
    const len=this.items.length
    i=(i+len)%len
    if(i!==this.index&&notify)this.app.audio.cue('tap')
    this.index=i
    this.items.forEach((b,k)=>b.classList.toggle('selected',k===i))
    if(this.page==='settings'){
      const [, ,help]=groups[this.group][1][i]
      const text=this.root.querySelector('.optionHelp')
      if(text)text.textContent=help
    }
    if(scroll&&this.page!=='splits')this.items[i].scrollIntoView({block:'nearest'})
  }
  move(step){
    if(this.page==='photo'){
      if(this.app.saving)return
      this.orbit.pitch+=step*.055
      if(this.orbit.seat)limitView(this.orbit)
      else this.orbit.pitch=clamp(this.orbit.pitch,.034,1.36)
      this.app.invalidate()
    }else if(!this.items?.length||this.page==='splits'){
      const box=this.root.querySelector('.stack')
      if(box)box.scrollTop+=step*64
    }else this.highlight(this.index+step)
  }
  key(code){
    if(this.page==='settings'&&(code==='KeyQ'||code==='KeyE')){
      this.act('tab-'+((this.group+groups.length+(code==='KeyQ'?-1:1))%groups.length))
      return
    }
    if(code==='Escape'||code==='KeyP'&&this.page==='photo'){this.act('back');return}
    if(this.page==='photo'&&(code==='KeyF'||code==='KeyG')){
      this.act(code==='KeyF'?'aperture':'focus');return
    }
    if(code==='KeyC'&&['photo','garage','workshop'].includes(this.page)){this.act('front');return}
    if(code==='KeyW'&&this.page==='pause'){this.act('resume');return}
    if(code==='ArrowDown'||code==='KeyS')this.move(1)
    if(code==='ArrowUp'||code==='KeyW')this.move(-1)
    if(code==='ArrowLeft'||code==='KeyA')this.act('decrease')
    if(code==='ArrowRight'||code==='KeyD')this.act('increase')
    if(code==='تأیید'||code==='Space')this.act(this.page==='photo'?'download':'select')
    if(this.page==='photo'&&(code==='Equal'||code==='NumpadAdd'))this.zoom(-2)
    if(this.page==='photo'&&(code==='Minus'||code==='NumpadSubtract'))this.zoom(2)
  }
  async act(name,step=1){
    const app=this.app,p=app.prefs,s=app.state
    const event=s.racing||s.competing
    if(this.busy||this.page==='photo'&&app.saving&&name!=='back'&&name!=='resume')return
    if(this.page==='settings'&&name==='nextTab')name='tab-'+((this.group+1)%groups.length)
    if(this.page==='settings'&&name.startsWith('tab-')){
      const index=Number(name.slice(4))
      if(groups[index]){
        this.group=index;this.index=0;this.build();app.audio.cue('tap')
      }
      return
    }
    if(name.startsWith('duo-')){
      app.audio.cue('tap')
      await app.duo.act(name.slice(4),step)
      return
    }
    if(name==='lobby'&&(event||s.pair||!app.duo.online))return
    if(s.pair&&['set-traffic','set-sky','set-weather','set-cinematic','set-rival','garage','route','race','trial','restart','restartNow'].includes(name))return
    if(name==='select'){
      if(this.items[this.index])this.act(this.items[this.index].dataset.action,step)
      return
    }
    if(name==='increase'||name==='decrease'){
      const right=name==='increase'
      if(this.page==='garage'){
        this.act('paint-'+((p.paints[s.carId]+colours.length+(right?1:-1))%colours.length))
      }else if(this.page==='photo'){
        this.orbit.azimuth+=right?.139:-.139;limitView(this.orbit);app.invalidate()
      }else if(this.page==='lobby'&&['duo-car','duo-sector'].includes(this.items[this.index]?.dataset.action))this.act('select',right?1:-1)
      else if(this.page==='settings'||this.page==='workshop'&&this.items[this.index]?.dataset.action!=='factory')this.act('select',right?1:-1)
      else if(this.page==='trial')this.act('set-rival',right?1:-1)
      else if(this.page==='race')this.act('set-difficulty',right?1:-1)
      return
    }
    if((name==='repairDrive'||name==='pilotDrive')&&this.page==='pause'){
      this.close()
      app.action(name==='repairDrive'?'recover':'pilot')
      return
    }
    if(name==='back'||name==='resume'){
      app.audio.cue('back')
      if(name==='back')this.back()
      else this.close()
      return
    }
    if(name==='aperture'||name==='focus'){
      if(this.page!=='photo'||app.saving||name==='focus'&&!this.orbit.aperture)return
      const n=name==='focus'?(this.orbit.seat?cabinFocus:focusLabels).length:apertures.length
      this.orbit[name]=(this.orbit[name]+step+n)%n
      this.build();app.invalidate();app.audio.cue('tap');return
    }
    if(name==='front'){
      if(this.page==='photo'){
        if(app.saving)return
        this.photoIndex=(this.photoIndex+1)%photoCount
        this.orbit=photoView(this.photoIndex,s.carId,this.orbit)
        this.build()
      }else this.orbit.azimuth=Math.cos(this.orbit.azimuth)>0?2.385:.759
      app.invalidate();return
    }
    if(name==='download'){
      app.photo();app.audio.cue('confirm');return
    }
    if(name.startsWith('set-')){
      const key=name.slice(4)
      if(lockReason(app,key))return
      if(event&&(key==='traffic'||key==='cinematic'||key==='difficulty')||s.competing&&key==='rival')return
      if(key==='fullscreen'){await app.fullscreen()}
      else if(key==='sfx'||key==='music'){
        p[key]=clamp(Math.round(100*p[key]+step*5),0,100)/100
        p.muted=false
      }else if(labels[key]){
        const n=labels[key].length
        p[key]=(p[key]+step+n)%n
        if(key==='track'){app.audio.switchTrack(p.track);p.muted=false;if(!p.music)p.music=.35}
      }else if(key==='cinematic'){
        if(!event&&!app.reducedMotion.matches)p.cinematic=!p.cinematic
      }else if(key!=='traffic'||!event)p[key]=!p[key]
      app.applyPrefs()
      this.build();app.audio.cue('tap');return
    }
    app.audio.cue('confirm')
    if(event&&s.started&&(name.startsWith('car-')||name.startsWith('paint-')||name.startsWith('order-')||['factory','repaint','garage','workshop'].includes(name)))return
    if(event&&(name.startsWith('site-')||name.startsWith('sector-')||['siteNow','travelNow','bookmarkNow','race','raceNow','lookouts','trialNow'].includes(name)))return
    if(s.competing&&['trial','endTrial','endTrialNow'].includes(name))return
    if(!s.competing&&['endRace','endRaceNow','standings'].includes(name))return
    if(name==='raceNow'){app.restart(0,'race');return}
    if(name==='endRaceNow'){app.restart(s.d,'drive');return}
    if(name.startsWith('car-')){
      const id=Number(name.slice(4))
      this.busy=true
      try{await app.select(id);this.index=id;this.build()}finally{this.busy=false}
      return
    }
    if(name==='factory'||name==='repaint'||name.startsWith('order-')){
      const id=s.carId
      if(name==='factory'){
        p.designs[id]=designFor()
        p.paints[id]=lineup[id].tint
      }else if(name==='repaint'){
        p.paints[id]=(p.paints[id]+step+colours.length)%colours.length
      }else{
        const slot=Number(name.slice(6)),n=designOptions[slot].length
        p.designs[id][slot]=(p.designs[id][slot]+step+n)%n
      }
      app.setPaint();this.build();return
    }
    if(name.startsWith('paint-')){
      p.paints[s.carId]=Number(name.slice(6))
      app.setPaint();this.build();return
    }
    if(name.startsWith('site-')){
      const i=Number(name.slice(5))
      if(Number.isInteger(i)&&lookouts[i]){this.site=i;this.go('viewpoint')}
      return
    }
    if(name==='siteNow'){
      const site=lookouts[this.site]
      if(site&&this.page==='viewpoint')app.restart(site.d,'drive')
      return
    }
    if(name.startsWith('sector-')){
      this.choice=Number(name.slice(7));this.go('travel');return
    }
    if(name==='trialNow'){app.restart(0,'trial');return}
    if(name==='freeNow'){app.restart(0,'drive');return}
    if(name==='endTrialNow'){s.mode='drive';app.trial.start(s);s.valid=false;s.penalty=0;app.applyPrefs();this.close();return}
    if(name==='restartNow'){app.restart();return}
    if(name==='bookmarkNow'){
      const d=app.journey.option(s)
      if(d)app.restart(d,'drive')
      else this.back()
      return
    }
    if(name==='travelNow'){app.restart(this.choice*STAGE,'drive');return}
    if(name==='garage')this.go(name,s.carId)
    else if(name==='trial'&&s.racing)this.go('endTrial')
    else this.go(name)
  }
}
