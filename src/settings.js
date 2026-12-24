import {icon} from './icons.js'
import {clamp} from './route.js'

export const touchLabels={
  steering:['لغزنده','دکمه‌ها'],
  reach:['کوتاه','استاندارد','بلند'],
  controlSize:['کوچک','متوسط','بزرگ'],
  contrast:['ملایم','استاندارد','قوی']
}
export const groups=[
  ['تصویر',[
    ['quality','کیفیت گرافیک','جزئیات بالاتر، درختان، صخره‌ها و تجهیزات جاده را در فاصله دورتری نمایش می‌دهد.'],
    ['dynamic','وضوح تصویر تطبیقی','برای روان ماندن تصویر هنگام رانندگی، وضوح را به‌صورت خودکار تنظیم می‌کند.'],
    ['frameLimit','محدودیت نرخ فریم','نرخ نمایش با نرخ نوسازی صفحه‌نمایش هماهنگ می‌شود.'],
    ['motion','تاری حرکت','در سرعت بالا، جاده و منظره را کمی محو می‌کند.'],
    ['fps','نمایش نرخ فریم','میانگین نرخ فریم را در گوشه تصویر نمایش می‌دهد.'],
    ['fullscreen','تمام‌صفحه','در صورت پشتیبانی مرورگر، از تمام صفحه استفاده می‌کند.']
  ]],
  ['رانندگی',[
    ['assist','نحوه کنترل','حالت گردش به حفظ مسیر کمک می‌کند. حالت اسپرت آزادی بیشتری برای لغزش چرخ‌های عقب می‌دهد.'],
    ['gearbox','گیربکس','با پدال‌ها دنده را دستی عوض کنید یا انتخاب دنده را به گیربکس بسپارید.'],
    ['traffic','ترافیک جاده','در حالت رانندگی آزاد، خودروهای عبوری و روبه‌رو اضافه می‌شوند.'],
    ['rival','رقیب مسابقه زمانی','با بهترین رکورد خود یا خودروی مرجع رقابت کنید.'],
    ['cinematic','دوربین تصادف','پس از تصادف شدید، تصویر برای مدت کوتاهی آهسته می‌شود.'],
    ['vibration','لرزش دسته بازی','فشار فرمان و ضربه‌ها را در دسته‌های پشتیبانی‌شده حس کنید.']
  ]],
  ['نما',[
    ['camera','دوربین','محل نشستن را انتخاب کنید. هنگام رانندگی با C بین دوربین‌ها جابه‌جا شوید.'],
    ['hands','دستکش راننده','دست‌های راننده را در کابین نمایش می‌دهد.'],
    ['sky','نورپردازی','در حالت سفر، با حرکت در مسیر موقعیت خورشید تغییر می‌کند.'],
    ['weather','آب‌وهوا','باران دید، دمای مسیر و چسبندگی لاستیک‌ها را تغییر می‌دهد.'],
    ['layout','آمپرها','در حالت مینیمال، نقشه مسیر و دورسنج حذف می‌شوند.'],
    ['imperial','سرعت و مسافت','از مایل و مایل‌برساعت یا کیلومتر و کیلومتر‌برساعت استفاده کنید.']
  ]],
  ['صدا',[
    ['muted','Sound','تمام صداها را قطع یا وصل می‌کند.'],
    ['sfx','موتور و جاده','صدای موتور، ترافیک، آب‌وهوا و برخوردها را تنظیم کنید.'],
    ['music','موسیقی','بلندی موسیقی داخل خودرو را تنظیم کنید.'],
    ['track','آهنگ','برای تغییر آهنگ هنگام رانندگی، N را فشار دهید.']
  ]],
  ['لمسی',[
    ['steering','فرمان','برای فرمان‌دهی دقیق بکشید یا دکمه‌های چپ و راست را نگه دارید.'],
    ['reach','میزان چرخش فرمان','در حالت کوتاه، برای رسیدن به حداکثر چرخش فرمان، حرکت کمتری با انگشت لازم است.'],
    ['leftPedals','سمت پدال‌ها','برای رانندگی با دست چپ، جای فرمان و پدال‌ها را عوض کنید.'],
    ['controlSize','اندازه کنترل‌ها','اندازه دکمه‌های لمسی را متناسب با دست خود انتخاب کنید.'],
    ['contrast','وضوح کنترل‌ها','میزان وضوح کنترل‌ها روی تصویر جاده را تنظیم کنید.']
  ]]
]
export function lockReason(app,key){
  const s=app.state,event=s.racing||s.competing
  if(s.pair&&['weather','sky'].includes(key))return 'توسط میزبان تنظیم شده'
  if(s.pair&&['traffic','rival','cinematic'].includes(key))return 'رانندگی خصوصی'
  if(event&&['traffic','cinematic'].includes(key)||s.competing&&key==='rival')return s.racing?'در مسابقه زمانی غیرفعال':'در مسابقه غیرفعال'
  if(key==='cinematic'&&app.reducedMotion.matches)return 'حرکت کاهش‌یافته'
  if(key==='reach'&&app.prefs.steering===1)return 'فقط لغزنده'
  if(key==='fullscreen'&&document.fullscreenEnabled===false)return 'در دسترس نیست'
  return ''
}
export function preferenceRows(app,labels,group){
  const p=app.prefs
  const tabs='<div class="settingTabs" role="group" aria-label="دسته‌بندی‌های تنظیمات">'+
    groups.map(([title],i)=>'<button data-action="tab-'+i+'" aria-pressed="'+(i===group)+'">'+title+'</button>').join('')+'</div>'
  const items=groups[group][1].map(([key,title,help])=>{
    const action='set-'+key
    const blocked=lockReason(app,key)
    let control,extra=''
    if(blocked)control='<span class="disabledReason">'+blocked+'</span>'
    else if(key==='sfx'||key==='music'){
      const percent=Math.round(100*p[key])
      return '<label class="row soundLevel" data-action="'+action+'"><span>'+title+'</span><input aria-label="'+title+'" type="range" min="0" max="100" step="1" value="'+percent+'" style="--volume:'+percent+'%"><output>'+percent+'%</output></label>'
    }else if(key in labels||key==='imperial'||key==='leftPedals'){
      const value=key==='imperial'?p.imperial?'مایل‌برساعت':'km/h':key==='leftPedals'?p.leftPedals?'چپ':'راست':labels[key][p[key]]
      control='<span class="end options">'+icon('minus',18)+'<b>'+value+'</b>'+icon('plus',18)+'</span>'
    }else{
      const on=key==='muted'?!p.muted:key==='fullscreen'?!!document.fullscreenElement:!!p[key]
      control='<span class="switch" aria-hidden="true"></span>'
      extra=' role="switch" aria-checked="'+on+'"'
    }
    return '<button class="row" data-action="'+action+'"'+extra+(blocked?' aria-disabled="true"':'')+'><span>'+title+'</span>'+control+'</button>'
  })
  return tabs+'<nav class="setList" aria-label="'+groups[group][0]+'">'+items.join('')+'</nav><p class="optionHelp"></p>'
}
export function adjustVolume(menu,target,commit){
  const row=target.closest('.soundLevel')
  if(!row)return
  const app=menu.app,name=row.dataset.action.slice(4)
  const value=clamp(Math.round(Number(target.value)),0,100)
  target.style.setProperty('--volume',value+'%')
  row.querySelector('output').textContent=value+'%'
  app.prefs[name]=value/100
  app.prefs.muted=false
  menu.root.querySelector('[data-action="set-muted"]')?.setAttribute('aria-checked','true')
  app.audio.apply()
  if(commit){
    app.hud.updatePrefs(app.prefs)
    app.save()
  }
}
