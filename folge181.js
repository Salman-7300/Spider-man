// Replaying a tiny list of completed choices avoids persisting a runtime snapshot.
window.CITY_SIGNAL=function(store){
 const key='city-swing.signal.v1';let path=[],active=null;
 const read=()=>{const story=new window.inkjs.Story(window.SIGNAL181);
   function step(i){
     if(i!==undefined)story.ChooseChoiceIndex(i);
     let text='',art='';
     while(story.canContinue){text+=story.Continue();art=story.currentTags?.[0]||art}
     return {text:text.trim(),art,choices:story.currentChoices.map(c=>c.text)}
   }
   let node=step();for(const i of path)node=step(i);
   return {node,step};
 };
 try{const a=JSON.parse(store?.getItem(key)||'[]');
   if(Array.isArray(a)&&a.length<=4&&a.every(Number.isInteger)){path=a;read()}
 }catch{path=[]}
 function save(){try{store?.setItem(key,JSON.stringify(path))}catch{}}
 return {
  sync(mission){if(active && active.mission!==mission)active=null},
  view(){return { ...(active?active.next:read().node),phase:path.length,active:!!active }},
  choose(i,start){
    if(active)return false;
    const {node,step}=read();
    if(!Number.isInteger(i)||!node.choices[i])return false;
    const next=step(i);
    if(next.art==='ende'){path.push(i);save();return true}
    if(!['zeuge','rtw','kuehl','lager'].includes(next.art))return false;
    const mission=start(next.art);
    if(!mission)return false;
    active={i,mission,next};return true;
  },
  finish(mission,ok){
    if(!active||active.mission!==mission)return false;
    if(ok){path.push(active.i);save()}
    active=null;return true;
  },
  reset(){if(!active&&!read().node.choices.length){path=[];save()}}
 }
};
