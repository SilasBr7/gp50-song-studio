// SPDX-License-Identifier: GPL-3.0-only
import {SONG_INDEX,customSong} from '../src/core/tone-library.ts';
import {normalize} from '../src/core/songs.ts';
import {intentFromSources,type ToneIntent} from '../src/core/tone-engine.ts';
import type {Variant} from '../src/core/preset.ts';
export const SONG_CASES:[string,string][]=[
 ['Iris','Goo Goo Dolls'],['Numb','Linkin Park'],['Mayonaise','The Smashing Pumpkins'],['My Own Prison','Creed'],['Supermassive Black Hole','Muse'],['Come As You Are','Nirvana'],['Where the Streets Have No Name','U2'],['Enter Sandman','Metallica'],["Can't Stop",'Red Hot Chili Peppers'],['Slow Dancing in a Burning Room','John Mayer'],['fleabag','Yungblud'],['Back in Black','AC/DC'],
 ['Master of Puppets','Metallica'],['Smells Like Teen Spirit','Nirvana'],['Comfortably Numb','Pink Floyd'],["Sweet Child O' Mine","Guns N' Roses"],['Under the Bridge','Red Hot Chili Peppers'],['My Own Summer (Shove It)','Deftones'],['Creep','Radiohead'],['Pride and Joy','Stevie Ray Vaughan & Double Trouble'],['Folsom Prison Blues','Johnny Cash'],['Only Shallow','My Bloody Valentine'],['Le Freak','Chic'],['Blitzkrieg Bop','Ramones'],['Your Hand in Mine','Explosions in the Sky'],['Plug In Baby','Muse'],['Little Wing','Jimi Hendrix'],['Sultans of Swing','Dire Straits'],['Message in a Bottle','The Police'],['Everlong','Foo Fighters'],['Killing in the Name','Rage Against the Machine'],['Sweet Home Alabama','Lynyrd Skynyrd'],['Hotel California','Eagles'],['Paranoid','Black Sabbath'],['Seven Nation Army','The White Stripes'],['Reptilia','The Strokes']
];
export function comparisonCases(){return SONG_CASES.flatMap(([title,artist])=>(['rhythm','lead'] as Variant[]).map(role=>{
 const song=SONG_INDEX.find(s=>normalize(s.title)===normalize(title)&&normalize(s.artist)===normalize(artist))??customSong(title,artist);
 const intent:ToneIntent=intentFromSources(title,artist,role,song.tones);
 if(song.origin==='custom'){
  // Authored acceptance hypotheses, never purported studio equipment.
  const creed=artist==='Creed';Object.assign(intent.guitarTone,{ampFamily:creed?(role==='rhythm'?'mesa':'fender'):'marshall',gain:creed?(role==='rhythm'?7:3.2):6.2,gainCharacter:creed&&role==='lead'?'crunch':'distortion',effects:creed&&role==='lead'?['flanger']:[],cabinetCharacter:creed&&role==='lead'?'combo':'4x12'});
  intent.uncertainties.push('Authored musical test hypothesis; no verified recording rig or dataset source.');
 }
 return{id:title+'|'+artist+'|'+role,song,role,intent,origin:song.origin==='custom'?'authored-hypothesis':'licensed-dataset'};
}));}
