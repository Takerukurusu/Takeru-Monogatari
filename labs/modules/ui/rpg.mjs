// Original 9×9 masks. Each row is a nine-bit integer.
const masks = {
  home:[16,56,124,254,511,198,238,238,238],
  swords:[257,387,198,108,56,108,238,170,257],
  bike:[6,8,12,248,72,238,341,341,238],
  person:[56,68,68,68,56,0,124,238,511],
  book:[0,238,273,381,273,381,273,238,16],
  flag:[224,284,259,259,316,480,256,256,256],
  calendar:[68,511,257,511,257,341,257,341,511],
  star:[16,56,56,511,254,124,108,198,130]
};

export function createRpg(doc, ui) {
  function node(tag, kind, text) {
    const n = doc.createElement(tag);
    n.className = 'tm6-' + kind;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function icon(name) {
    if (!Object.hasOwn(masks,name)) throw new TypeError('Unknown pixel icon');
    const n = node('span','pixel');
    n.setAttribute('aria-hidden','true');
    for (const row of masks[name]) {
      for (let bit=8; bit>=0; bit--) {
        n.append(node('i', row & (1<<bit) ? 'ink' : 'blank'));
      }
    }
    return n;
  }
  function tile({icon: key, ...options}) {
    const b = ui.button({...options,variant:'secondary'});
    b.classList.add('tm6-tile');
    b.prepend(icon(key));
    return b;
  }
  function menu(options, dock) {
    if (dock && options.items.length !== 5) throw new RangeError('Five destinations required');
    const nav = ui.navigation(options);
    nav.element.classList.add(dock ? 'tm6-dock' : 'tm6-tabs');
    if (dock) options.items.forEach((item,i) => nav.element.children[i].prepend(icon(item.icon)));
    return nav;
  }
  function experience({value,max,label='EXP'}) {
    const bar = node('div','meter');
    bar.setAttribute('role','progressbar');
    bar.setAttribute('aria-label',label);
    bar.setAttribute('aria-valuemin','0');
    const fill = node('div','fill');
    bar.append(fill);
    function update(current,total=max) {
      if (![current,total].every(Number.isFinite) || total<=0 || current<0 || current>total)
        throw new RangeError('Invalid progress');
      max=total;
      fill.style.width = (current/total*100)+'%';
      bar.setAttribute('aria-valuenow',String(current));
      bar.setAttribute('aria-valuemax',String(total));
    }
    update(value,max);
    return {element:bar,update};
  }
  function profile({name,level,value,max,avatar}) {
    const panel = ui.panel({title:name});
    panel.classList.add('tm6-profile');
    const title = panel.firstElementChild;
    title.append(node('strong','level','Lv. '+level));
    panel.prepend(avatar ?? icon('person'));
    const bar = experience({value,max});
    panel.append(bar.element,node('small','caption','EXP  '+value+' / '+max));
    return panel;
  }
  function group({title,count,content}) {
    const details=node('details','group');
    const summary=node('summary','summary');
    summary.append(icon('flag'),node('span','name',title),node('small','caption',count));
    const body=node('div','body');
    body.append(content);
    details.append(summary,body);
    return details;
  }
  function header({title,onBack,onAdd,backLabel='返回',addLabel='新增'}) {
    const h=node('header','header');
    h.append(ui.button({label:backLabel,variant:'secondary',onClick:onBack,disabled:!onBack}),
      node('h2','heading',title));
    const add=ui.button({label:'＋',variant:'secondary',onClick:onAdd,disabled:!onAdd});
    add.setAttribute('aria-label',addLabel);
    h.append(add);
    return h;
  }
  function skeleton({lines=3,label='加载中'}={}) {
    if(!Number.isInteger(lines)||lines<1||lines>12)throw new RangeError('lines');
    const box=node('div','skeleton');box.setAttribute('role','status');box.setAttribute('aria-label',label);
    for(let i=0;i<lines;i++)box.append(node('div','skeleton-line'));
    return box;
  }
  function offline({label='离线中，恢复连接后自动同步'}={}) {
    const bar=node('div','offline',label);bar.setAttribute('role','status');return bar;
  }
  // Virtual window: renders only the visible slice of a long list.
  function virtualList({items,rowHeight=48,height=480,render}={}) {
    if(!Array.isArray(items)||typeof render!=='function')throw new TypeError('items/render');
    const box=node('div','virtual');box.style.height=height+'px';
    const spacer=node('div','virtual-spacer');spacer.style.height=items.length*rowHeight+'px';spacer.style.position='relative';
    box.append(spacer);
    function paint(){
      const start=Math.max(0,Math.floor(box.scrollTop/rowHeight)-2);
      const end=Math.min(items.length,start+Math.ceil(height/rowHeight)+4);
      spacer.replaceChildren();
      for(let i=start;i<end;i++){
        const row=node('div','virtual-row');row.style.position='absolute';row.style.top=i*rowHeight+'px';
        row.style.height=rowHeight+'px';row.style.left='0';row.style.right='0';
        row.append(render(items[i],i));spacer.append(row);
      }
    }
    box.addEventListener('scroll',paint,{passive:true});paint();
    return Object.freeze({element:box,refresh:paint});
  }
  return Object.freeze({icon,tile,experience,profile,group,header,skeleton,offline,virtualList,
    dock: options=>menu(options,true),tabs: options=>menu(options,false)});
}
