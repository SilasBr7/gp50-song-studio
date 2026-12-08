// SPDX-License-Identifier: GPL-3.0-only
import type {ToneIntent} from './tone-engine.ts';
// Narrow editorial corrections from actually read artist/producer interviews.
// They do not turn the remaining third-party dataset into verified history.
export function applyReviewedEvidence(intent:ToneIntent):ToneIntent{
 const add=(url:string,context:'recording'|'unspecified'='recording')=>intent.references.push({url,origin:'research',context});
 if(intent.song==='Iris'&&intent.artist==='Goo Goo Dolls'){
  add('https://www.guitarworld.com/features/john-rzeznik-goo-goo-dolls-tunings');
  intent.uncertainties.push('Künstlerinterview bestätigt die offene B/D-Stimmung und eine fünfsaitige Iris-Gitarre (hohe E entfernt). Die sechssaitige Datensatzangabe und Matchless-Modellbehauptung sind damit nicht separat bestätigt. Stimmung und Arrangement sind nicht durch Preset-Effekte ersetzbar.');
 }
 if(intent.song==='Mayonaise'&&intent.artist==='The Smashing Pumpkins'){
  add('https://www.premierguitar.com/features/artist-features/the-billy-corgan-interview');
  intent.uncertainties.push('Corgan bestätigt Op-Amp Big Muff für Siamese Dream; genaue Mayonaise-Spur-/Spielerzuordnung und Reglerwerte im Datensatz nicht unabhängig bestätigt. Fuzz Face ist kein Op-Amp Big Muff.');
 }
 if(intent.song==='Supermassive Black Hole'&&intent.artist==='Muse'){
  add('https://www.guitarworld.com/features/muse-matt-bellamy-the-will-of-the-people');
  intent.uncertainties.push('Redaktionelle Korrektur des dünnen Datensatzes: Bellamy beschreibt die futuristische Produktion von Supermassive Black Hole und seine Fuzz-/DI-Arbeitsweise. Ein Fuzz-Ziel ist musikalische Ableitung; exaktes Pedal und Studioamp bleiben unbestätigt.');
  if(intent.role!=='clean'){intent.guitarTone.gainCharacter='fuzz';intent.guitarTone.effects=['fuzz',...intent.guitarTone.effects.filter(e=>e!=='fuzz'&&e!=='distortion')];}
 }
 if(intent.song==="Can't Stop"&&intent.artist==='Red Hot Chili Peppers'){
  add('https://www.guitarworld.com/features/john-frusciante-best-red-hot-chili-peppers-guitar-moments');
  intent.uncertainties.push('Quellenkonflikt: Der redaktionell gelesene Bericht beschreibt Strat/Bridge-Pickup und Marshall-Major-/Super-Bass-Ära; die genaue Telecaster-Angabe des Datensatzes gilt nicht als bestätigt. Anschlag, Dämpfung und Dynamik prägen den Riffklang.');
 }
 return intent;
}
