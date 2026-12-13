// Generate the downloadable standalone copy from the same files used on the hosted site.
import {readFileSync,writeFileSync} from 'node:fs';
import {ris} from './references.js';
import {Script} from 'node:vm';
const read=name=>readFileSync(name,'utf8');
writeFileSync('CSF-Shunt-Hydrodynamics.ris',ris());
let js='"use strict";\n';
for(const name of ['model','icons','references','plot','reading','app']){
 let code=read(name+'.js');
 const exports=[...code.matchAll(/^export (?:function|const) (\w+)/gm)].map(m=>m[1]);
 if(name==='model')exports.push('PA_HG','HG');
 code=code.replace(/^import \{([^}]+)\} from '\.\/(\w+)\.js';/gm,'const {$1}=mod_$2;').replace(/^export /gm,'');
 js+='const mod_'+name+'=(()=>{\n'+code+'\nreturn {'+exports.join(',')+'};\n})();\n';
}
js=js.replace(/ if\(el\.classList\.contains\('offline'\)\)\{[\s\S]*?\n \}\n closeMenus\(\);/,' closeMenus();');
new Script(js);
const logo='data:image/svg+xml;base64,'+Buffer.from(read('logo.svg')).toString('base64');
let html=read('index.html')
 .replace(/<a class="offline"[^\n]+/,'')
 .replaceAll('logo.svg',logo)
 .replace('<link rel="stylesheet" href="styles.css">',()=>'<style>\n'+read('styles.css')+'\n</style>')
 .replace('<script type="module" src="app.js"></script>','')
 .replace('</body>',()=>'<script>\n'+js+'\n</script>\n</body>')
 .replaceAll('href="CSF-Shunt-Hydrodynamics.ris" download','href="#ris" download="CSF-Shunt-Hydrodynamics.ris"');
if(/(?:src|href)="(?!data:|https:|mailto:|#)[^"]+"/.test(html))throw Error('Offline page contains an unresolved local link');
writeFileSync('ShuntLab-Offline.html',html);
