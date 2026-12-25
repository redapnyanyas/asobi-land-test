'use strict';
const $=id=>document.getElementById(id);
const samples={
 'きゃ':{ipa:'kʲa',example:'きゃべつ'},'きゅ':{ipa:'kʲɯ',example:'きゅうり'},
 'しゃ':{ipa:'ɕa',example:'しゃしん'},'しゅ':{ipa:'ɕɯ',example:'しゅくだい'},
 'しょ':{ipa:'ɕo',example:'しょくぱん'},'ちゃ':{ipa:'tɕa',example:'おちゃ'},
 'じゃ':{ipa:'dʑa',example:'じゃがいも'}
};
let active='きゃ';let voices=[];
function showSelection(){
 $('syllables').innerHTML='';
 for(const key of Object.keys(samples)){
  const btn=document.createElement('button');btn.textContent=key;btn.className='sound';btn.setAttribute('aria-pressed',String(key===active));
  btn.style.background=key===active?'#ffc985':'white';btn.onclick=()=>{active=key;showSelection();$('status').textContent='「'+key+'」を選択しました。'};$('syllables').append(btn);
 }
}
function listVoices(){
 if(!('speechSynthesis' in window))return;
 voices=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ja'));
 const current=$('voice').value;
 $('voice').innerHTML='<option value="">端末の標準音声（自動）</option>';
 voices.forEach((v,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.textContent=v.name+'（'+v.lang+'）';$('voice').append(opt)});
 if([...$('voice').options].some(o=>o.value===current))$('voice').value=current;
}
function speak(method){
 if(!('speechSynthesis' in window)){$('status').textContent='このブラウザは読み上げ機能に対応していません。';return}
 speechSynthesis.cancel();
 const item=samples[active];
 let spoken=active;
 if(method==='spaced')spoken=active+'。';
 if(method==='ssml')spoken='<speak xml:lang="ja-JP"><phoneme alphabet="ipa" ph="'+item.ipa+'">'+active+'</phoneme></speak>';
 if(method==='sample')spoken=item.example;
 const utterance=new SpeechSynthesisUtterance(spoken);
 utterance.lang='ja-JP';utterance.rate=Number($('rate').value);utterance.pitch=1;
 if($('voice').value!=='')utterance.voice=voices[Number($('voice').value)]||null;
 const label={plain:'① 文字だけ',spaced:'② 発音補助',ssml:'③ SSML・IPA',sample:'④ 例単語'}[method];
 $('status').textContent=label+'／「'+active+'」を再生します。'+(method==='ssml'?' タグをそのまま読む場合は非対応です。':'');
 utterance.onerror=e=>{$('status').textContent=label+'：読み上げエラー（'+e.error+'）。'};
 utterance.onend=()=>{$('status').textContent=label+'：再生終了。どう聞こえたかを確認してください。'};
 setTimeout(()=>speechSynthesis.speak(utterance),100);
}
document.querySelectorAll('[data-method]').forEach(b=>b.addEventListener('click',()=>speak(b.dataset.method)));
$('stop').onclick=()=>{speechSynthesis.cancel();$('status').textContent='停止しました。'};
if('speechSynthesis' in window){listVoices();speechSynthesis.onvoiceschanged=listVoices}
showSelection();
