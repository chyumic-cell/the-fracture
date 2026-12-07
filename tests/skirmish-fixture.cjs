'use strict';
// Tests that exercise a specific civilization or terrain choose their fixture explicitly.
module.exports=async page=>page.evaluate(()=>{for(const [id,value]of Object.entries({faction:'humans',opponent:'reptilians',theme:'Kareth',environment:'varied',layout:'natural',size:'200'})){const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('change'));}});
