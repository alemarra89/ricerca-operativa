import test from 'node:test';
import assert from 'node:assert/strict';
import { importQuestions } from '../scripts/import-questions.mjs';

const header = ['Capitolo','Domanda','Risposta 1','Risposta 2','Risposta 3','Risposta 4','Risposta Esatta','Note'];
const catalog = [{id:1,title:'Primo capitolo'},{id:2,title:'Secondo capitolo'}];
const source = rows=>({rows:[[],header,...rows],fetchedAt:'2026-11-05T10:00:00Z'});
const question = (chapter,number)=>[String(chapter),`Domanda ${number}`,'A','B','C','D','C',''];
const ten = Array.from({length:10},(_,i)=>question(1,i+1));

test('Bonus è disponibile dalla prima domanda valida',()=>{
  const result=importQuestions(source([question('bonus',1)]),catalog);
  const bonus=result.chapters.find(c=>c.id==='bonus');
  assert.deepEqual([bonus.title,bonus.questionCount,bonus.available,bonus.status],['Bonus',1,true,'ready']);
  assert.equal(result.questions[0].id,'bonus-1');
  assert.equal(result.questions[0].chapterId,'bonus');
  assert.equal(result.chapters[0].available,false);
});

test('Bonus cresce oltre dieci domande e accetta maiuscole e spazi',()=>{
  const rows=Array.from({length:35},(_,i)=>question(i%2?' BONUS ':'bonus',i+1));
  const result=importQuestions(source([...ten,...rows]),catalog);
  assert.equal(result.questions.length,45);
  assert.equal(result.chapters.find(c=>c.id==='bonus').questionCount,35);
  assert.deepEqual(result.questions.slice(0,10),importQuestions(source(ten),catalog).questions);
  assert.equal(result.questions.at(-1).id,'bonus-35');
});

test('Le bozze Bonus non escludono le domande valide e mantengono le posizioni',()=>{
  const rows=[question('bonus',1),['bonus'],['bonus','Bozza','A','B','C','C','C'],question('bonus',4)];
  const draft=importQuestions(source([...ten,...rows]),catalog);
  const bonus=draft.chapters.find(c=>c.id==='bonus');
  assert.equal(bonus.available,true);
  assert.equal(bonus.issues.length,1);
  assert.equal(bonus.issues[0].row,15);
  assert.deepEqual(draft.questions.filter(q=>q.chapterId==='bonus').map(q=>q.id),['bonus-1','bonus-4']);
  rows[1]=question('bonus',2);
  rows[2]=question('bonus',3);
  const complete=importQuestions(source([...ten,...rows,question('bonus',5)]),catalog);
  assert.equal(complete.chapters.find(c=>c.id==='bonus').questionCount,5);
  assert.deepEqual(complete.questions.find(q=>q.id==='bonus-4'),draft.questions.find(q=>q.id==='bonus-4'));
});

test('Bonus senza domande valide resta disabilitato senza bloccare i capitoli',()=>{
  for(const rows of [[],[['bonus']],[['bonus','Bozza']]]){
    const result=importQuestions(source([...ten,...rows]),catalog);
    assert.equal(result.questions.length,10);
    assert.equal(result.chapters.find(c=>c.id==='bonus').available,false);
  }
});

test('Un capitolo completo è disponibile, uno vuoto rimane visibile e disabilitato',()=>{
  const result = importQuestions(source([...ten,...Array.from({length:10},()=>['2'])]),catalog);
  assert.equal(result.questions.length,10);
  assert.equal(result.chapters[0].available,true);
  assert.deepEqual([result.chapters[1].questionCount,result.chapters[1].available,result.chapters[1].status],[0,false,'empty']);
  assert.equal(result.questions[0].correctIndex,2);
});

test('Un capitolo numerato usa il numero effettivo di domande valide',()=>{
  for (const count of [1,9,10,11]) {
    const rows = Array.from({length:count},(_,index)=>question(8,index+1));
    const result = importQuestions(source(rows),[]);
    assert.equal(result.questions.length,count);
    assert.deepEqual(result.chapters[0],{id:8,title:'Capitolo 8',questionCount:count,available:true,status:'ready',issues:[]});
  }
});

test('Una soluzione mancante o ambigua esclude solo la domanda e indica la riga',()=>{
  for (const bad of [ ['1','Domanda','A','B','C','D','E'], ['1','Domanda','A','B','C','C','C'] ]) {
    const result = importQuestions(source([...ten.slice(0,9),bad]),catalog);
    assert.equal(result.questions.length,9);
    assert.equal(result.chapters[0].available,true);
    assert.equal(result.chapters[0].issues[0].row,12);
    const draft = importQuestions(source([bad]),catalog);
    assert.equal(draft.chapters[0].status,'incomplete');
    assert.equal(draft.chapters[0].available,false);
  }
});

test('Le posizioni delle domande rimangono stabili in presenza di righe ancora vuote',()=>{
  const rows = [...ten];
  rows[3] = ['1'];
  const result = importQuestions(source(rows),catalog);
  assert.equal(result.chapters[0].status,'ready');
  assert.equal(result.questions[3].id,'1-5');
  rows[3] = question(1,4);
  const complete = importQuestions(source(rows),catalog);
  assert.equal(complete.questions[4].id,'1-5');
});

test('Intestazioni errate e identificativi non validi interrompono l’importazione',()=>{
  assert.throws(()=>importQuestions({rows:[['Altro']]},catalog),/Intestazioni/);
  for (const invalid of ['Altro',0,-2,1.5,'']) {
    assert.throws(()=>importQuestions(source([question(invalid,1)]),catalog),/Capitolo non riconosciuto/);
  }
});

test('La versione cambia con i contenuti ma non con la data del download',()=>{
  const a = source(ten);
  const b = {...a,fetchedAt:'2026-11-06T10:00:00Z'};
  assert.equal(importQuestions(a,catalog).version,importQuestions(b,catalog).version);
  const changed = structuredClone(a);
  changed.rows[2][1] = 'Domanda corretta';
  assert.notEqual(importQuestions(a,catalog).version,importQuestions(changed,catalog).version);
});
