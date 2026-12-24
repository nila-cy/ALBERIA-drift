import {lineup,colours} from './motor.js'
import {raceGrid} from './race.js'
import {timeStr} from './route.js'
import {lengthLabel} from './hud.js'

// Keep finished times separate from the live distance to the leader.
// The field freezes the instant you cross. No invented times for cars behind.
export function raceTable(s,p){
  const grid=!s.competing
  const rows=grid?[...raceGrid,{name:'شما',player:true,carId:s.carId}]:s.race.order
  const first=rows[0]
  const gap=r=>{
    if(grid)return ''
    if(r===first)return r.finishTime==null?'پیشتاز':timeStr(r.finishTime)
    if(r.finishTime!=null)return '+'+(r.finishTime-first.finishTime).toFixed(3)+' ثانیه'
    const d=first.d-r.d
    if(d<.05)return 'هم‌سطح'
    return lengthLabel(d,p.imperial)+(first.finishTime==null?'':' باقی‌مانده')
  }
  return '<table class="lapChart places"><thead><tr><th>Pos</th><th>Driver</th><th>Car</th>'+
    (grid?'':'<th>'+(first.finishTime==null?'اختلاف':'نتیجه')+'</th>')+'</tr></thead><tbody>'+
    rows.map((r,i)=>{
      const tint=r.player?p.paints[s.carId]:r.tint
      return '<tr'+(r.player?' class="playerRow"':'')+'><td>'+(i+1)+'</td><th scope="row">'+r.name+'</th>'+
        '<td><i style="--paint:'+colours[tint][1]+'"></i>'+lineup[r.carId].name+'</td>'+
        (grid?'':'<td>'+gap(r)+'</td>')+'</tr>'
    }).join('')+'</tbody></table>'
}
export function raceResult(s){
  const r=s.race
  const pos=['پیروزی','رتبه دوم','رتبه سوم','رتبه چهارم','رتبه پنجم','رتبه ششم'][r.place-1]
  return '<span class="raceResult">'+pos+'</span> &nbsp; '+timeStr(s.timing)
}
