const { chromium } = require('playwright'); const path=require('path');
(async()=>{const d=process.argv[2]; const b=await chromium.launch(); const p=await b.newPage();
await p.goto('file://'+path.join(d,'riftmere.html'),{waitUntil:'networkidle'});
await p.pdf({path:path.join(d,'Riftmere-Ueberblick.pdf'),format:'A4',printBackground:true,preferCSSPageSize:true});
await b.close();})();
