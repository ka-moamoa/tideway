import {chromium} from 'playwright'

// Playwright's nonpersistent launch creates a temporary profile for either
// executable. Callers close the browser in finally to release that profile.
export async function launchBrowser({gpu=true}={}){
 const chrome=process.env.TIDEWAY_CHROME==='1'
 const shell=process.env.TIDEWAY_SHELL
 const args=['--enable-unsafe-swiftshader']
 if(gpu)args.unshift('--enable-gpu')
 try{
   // Leave channel unset for the Playwright Chromium headless shell.
   return await chromium.launch({headless:true,args,...(chrome?{channel:'chrome'}:shell?{executablePath:shell}:{})})
 }catch(cause){
   const hint=chrome
     ?'Chrome was explicitly requested. Check the Chrome installation or unset TIDEWAY_CHROME to use Playwright Chromium.'
     :'Check the Playwright Chromium installation with "npx playwright install chromium --only-shell".'
   throw new Error('Tideway could not start the headless browser. '+hint,{cause})
 }
}
