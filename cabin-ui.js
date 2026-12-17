// Keep one set of scene controls. The floating actions reuse the same handlers.
export function createCabinUI(){
  const $=id=>document.getElementById(id);
  const state=$('state'), scrim=document.querySelector('.scrim');
  const dock=document.querySelector('.dock'), context=$('context'), nearby=$('nearby');
  const body=document.body;
  let active=null, feedback=0, lastAction=null;
  let onPause=()=>{};
  function close(restore=true){
    if(!active)return;
    const trigger=active;
    $(trigger.getAttribute('aria-controls')).hidden=true;
    trigger.setAttribute('aria-expanded','false');
    active=null;
    scrim.hidden=true;
    body.classList.remove('panel-open');
    if(restore)trigger.focus({preventScroll:true});
  }
  function toggle(trigger){
    const alreadyOpen=trigger===active;
    close(false);
    if(alreadyOpen)return;
    onPause();
    active=trigger;
    const panel=$(trigger.getAttribute('aria-controls'));
    trigger.setAttribute('aria-expanded','true');
    panel.hidden=scrim.hidden=false;
    body.classList.add('panel-open');
    panel.querySelector('.panel-body').scrollTop=0;
    panel.querySelector('[data-dismiss]').focus({preventScroll:true});
  }
  for(const trigger of dock.querySelectorAll('[aria-controls]'))trigger.onclick=()=>toggle(trigger);
  for(const button of document.querySelectorAll('[data-dismiss]'))button.onclick=()=>close();
  $('roomMenu').addEventListener('click',event=>{
    if(event.target.closest('button:not([data-dismiss])'))close(false);
  },true);
  $('roomPhotos').addEventListener('click',()=>close(false),true);
  window.addEventListener('keydown',e=>{
    if(!active||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}
    if(e.key==='Tab'){
      const items=[...document.querySelectorAll('.dock button,.panel:not([hidden]) :is(button,summary,input,select)')]
        .filter(b=>!b.disabled&&b.getClientRects().length);
      const current=items.indexOf(document.activeElement);
      if((current===0&&e.shiftKey)||(current===items.length-1&&!e.shiftKey)){
        e.preventDefault();items[e.shiftKey?items.length-1:0]?.focus();
      }
    }
  },true);
  const presets=$('lightingPreset'), choices=$('moods');
  for(const option of presets.options){
    const button=document.createElement('button');
    button.textContent=option.textContent;
    button.dataset.mood=option.value;
    button.onclick=()=>{
      presets.value=option.value;
      presets.dispatchEvent(new Event('change',{bubbles:true}));
    };
    choices.append(button);
  }
  function updateMood(){
    for(const item of choices.children)item.setAttribute('aria-pressed',String(item.dataset.mood===presets.value));
  }
  presets.addEventListener('change',updateMood);
  updateMood();
  new MutationObserver(()=>{
    clearTimeout(feedback);
    const visible=state.textContent&&!body.classList.contains('cabin-outside');
    state.classList.toggle('shown',!!visible);
    if(visible)feedback=setTimeout(()=>state.classList.remove('shown'),3600);
  }).observe(state,{childList:true,characterData:true,subtree:true});
  function actions(entries){
    context.replaceChildren();
    context.hidden=!entries.length;
    for(const [label,control] of entries){
      const action=document.createElement('button');
      action.textContent=label;
      action.onclick=()=>{close(false);control.click();};
      context.append(action);
    }
  }
  function offer(target,label=''){
    if(target===lastAction&&label===nearby.textContent)return;
    lastAction=target;
    nearby.hidden=!target;
    nearby.textContent=label;
    nearby.onclick=target?()=>target.click():null;
  }
  return {close,offer,actions,updateMood,get busy(){return !!active;},onPause(fn){onPause=fn;}};
}
