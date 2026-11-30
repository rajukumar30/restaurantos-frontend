"use client";
import {Children,isValidElement,useEffect,useId,useLayoutEffect,useRef,useState,type ReactNode,type SelectHTMLAttributes,type ReactElement,type CSSProperties,type KeyboardEvent} from "react";
import {createPortal} from "react-dom";
import {Check,ChevronDown} from "lucide-react";
type Option={value:string;label:string;disabled:boolean;group?:string};
type OptionProps={value?:string|number;children?:ReactNode;disabled?:boolean;label?:string};
function plain(node:ReactNode):string{return Children.toArray(node).map(n=>typeof n==="string"||typeof n==="number"?String(n):isValidElement(n)?plain((n.props as OptionProps).children):"").join("");}
function collect(node:ReactNode,group?:string,disabled=false):Option[]{
 return Children.toArray(node).flatMap(n=>{
  if(!isValidElement(n))return [];
  const p=(n as ReactElement<OptionProps>).props;
  if(n.type==="option"){const label=p.label??plain(p.children);return [{value:String(p.value??label),label,disabled:disabled||!!p.disabled,group}];}
  return collect(p.children,n.type==="optgroup"?p.label:group,disabled||!!p.disabled);
 });
}
type Props=SelectHTMLAttributes<HTMLSelectElement>;
/** Custom single-select UI with a real native form control for validation and FormData. */
export default function OrviloSelect(props:Props){
 const {children,multiple,size}=props;
 if(multiple||(size??1)>1)return <select {...props}>{children}</select>;
 return <SingleSelect {...props}/>;
}
function SingleSelect({children,value,defaultValue,onChange,onInvalid,disabled,required,className,style,id,title,onFocus,onBlur,...rest}:Props){
 const uid=useId(),listId=uid+"-options";
 const native=useRef<HTMLSelectElement>(null),trigger=useRef<HTMLButtonElement>(null),popup=useRef<HTMLDivElement>(null);
 const options=collect(children);
 const [internal,setInternal]=useState(()=>String(defaultValue??options.find(o=>!o.disabled)?.value??""));
 const [open,setOpen]=useState(false),[active,setActive]=useState(-1),[invalid,setInvalid]=useState(false),[label,setLabel]=useState("");
 const [position,setPosition]=useState<CSSProperties>({visibility:"hidden"}),[target,setTarget]=useState<HTMLElement|null>(null);
 const search=useRef({text:"",at:0});
 const selected=String(value??internal),selectedOption=options.find(o=>o.value===selected);
 useLayoutEffect(()=>{
  if(value===undefined&&native.current&&native.current.value!==internal)setInternal(native.current.value);
  const labels=Array.from(native.current?.labels??[]).map(l=>{const clone=l.cloneNode(true) as HTMLElement;clone.querySelectorAll("select,.orvilo-select").forEach(n=>n.remove());return clone.textContent?.trim()??"";}).filter(Boolean).join(" ");
  setLabel(old=>old===labels?old:labels);
 });
 useEffect(()=>{const form=native.current?.form;if(!form)return;const reset=()=>{setOpen(false);setInvalid(false);requestAnimationFrame(()=>{if(native.current)setInternal(native.current.value);});};form.addEventListener("reset",reset);return()=>form.removeEventListener("reset",reset);},[]);
 useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
 const enabled=(i:number)=>i>=0&&i<options.length&&!options[i].disabled;
 function start(dir=1){if(disabled)return;const index=options.findIndex(o=>o.value===selected&&!o.disabled);setActive(index>=0?index:dir>0?options.findIndex(o=>!o.disabled):options.reduce((last,o,i)=>o.disabled?last:i,-1));setOpen(true);}
 function move(dir:number){setActive(i=>{for(let j=1;j<=options.length;j++){const k=(i+dir*j+options.length)%options.length;if(enabled(k))return k;}return i;});}
 function choose(i:number){const o=options[i],el=native.current;if(!o||o.disabled||disabled||!el)return;setOpen(false);setInvalid(false);trigger.current?.focus();if(o.value===selected)return;el.value=o.value;el.dispatchEvent(new Event("change",{bubbles:true}));}
 function key(e:KeyboardEvent<HTMLButtonElement>){
  if(e.key==="Tab"){setOpen(false);return;}
  if(e.key==="Escape"&&open){e.preventDefault();e.stopPropagation();setOpen(false);return;}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const d=e.key==="ArrowDown"?1:-1;if(!open)start(d);else move(d);return;}
  if(e.key==="Home"||e.key==="End"){e.preventDefault();if(!open)start();setActive(e.key==="Home"?options.findIndex(o=>!o.disabled):options.reduce((last,o,i)=>o.disabled?last:i,-1));return;}
  if(e.key==="Enter"||e.key===" "){e.preventDefault();if(open)choose(active);else start();return;}
  if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();const now=Date.now(),text=(now-search.current.at<700?search.current.text:"")+e.key.toLowerCase();search.current={text,at:now};const i=options.findIndex(o=>!o.disabled&&o.label.toLowerCase().startsWith(text));if(i>=0){if(!open)start();setActive(i);}}
 }
 useLayoutEffect(()=>{
  if(!open)return;
  const el=trigger.current;if(!el)return;
  const host=el.closest("dialog")??document.body;
  setTarget(host);
  function place(){const r=el!.getBoundingClientRect();const spaceBelow=window.innerHeight-r.bottom-8,spaceAbove=r.top-8;const above=spaceBelow<200&&spaceAbove>spaceBelow;const width=Math.min(Math.max(r.width,200),window.innerWidth-16);const height=Math.min(300,Math.max(80,above?spaceAbove:spaceBelow));const cs=getComputedStyle(el!);const styles:CSSProperties & Record<`--${string}`,string>={position:"fixed",left:Math.max(8,Math.min(r.left,window.innerWidth-width-8)),width,maxHeight:height,...(above?{bottom:window.innerHeight-r.top+5}:{top:r.bottom+5}),background:cs.getPropertyValue("--guest-surface").trim()||"#fffefa",color:cs.getPropertyValue("--guest-text").trim()||"#202920",borderColor:cs.getPropertyValue("--guest-strong-border").trim()||"#dfe3d9","--orvilo-option-tint":cs.getPropertyValue("--guest-tint").trim()||"#edf3ed","--orvilo-option-accent":cs.getPropertyValue("--guest-link").trim()||"#213d32"};setPosition(styles);}
  place();
  const outside=(e:PointerEvent)=>{const n=e.target as Node;if(!trigger.current?.contains(n)&&!popup.current?.contains(n))setOpen(false);};
  const scroll=(e:Event)=>{if(!popup.current?.contains(e.target as Node))place();};
  document.addEventListener("pointerdown",outside);window.addEventListener("resize",place);window.addEventListener("scroll",scroll,true);
  return()=>{document.removeEventListener("pointerdown",outside);window.removeEventListener("resize",place);window.removeEventListener("scroll",scroll,true);};
 },[open]);
 useEffect(()=>{if(open&&active>=0)document.getElementById(listId+"-"+active)?.scrollIntoView({block:"nearest"});},[active,open,listId,target]);
 return <span className={"orvilo-select "+(className??"")} style={style} data-disabled={disabled||undefined} data-invalid={invalid||undefined}>
  <select {...rest} id={id} ref={native} className="orvilo-select-native" aria-hidden="true" tabIndex={-1} value={value} defaultValue={defaultValue} disabled={disabled} required={required} onChange={e=>{setInternal(e.target.value);setInvalid(false);onChange?.(e);}} onInvalid={e=>{setInvalid(true);trigger.current?.focus();onInvalid?.(e);}} onFocus={e=>{trigger.current?.focus();onFocus?.(e);}} onBlur={onBlur}>{children}</select>
  <button ref={trigger} type="button" title={title} className="orvilo-select-trigger" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open?listId:undefined} aria-activedescendant={open&&active>=0?listId+"-"+active:undefined} aria-label={rest["aria-label"]??(label||"Select option")} aria-labelledby={rest["aria-labelledby"]} aria-describedby={rest["aria-describedby"]} aria-required={required} aria-invalid={invalid||rest["aria-invalid"]} disabled={disabled} onClick={()=>open?setOpen(false):start()} onKeyDown={key} onBlur={e=>{if(!popup.current?.contains(e.relatedTarget))setOpen(false);}}>
   <span className="orvilo-select-label">{selectedOption?.label??"Select option"}</span><ChevronDown size={16} aria-hidden="true" className={open?"orvilo-select-arrow is-open":"orvilo-select-arrow"}/>
  </button>
  {open&&target&&createPortal(<div id={listId} ref={popup} role="listbox" aria-label={rest["aria-label"]??(label||"Options")} className="orvilo-select-popup" style={position}>{options.map((o,i)=><div key={i}>{o.group&&(i===0||options[i-1].group!==o.group)&&<div className="orvilo-select-group">{o.group}</div>}<div id={listId+"-"+i} role="option" aria-selected={o.value===selected} aria-disabled={o.disabled||undefined} className={"orvilo-select-option"+(i===active?" is-active":"")} onPointerMove={()=>{if(!o.disabled)setActive(i);}} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(i)}><span>{o.label}</span>{o.value===selected&&<Check size={16} aria-hidden="true"/>}</div></div>)}</div>,target)}
 </span>;
}
