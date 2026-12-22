// M05 a11y checks + error report scrubbing.
export function a11yIssues(elements){ // [{tag,label,width,height}]
  const out=[];
  for(const e of elements){
    if((e.tag==='button'||e.tag==='a')&&!e.label)out.push(`unlabeled ${e.tag}`);
    if(e.width&&e.width<44)out.push(`touch target ${e.width}px <44`);
    if(e.tag==='img'&&e.alt===undefined)out.push('img missing alt');
  }
  return out;
}
export function scrub(text){
  return String(text)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g,'[email]')
    .replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g,'[card]')
    .replace(/(token|password|secret)=\S+/gi,'$1=[redacted]');
}
