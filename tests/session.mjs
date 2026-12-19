// Offline integration test with simulated DOM and network. No submissions.
import assert from 'node:assert/strict';
class Field extends EventTarget {
  value=''; dataset={}; style={}; classList={add(){},remove(){},toggle(){}};
  setSelectionRange(i,j){this.selectionStart=i;this.selectionEnd=j}
  querySelector(){return null}
  focus(){} blur(){} setAttribute(){} add(){} appendChild(){} scrollIntoView(){}
}
globalThis.window=globalThis;
globalThis.Option=Field;
globalThis.document=Object.assign(new Field(),{
 body:new Field(),getElementById:()=>new Field(),querySelector:()=>new Field(),
 createElement:()=>new Field(),createDocumentFragment:()=>new Field(),createTextNode:()=>new Field()
});
globalThis.fetch=async url=>({ok:true,json:async()=>String(url).includes('verifyRoll')?
 {allowed:true}:String(url).endsWith('manifest.json')?{lessons:[{id:1,file:'lesson.json',title:'Hindi'}]}:
 {text:'माँ दिन-रात हिंदी पढ़ती हैं।'}});
const {init}=await import('../modules/main.js');
const {DOM:d}=await import('../modules/dom.js');
const {state}=await import('../modules/state.js');
const {startPractice,openPause,openHelp,closePracticeOverlay}=await import('../modules/session.js');
d.languageSelect.value='hindi';
d.modeSelect.value='learning';
await init();
d.nameInput.value='Tester';
d.rollInput.value='012345';
const field=d.inputField;
function send(type,props={}){
 return field.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props));
}
for(const mode of ['learning','test']){
 d.modeSelect.value=mode;
 d.durationSelect.value='15';
 d.lessonSelect.value='1';
 d.modeSelect.dispatchEvent(new Event('change'));
 await startPractice();
 assert.equal(state.timerStarted,true);
 openPause();
 assert.equal(state.timerStarted,false);
 assert.equal(state.isPaused,true);
 closePracticeOverlay();
 assert.equal(state.timerStarted,true);
 openHelp();
 assert.equal(state.timerStarted,false);
 assert.equal(state.isHelpOpen,true);
 closePracticeOverlay();
 assert.equal(state.timerStarted,true);
 send('compositionstart');
 field.value='माँ';
 send('input',{isComposing:true});
 assert.equal(state.typedWords.length,0);
 send('compositionend');
 if(mode==='learning'){
   assert.match(d.assistCard.innerHTML,/chip match/);
   assert.equal(send('keydown',{key:'Backspace'}),false);
 }
 field.value+=' दिन-रात ';
 send('input');
 assert.equal(state.currentWordIndex,2);
 if(mode==='test'){
   field.value+='x ';
   send('input');
   for(let i=0;i<2;i++){
     assert.ok(send('beforeinput',{inputType:'deleteContentBackward'}));
     field.value=field.value.slice(0,-1);
     send('input');
   }
   assert.equal(state.backspaceCount,2);
 }
 field.value+='हिंदी पढ़ती हैं।';
 send('input');
 d.submitButton.dispatchEvent(new Event('click'));
 assert.equal(d.correctResult.textContent,'5 / 5');
 assert.equal(d.accuracyResult.textContent,'100%');
 console.log(mode,'passed');
}
