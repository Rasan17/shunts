// Bibliographic metadata checked against PubMed. The static RIS is built from this collection.
export const refs = [
 {pmid: "9010399", doi: "10.1136/jnnp.62.1.43",
 title: "Hydrodynamic properties of hydrocephalus shunts: United Kingdom Shunt Evaluation Laboratory",
 authors:["Czosnyka, M.", "Czosnyka, Z.", "Whitehouse, H.", "Pickard, J. D."],
 journal:"Journal of Neurology, Neurosurgery & Psychiatry",year:1997,volume:62,issue:1,start:43,end:50,
 note:"The UK Shunt Evaluation Laboratory tested seven valve models. A long distal catheter increased resistance by 100–200% in their experiments. The authors also examined siphoning, pulsation and external pressure."},
 {pmid: "16808836", doi:"10.1186/1743-8454-3-9",
 title:"In vitro hydrodynamic properties of the Miethke proGAV hydrocephalus shunt",
 authors:["Allin, David M.", "Czosnyka, Zofia H.", "Czosnyka, Marek", "Richards, Hugh K.", "Pickard, John D."],
 journal:"Cerebrospinal Fluid Research",year:2006,volume:3,start:9,
 note:"The authors tested three proGAV valves. They measured open resistance with and without a distal catheter and recorded the change in operating pressure when they turned the gravitational unit upright."},
 {pmid:"22295926", doi:"10.3171/2011.11.PEDS11255",
 title:"Flow characteristics of cerebrospinal fluid shunt tubing",
 authors:["Cheatle, Joseph T.", "Bowder, Alexis N.", "Agrawal, Sandeep K.", "Sather, Michael D.", "Hellbusch, Leslie C."],
 journal:"Journal of Neurosurgery: Pediatrics",year:2012,volume:9,issue:2,start:191,end:197,
 note:"This laboratory study examined length, connectors and explanted tubing. The simulator represents a single uniform tube and omits local connector losses."},
 {pmid:"33803977",doi:"10.3390/jcm10061210",
 title:"How to Choose a Shunt for Patients with Normal Pressure Hydrocephalus: A Short Guide to Selecting the Best Shunt Assembly",
 authors:["Sahuquillo, Juan","Rosas, Katiuska","Calvo, Helena","Alcina, Aloma","Gándara, Dario","López-Bermeo, Diego","Poca, Maria-Antonia"],
 journal:"Journal of Clinical Medicine",year:2021,volume:10,issue:6,start:1210,
 note:"Equations 1–3 and Figure 2 explain Poiseuille flow, resistance in series and the effect of the vertical separation between catheter tips on driving pressure."},
 {pmid:"9732257",doi:"10.1159/000028659",
 title:"Effects of proteins, blood cells and glucose on the viscosity of cerebrospinal fluid",
 authors:["Bloomfield, I. G.", "Johnston, I. H.", "Bilston, L. E."],
 journal:"Pediatric Neurosurgery",year:1998,volume:28,issue:5,start:246,end:251,
 note:"CSF samples from 23 patients showed Newtonian behaviour at the shear rates studied. The reported viscosity range at 37 °C was 0.7–1.0 mPa·s."}
];
export function ris(){
 return refs.map(r=>["TY  - JOUR",...r.authors.map(a=>"AU  - "+a),"TI  - "+r.title,
 "JO  - "+r.journal,"PY  - "+r.year,"VL  - "+r.volume,r.issue&&"IS  - "+r.issue,
 "SP  - "+r.start,r.end&&"EP  - "+r.end,"DO  - "+r.doi,"AN  - "+r.pmid,
 "UR  - https://pubmed.ncbi.nlm.nih.gov/"+r.pmid+"/","ER  - "].filter(Boolean).join("\r\n")).join("\r\n\r\n")+"\r\n";
}
