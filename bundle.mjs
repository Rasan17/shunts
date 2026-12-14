// Generate the downloadable standalone copy from the same files used on the hosted site.
import {readFileSync,writeFileSync} from 'node:fs';
import {ris} from './references.js';
import {release} from './model.js';
import {Script} from 'node:vm';
const read=name=>readFileSync(name,'utf8');
writeFileSync('CSF-Shunt-Hydrodynamics.ris',ris());
let js='"use strict";\n';
for(const name of ['model','icons','terms','references','course','plot','reading','trends','devices','asd','app']){
 let code=read(name+'.js');
 const exports=[...code.matchAll(/^export (?:function|const) (\w+)/gm)].map(m=>m[1]);
 if(name==='model')exports.push('PA_HG','HG');
 code=code.replace(/^import \{([^}]+)\} from '\.\/(\w+)\.js';/gm,'const {$1}=mod_$2;').replace(/^export /gm,'');
 js+='const mod_'+name+'=(()=>{\n'+code+'\nreturn {'+exports.join(',')+'};\n})();\n';
}
js=js.replace(/ if\(el\.classList\.contains\('offline'\)\)\{[\s\S]*?\n \}\n closeMenus\(\);/,' closeMenus();');
new Script(js);
const logo='data:image/svg+xml;base64,'+Buffer.from(read('logo.svg')).toString('base64');
// Pin the hosted scripts, their imports and the download to the same release.
// A browser may otherwise reuse the last release after a new deployment.
const version=release.split(' ')[1];
const modules=['model','icons','terms','references','plot','reading','course','trends','devices','asd'];
const imports=Object.fromEntries(modules.map(name=>['./'+name+'.js','./'+name+'.js?v='+version]));
const scripts='<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
 '<script type="module" src="app.js?v='+version+'"></script>';
const source=read('index.html');
const hosted=source
 .replace(/href="styles\.css[^"]*"/,'href="styles.css?v='+version+'"')
 .replace(/(?:<script type="importmap">.*?<\/script>\n)?<script type="module" src="app\.js[^"]*"><\/script>/,scripts)
 .replace(/href="ShuntLab-Offline\.html[^"]*"/,'href="ShuntLab-Offline.html?v='+version+'"');
if(!hosted.includes(scripts)||!hosted.includes('href="ShuntLab-Offline.html?v='+version+'"'))throw Error('Missing release links');
if(hosted!==source)writeFileSync('index.html',hosted);
let html=hosted
 .replace(/<a class="offline"[^\n]+/,'')
 .replaceAll('logo.svg',logo)
 .replace('<link rel="stylesheet" href="styles.css?v='+version+'">',()=>'<style>\n'+read('styles.css')+'\n</style>')
 .replace(scripts,'')
 .replace('</body>',()=>'<script>\n'+js+'\n</script>\n</body>')
 .replaceAll('href="CSF-Shunt-Hydrodynamics.ris" download','href="#ris" download="CSF-Shunt-Hydrodynamics.ris"');
if(/(?:src|href)="(?!data:|https:|mailto:|#)[^"]+"/.test(html))throw Error('Offline page contains an unresolved local link');
writeFileSync('ShuntLab-Offline.html',html);
