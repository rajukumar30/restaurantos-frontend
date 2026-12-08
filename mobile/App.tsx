import React,{useCallback,useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,AppState,BackHandler,FlatList,KeyboardAvoidingView,Modal,Platform,Pressable,RefreshControl,ScrollView,StatusBar,StyleSheet,Text,TextInput,View,useWindowDimensions} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {MaterialCommunityIcons as Icon} from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import {UpdateStatus} from './UpdateStatus';
import {ApiError,request,roles,tenantPath,uuid,validSession,type Access,type Branch,type Feature,type Membership,type Session} from './api';

const C={bg:'#F4F6F2',surface:'#FFFFFF',ink:'#192B23',muted:'#617269',green:'#214B39',line:'#DCE5DC',accent:'#DCEBDD',orange:'#C65A34',error:'#9E302A'};
const KEY='orvilo.pilot.workspace.v1';
type IconName=React.ComponentProps<typeof Icon>['name'];
type Row=Record<string,unknown>;
type Screen='overview'|'orders'|'history'|'kitchen'|'floor'|'menu'|'bills'|'pickup'|'pickupHistory'|'pickupPayments'|'pickupSettings'|'tables'|'analytics'|'team'|'feedback'|'offers'|'customers'|'website'|'features'|'invoices'|'more';
type Entry={id:Screen;title:string;icon:IconName;hint:string};
const entries:Entry[]=[
 {id:'overview',title:'Overview',icon:'view-dashboard-outline',hint:'Today’s restaurant activity'},
 {id:'orders',title:'Orders',icon:'receipt-text-outline',hint:'Active restaurant orders'},
 {id:'history',title:'Order history',icon:'history',hint:'Past restaurant orders'},
 {id:'kitchen',title:'Kitchen',icon:'chef-hat',hint:'Preparation and ready queue'},
 {id:'floor',title:'Live floor',icon:'table-chair',hint:'Table visits and service'},
 {id:'menu',title:'Menu',icon:'food-fork-drink',hint:'Menu items and availability'},
 {id:'bills',title:'Guest bills',icon:'cash-register',hint:'Bills and outstanding balances'},
 {id:'pickup',title:'Pickup queue',icon:'package-variant-closed',hint:'Paid self-service orders'},
 {id:'pickupHistory',title:'Pickup history',icon:'history',hint:'Collected self-service orders'},
 {id:'pickupPayments',title:'Pickup payments',icon:'wallet-outline',hint:'Payment review'},
 {id:'pickupSettings',title:'Self-service setup',icon:'storefront-outline',hint:'Pickup configuration'},
 {id:'tables',title:'Tables & QR',icon:'qrcode',hint:'Restaurant tables'},
 {id:'analytics',title:'Analytics',icon:'chart-line',hint:'Sales and order trends'},
 {id:'team',title:'Team',icon:'account-group-outline',hint:'Staff directory and roles'},
 {id:'feedback',title:'Feedback',icon:'message-text-outline',hint:'Guest reviews and replies'},
 {id:'offers',title:'Offers',icon:'tag-outline',hint:'Coupons and discounts'},
 {id:'customers',title:'Customers',icon:'account-heart-outline',hint:'Customer activity'},
 {id:'website',title:'Guest website',icon:'palette-outline',hint:'Branding settings'},
 {id:'features',title:'Plan & features',icon:'shield-check-outline',hint:'Subscription access'},
 {id:'invoices',title:'Invoices',icon:'file-document-outline',hint:'Subscription billing'},
 {id:'more',title:'More',icon:'dots-horizontal',hint:'All workspace tools'}
];
const entry=(id:Screen)=>entries.find(x=>x.id===id)!;
const obj=(v:unknown):Row=>v&&typeof v==='object'&&!Array.isArray(v)?v as Row:{};
const list=(v:unknown):Row[]=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object').map(obj):[];
const str=(v:unknown)=>typeof v==='string'?v:typeof v==='number'?String(v):typeof v==='boolean'?(v?'Yes':'No'):'';
const money=(v:unknown)=>typeof v==='number'||typeof v==='string'&&v!==''?'₹'+Number(v).toLocaleString('en-IN',{maximumFractionDigits:2}):'—';
const paise=(v:unknown)=>typeof v==='number'?money(v/100):'—';
const pretty=(v:unknown)=>str(v).replaceAll('_',' ').toLowerCase().replace(/^./,x=>x.toUpperCase());
const idOf=(r:Row)=>str(r.id||r.userId||r.tableId||r.visitId);
function Button({title,onPress,disabled=false,secondary=false}:{title:string;onPress:()=>void;disabled?:boolean;secondary?:boolean}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,secondary&&s.secondary,disabled&&{opacity:.45},pressed&&{opacity:.7}]}><Text style={[s.buttonText,secondary&&s.secondaryText]}>{title}</Text></Pressable>;}
function Banner({message}:{message:string}){return <View style={s.error}><Icon name="alert-circle-outline" size={21} color={C.error}/><Text accessibilityRole="alert" style={s.errorText}>{message}</Text></View>;}
function Brand(){return <View style={s.brandRow}><View style={s.logo}><Text style={s.logoText}>o.</Text></View><Text style={s.brand}>orvilo<Text style={s.brandSmall}> business</Text></Text></View>;}
function Field({label,value,onChange,secret=false,numeric=false,email=false,maxLength=255}:{label:string;value:string;onChange:(v:string)=>void;secret?:boolean;numeric?:boolean;email?:boolean;maxLength?:number}){return <View style={{gap:6}}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} style={s.input} value={value} onChangeText={onChange} secureTextEntry={secret} autoCapitalize="none" autoCorrect={false} keyboardType={numeric?'number-pad':email?'email-address':'default'} maxLength={maxLength}/></View>;}
function useForeground(){const [active,set]=useState(AppState.currentState==='active');useEffect(()=>{const sub=AppState.addEventListener('change',v=>set(v==='active'));return()=>sub.remove();},[]);return active;}
function getScreens(owner:boolean,features:Feature[],access:Access,service:string):Screen[]{
 const enabled=(k:string)=>features.some(f=>f.key===k&&f.effectiveEnabled===true);
 const allowed=(k:string)=>access.permissions.includes(k);
 const rs=access.roles.map(r=>r.toUpperCase()),manager=rs.includes('MANAGER'),kitchen=rs.includes('KITCHEN')||rs.includes('KITCHEN_STAFF'),waiter=rs.includes('WAITER')||rs.includes('WAITER_STAFF'),cashier=rs.includes('CASHIER');
 const self=service==='SELF_SERVICE_DINE_IN';const out:Screen[]=[];
 if(owner){
 if(!self)out.push('overview');
 if(enabled('GUEST_ORDERING')){if(self)out.push('pickup','pickupHistory','pickupPayments','pickupSettings');else out.push('orders','history','floor','bills');out.push('offers');}
 if(enabled('QR_MENU')){out.push('menu','website');if(!self)out.push('tables');}
 if(enabled('OWNER_ANALYTICS'))out.push('analytics','customers');
 if(enabled('STAFF_MANAGEMENT'))out.push('team');
 out.push('feedback','features','invoices');
 }else if(self){
 if(enabled('GUEST_ORDERING')&&allowed('kitchen:operate'))out.push('pickup','pickupHistory');
 if((manager||cashier)&&allowed('payments:read'))out.push('pickupPayments');
 }else{
 if((kitchen||manager)&&enabled('KITCHEN_DISPLAY')&&allowed('kitchen:operate'))out.push('kitchen','history');
 if((waiter||manager)&&enabled('WAITER_DASHBOARD')&&allowed('orders:manage'))out.push('orders','history');
 if((waiter||manager)&&enabled('GUEST_ORDERING')&&allowed('floor:read'))out.push('floor');
 if(enabled('GUEST_ORDERING')&&(access.canRecordManualPayment||((cashier||manager)&&allowed('payments:read'))))out.push('bills');
 }
 return [...new Set(out),'more'];
}
function pathFor(screen:Screen,branch:string,page:number,days:number,query:string):string|null{
 const b='?branchId='+encodeURIComponent(branch),p='&page='+page,q='&search='+encodeURIComponent(query);
 switch(screen){
 case 'overview':return '/dashboard'+b;
 case 'orders':case 'kitchen':return '/orders/live'+b;
 case 'history':return '/orders/workspace'+b+'&mode=day'+p+q;
 case 'menu':return '/menu/catalog'+b+p+q;
 case 'floor':return '/floor'+b;
 case 'tables':return '/tables'+b;
 case 'bills':return '/checkout'+b+'&filter=all'+p+q;
 case 'pickup':return '/branches/'+branch+'/pickup/queue';
 case 'pickupHistory':return '/branches/'+branch+'/pickup/orders?collected=true';
 case 'pickupPayments':return '/branches/'+branch+'/pickup/payment-review';
 case 'pickupSettings':return '/branches/'+branch+'/pickup/settings';
 case 'analytics':return '/analytics'+b+'&days='+days;
 case 'team':return '/staff'+b;
 case 'feedback':return '/feedback';
 case 'offers':return '/promotions';
 case 'customers':return '/customers/analytics?page='+Math.max(0,page-1)+'&search='+encodeURIComponent(query);
 case 'website':return '/guest-website';
 case 'features':return '/entitlements';
 case 'invoices':return '/billing';
 default:return null;
 }
}
function rowData(screen:Screen,data:unknown):Row[]{const d=obj(data);switch(screen){case 'overview':return list(d.recentOrders);case 'analytics':return list(d.topDishes);case 'floor':return list(d.tables);case 'bills':return list(d.bills);case 'features':return list(d.features);case 'invoices':return list(d.invoices);case 'history':case 'customers':case 'menu':return list(d.items);default:return list(data);}}
type CardInfo={title:string;sub:string;meta:string;detail:string};
function describe(screen:Screen,r:Row):CardInfo{
 switch(screen){
 case 'overview':case 'orders':case 'history':case 'kitchen':return {title:str(r.orderNumber)||'Order',sub:str(r.tableName),meta:pretty(r.status),detail:[str(r.itemsSummary),r.totalAmount!=null?money(r.totalAmount):'',str(r.notes)].filter(Boolean).join(' · ')};
 case 'menu':return {title:str(r.name),sub:str(r.categoryName)+' · '+pretty(r.dietaryType),meta:r.available?'Available':'Sold out',detail:money(r.price)};
 case 'floor':case 'tables':return {title:str(r.name||r.tableName||r.number)||'Table',sub:'Capacity '+str(r.capacity||r.seats),meta:pretty(r.visitStatus||r.status||(r.active?'ACTIVE':'INACTIVE')),detail:r.bill!=null?'Bill '+money(r.bill):''};
 case 'bills':return {title:str(r.billNumber)||'Guest bill',sub:str(r.tableName),meta:pretty(r.status),detail:'Due '+money(r.due)+' · Total '+money(r.total)};
 case 'pickup':case 'pickupHistory':return {title:str(r.pickupNumber)||'Pickup order',sub:list(r.items).map(i=>str(i.quantity)+' × '+str(i.name)).join(', '),meta:paise(r.amountPaise),detail:str(r.notes)};
 case 'pickupPayments':return {title:'Payment '+str(r.paymentId).slice(-8),sub:str(r.observedAt),meta:paise(r.amountPaise),detail:'Review on confirmed gateway record'};
 case 'team':return {title:str(r.name),sub:str(r.roles),meta:pretty(r.accountStatus),detail:str(r.branches)};
 case 'feedback':return {title:str(r.customerName||r.name)||'Guest feedback',sub:r.rating!=null?str(r.rating)+' / 5':'',meta:str(r.reply)?'Replied':'',detail:str(r.comment||r.message||r.feedback||r.reviewText)};
 case 'offers':return {title:str(r.code),sub:str(r.description),meta:r.active?'Active':'Inactive',detail:pretty(r.discountType)+' · '+str(r.discountValue)};
 case 'customers':return {title:str(r.name)||'Guest',sub:str(r.maskedPhone),meta:str(r.visits)+' visits',detail:'Order value '+money(r.orderValue)};
 case 'analytics':return {title:str(r.name),sub:str(r.quantity)+' sold',meta:money(r.orderValue),detail:''};
 case 'features':return {title:str(r.name||r.key),sub:str(r.category),meta:r.effectiveEnabled?'Enabled':'Not enabled',detail:str(r.reason)};
 case 'invoices':return {title:str(r.restaurantName)||'Subscription invoice',sub:'Due '+str(r.dueOn),meta:pretty(r.status),detail:paise(r.amountPaise)};
 default:return {title:'Record',sub:'',meta:'',detail:''};
 }
}
function AppContent(){
 const [session,setSession]=useState<Session|null>(null),[identity,setIdentity]=useState<Session|null>(null),[boot,setBoot]=useState(true),[busy,setBusy]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[showPassword,setShowPassword]=useState(false),[mfa,setMfa]=useState(false),[code,setCode]=useState('');
 const lock=useRef(false);
 const clear=useCallback(async()=>{setSession(null);setIdentity(null);setPassword('');setCode('');setMfa(false);try{await SecureStore.deleteItemAsync(KEY);}catch{setError('Unable to clear secure storage. Clear app data before using another account.');}},[]);
 useEffect(()=>{let active=true;SecureStore.getItemAsync(KEY).then(raw=>{if(raw&&active){try{const x=JSON.parse(raw);if(validSession(x)&&x.memberships.length===1)setSession(x);else void SecureStore.deleteItemAsync(KEY);}catch{void SecureStore.deleteItemAsync(KEY);}}}).catch(()=>{if(active)setError('Secure storage is unavailable. Sign in again.');}).finally(()=>{if(active)setBoot(false);});return()=>{active=false;};},[]);
 const expire=useCallback(()=>{setError('Your session has expired. Sign in again.');void clear();},[clear]);
 async function select(i:Session,m:Membership){const w=await request<Session>('/auth/mobile/select',i.accessToken,'POST',{tenantId:m.tenantId,label:m.subdomain});if(!validSession(w)||w.memberships.length!==1||w.memberships[0].tenantId!==m.tenantId)throw new Error('Invalid workspace response.');try{await SecureStore.setItemAsync(KEY,JSON.stringify(w));}catch{setError('Secure session storage is unavailable; you will need to sign in again after closing the app.');}setIdentity(null);setSession(w);}
 async function login(){if(lock.current||!email.trim()||!password||mfa&&!/^\d{6}$/.test(code))return;lock.current=true;setBusy(true);setError('');try{const i=await request<Session>('/auth/mobile/login',undefined,'POST',{email:email.trim(),password,...(mfa?{authenticatorCode:code}:{})});if(!validSession(i))throw new Error('Restaurant account required.');setPassword('');setCode('');setMfa(false);setIdentity(i);if(i.memberships.length===1)await select(i,i.memberships[0]);}catch(e){if(e instanceof ApiError&&e.status===428){setMfa(true);setCode('');}else setError(e instanceof Error?e.message:'Sign-in failed.');}finally{lock.current=false;setBusy(false);}}
 async function choose(m:Membership){if(!identity||lock.current)return;lock.current=true;setBusy(true);setError('');try{await select(identity,m);}catch(e){setError(e instanceof Error?e.message:'Workspace access failed.');}finally{lock.current=false;setBusy(false);}}
 async function logout(){if(lock.current)return;lock.current=true;setBusy(true);let failed=false;try{const t=session?.accessToken||identity?.accessToken;if(t)await request('/auth/logout',t,'POST');}catch(e){failed=!(e instanceof ApiError&&e.status===401);}finally{await clear();setError(failed?'Signed out on this device. Server revocation could not be confirmed.':'');lock.current=false;setBusy(false);}}
 if(boot)return <SafeAreaView style={s.center}><Brand/><ActivityIndicator size="large" color={C.green}/></SafeAreaView>;
 if(session)return <Workspace key={session.accessToken} session={session} expire={expire} logout={()=>void logout()}/>;
 return <SafeAreaView style={s.safe}><StatusBar barStyle="dark-content"/><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.login}><Brand/><View style={s.hero}><Icon name="storefront-outline" size={40} color="#DCEBDD"/><Text style={s.heroTitle}>Your restaurant.\nIn your hands.</Text><Text style={s.heroSub}>Manage your team and service with Orvilo.</Text></View><Text style={s.title}>{identity?'Select restaurant':'Welcome back'}</Text><Text style={s.muted}>{identity?'Choose an assigned workspace.':'Sign in with your existing restaurant account.'}</Text>{error?<Banner message={error}/>:null}
 {identity?<>{identity.memberships.map(m=><Pressable disabled={busy} key={m.tenantId} onPress={()=>void choose(m)} style={s.card}><Text style={s.cardTitle}>{m.tenantName}</Text><Text style={s.muted}>{m.roles}</Text></Pressable>)}<Button title="Use another account" secondary onPress={()=>void logout()} disabled={busy}/></>:<><Field label="Email address" value={email} onChange={v=>{setEmail(v);setMfa(false);setCode('');}} email/><Field label="Password" value={password} onChange={setPassword} secret={!showPassword} maxLength={100}/><Pressable accessibilityRole="button" onPress={()=>setShowPassword(v=>!v)}><Text style={s.link}>{showPassword?'Hide':'Show'} password</Text></Pressable>{mfa&&<Field label="Authenticator code" value={code} onChange={v=>setCode(v.replace(/[^0-9]/g,''))} maxLength={6} numeric/>}<Button title={busy?'Signing in…':'Sign in securely'} disabled={busy||!email.trim()||!password} onPress={()=>void login()}/></>}
 <Text style={s.footer}>Orvilo Business · Native pilot</Text>{!identity&&<UpdateStatus busy={busy}/>}</ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
function Workspace({session,expire,logout}:{session:Session;expire:()=>void;logout:()=>void}){
 const m=session.memberships[0],owner=roles(m).includes('OWNER'),base=tenantPath(session),token=session.accessToken;
 const [branches,setBranches]=useState<Branch[]>([]),[branch,setBranch]=useState(''),[access,setAccess]=useState<Access|null>(null),[features,setFeatures]=useState<Feature[]>([]),[service,setService]=useState(''),[screen,setScreen]=useState<Screen>('more'),[error,setError]=useState(''),[loading,setLoading]=useState(true),[retry,setRetry]=useState(0),[picker,setPicker]=useState(false);
 const foreground=useForeground(),{width}=useWindowDimensions();
 useEffect(()=>{if(!foreground)return;const ctl=new AbortController();setLoading(true);setError('');setAccess(null);setFeatures([]);setService('');(async()=>{try{
 const [b,f,t]=await Promise.all([request<Branch[]>(base+(owner?'/branches':'/staff-operations/branches'),token,'GET',undefined,ctl.signal),request<{features:Feature[]}>(base+(owner?'/entitlements':'/staff-operations/features'),token,'GET',undefined,ctl.signal),request<{serviceType:string}>(base+'/service-type',token,'GET',undefined,ctl.signal)]);
 if(!Array.isArray(b)||!b.every(x=>uuid(x.id)&&typeof x.name==='string')||!Array.isArray(f.features)||!['TABLE_SERVICE','SELF_SERVICE_DINE_IN'].includes(t.serviceType))throw new Error('Workspace configuration is unavailable.');
 if(ctl.signal.aborted)return;setBranches(b);setFeatures(f.features);setService(t.serviceType);setBranch(old=>b.some(x=>x.id===old)?old:b[0]?.id||'');if(!b.length)throw new Error('No active branch assigned.');
 }catch(e){if(!ctl.signal.aborted){if(e instanceof ApiError&&e.status===401)expire();else setError(e instanceof Error?e.message:'Could not open workspace.');}}finally{if(!ctl.signal.aborted)setLoading(false);}})();return()=>ctl.abort();},[base,owner,token,retry,foreground,expire]);
 useEffect(()=>{if(!branch||!service||loading||!foreground)return;const ctl=new AbortController();setAccess(null);(async()=>{try{const a=owner?{roles:['OWNER'],permissions:[]} :await request<Access>(base+'/staff-operations/access?branchId='+branch,token,'GET',undefined,ctl.signal);if(!Array.isArray(a.roles)||!Array.isArray(a.permissions))throw new Error('Workspace permissions unavailable.');if(!ctl.signal.aborted){setAccess(a);const ids=getScreens(owner,features,a,service);setScreen(old=>old!=='more'&&ids.includes(old)?old:ids[0]);}}catch(e){if(!ctl.signal.aborted){if(e instanceof ApiError&&e.status===401)expire();else setError(e instanceof Error?e.message:'Workspace permissions unavailable.');}}})();return()=>ctl.abort();},[base,branch,service,loading,foreground,features,owner,token,expire]);
 const ids=access&&service?getScreens(owner,features,access,service):['more'] as Screen[];
 const nav=[...ids.filter(x=>x!=='more').slice(0,3),'more'] as Screen[];
 useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(picker){setPicker(false);return true;}if(screen!==ids[0]){setScreen(ids[0]);return true;}return false;});return()=>sub.remove();},[picker,screen,ids[0]]);
 return <SafeAreaView style={s.safe}><StatusBar barStyle="dark-content"/><View style={s.header}><View style={{flex:1}}><Text style={s.eyebrow}>{owner?'OWNER WORKSPACE':'TEAM WORKSPACE'}</Text><Text numberOfLines={1} style={s.headerTitle}>{m.tenantName}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={()=>Alert.alert('Sign out','Sign out of this restaurant?', [{text:'Cancel',style:'cancel'},{text:'Sign out',style:'destructive',onPress:logout}])} style={s.iconButton}><Icon name="logout" color={C.green} size={23}/></Pressable></View>
 {branches.length>0&&<Pressable disabled={branches.length===1} onPress={()=>setPicker(true)} style={s.branch}><Icon name="map-marker-outline" size={20} color={C.green}/><Text style={s.branchText}>{branches.find(b=>b.id===branch)?.name||'Choose branch'}</Text><Icon name="chevron-down" size={20} color={C.muted}/></Pressable>}
 {error?<View style={s.padded}><Banner message={error}/><Button title="Retry workspace" onPress={()=>setRetry(v=>v+1)}/></View>:loading||!access||!foreground?<View style={s.center}><ActivityIndicator color={C.green} size="large"/><Text style={s.muted}>Verifying workspace access…</Text></View>:screen==='more'?<ScrollView contentContainerStyle={s.content}><Text style={s.title}>Workspace tools</Text><Text style={s.muted}>{session.name} · {m.roles}</Text>{ids.filter(x=>x!=='more').map(id=><Pressable key={id} onPress={()=>setScreen(id)} style={s.tool}><View style={s.tile}><Icon name={entry(id).icon} size={25} color={C.green}/></View><View style={{flex:1}}><Text style={s.cardTitle}>{entry(id).title}</Text><Text style={s.muted}>{entry(id).hint}</Text></View><Icon name="chevron-right" size={22} color={C.muted}/></Pressable>)}<Button title="Sign out / switch restaurant" onPress={logout} secondary/></ScrollView>:ids.includes(screen)?<DataScreen key={branch+':'+screen} screen={screen} base={base} branch={branch} token={token} owner={owner} access={access} expire={expire}/>:null}
 {access&&foreground&&!error&&<View style={[s.nav,{paddingHorizontal:width>600?40:8}]}>{nav.map(id=><Pressable key={id} accessibilityRole="tab" accessibilityState={{selected:screen===id||id==='more'&&!nav.includes(screen)}} onPress={()=>setScreen(id)} style={s.navItem}><View style={[s.navIcon,(screen===id||id==='more'&&!nav.includes(screen))&&s.navActive]}><Icon name={entry(id).icon} size={23} color={C.green}/></View><Text numberOfLines={1} style={s.navLabel}>{entry(id).title}</Text></Pressable>)}</View>}
 <Modal visible={picker} transparent animationType="slide" onRequestClose={()=>setPicker(false)}><View style={s.overlay}><View style={s.sheet}><Text style={s.title}>Choose branch</Text>{branches.map(b=><Button key={b.id} title={b.name} secondary onPress={()=>{setAccess(null);setBranch(b.id);setPicker(false);}}/>)}<Button title="Close" secondary onPress={()=>setPicker(false)}/></View></View></Modal>
 </SafeAreaView>;
}
function DataScreen({screen,base,branch,token,owner,access,expire}:{screen:Screen;base:string;branch:string;token:string;owner:boolean;access:Access;expire:()=>void}){
 const [data,setData]=useState<unknown>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[page,setPage]=useState(1),[days,setDays]=useState(7),[query,setQuery]=useState(''),[search,setSearch]=useState(''),[selected,setSelected]=useState<Row|null>(null),[reply,setReply]=useState(''),[busy,setBusy]=useState(false);
 const foreground=useForeground(),controller=useRef<AbortController|null>(null),mutating=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort();};},[]);
 const load=useCallback(async(clear=false)=>{const path=pathFor(screen,branch,page,days,query);if(!path)return;controller.current?.abort();const ctl=new AbortController();controller.current=ctl;if(clear){setData(null);setLoading(true);}try{const d=await request<unknown>(base+path,token,'GET',undefined,ctl.signal);if(!ctl.signal.aborted){setData(d);setError('');}}catch(e){if(!ctl.signal.aborted){if(e instanceof ApiError&&e.status===401)expire();else{if(e instanceof ApiError&&e.status===403)setData(null);setError(e instanceof Error?e.message:'Could not load data.');}}}finally{if(!ctl.signal.aborted)setLoading(false);}},[base,branch,screen,page,days,query,token,expire]);
 useEffect(()=>{if(!foreground)return;void load(true);return()=>controller.current?.abort();},[load,foreground]);
 useEffect(()=>{if(!foreground||!['orders','kitchen','floor','pickup','bills'].includes(screen))return;const timer=setInterval(()=>{if(!mutating.current&&!selected)void load(false);},15000);return()=>clearInterval(timer);},[screen,load,foreground,selected]);
 async function write(path:string,body:unknown,method='PATCH'){if(mutating.current)return;mutating.current=true;setBusy(true);try{await request(base+path,token,method,body);if(alive.current){setSelected(null);setReply('');await load(false);}}catch(e){if(alive.current){if(e instanceof ApiError&&e.status===401)expire();else{setSelected(null);await load(false);if(alive.current)setError(e instanceof Error?e.message:'Update failed. Refresh before retrying.');}}}finally{mutating.current=false;if(alive.current)setBusy(false);}}
 function confirm(title:string,action:()=>void){Alert.alert(title,'Confirm this change to the restaurant workspace.',[{text:'Cancel',style:'cancel'},{text:'Confirm',onPress:action}]);}
 function actions(r:Row){const id=idOf(r),status=str(r.status),next:Record<string,string>={NEW:'ACCEPTED',ACCEPTED:'PREPARING',PREPARING:'READY',READY:'SERVED'};const target=next[status];const canManage=owner||access.permissions.includes('orders:manage');const canKitchen=access.permissions.includes('kitchen:operate');
 if(uuid(id)&&target&&(screen==='orders'&&canManage||screen==='kitchen'&&canKitchen&&status!=='READY'))return <Button disabled={busy} title={target==='READY'?'Mark ready':target==='SERVED'?'Mark served':target==='ACCEPTED'?'Accept order':'Start preparing'} onPress={()=>confirm('Update order status',()=>void write(screen==='kitchen'?'/staff-operations/kitchen/orders/'+id+'/status':'/orders/'+id+'/status',{branchId:branch,status:target}))}/>;
 if(uuid(id)&&owner&&screen==='menu')return <Button disabled={busy} title={r.available?'Mark sold out':'Make available'} onPress={()=>confirm('Change availability',()=>void write('/menu/items/'+id+'/availability',{branchId:branch,available:!r.available}))}/>;
 if(uuid(id)&&owner&&screen==='offers')return <Button disabled={busy} title={r.active?'Deactivate offer':'Activate offer'} onPress={()=>confirm('Change offer status',()=>void write('/promotions/'+id,{active:!r.active}))}/>;
 if(uuid(id)&&owner&&screen==='feedback')return <><Field label="Reply to guest" value={reply} onChange={setReply} maxLength={1000}/><Button disabled={busy||!reply.trim()} title="Send reply" onPress={()=>confirm('Send reply',()=>void write('/feedback/'+id+'/reply',{message:reply.trim()},'POST'))}/></>;
 return null;
 }
 const d=obj(data),summary=obj(d.summary),rows=rowData(screen,data),paged=['history','menu','bills','customers'].includes(screen),total=Number(d.total),size=Number(d.size)||20;
 const header=<View style={{gap:12}}><Text style={s.title}>{entry(screen).title}</Text><Text style={s.muted}>{entry(screen).hint}{['orders','kitchen','floor','pickup','bills'].includes(screen)?' · refreshes every 15 sec while open':''}</Text>{error?<Banner message={error}/>:null}
 {paged&&<View style={s.search}><TextInput accessibilityLabel="Search" value={search} onChangeText={setSearch} placeholder="Search" maxLength={120} style={[s.input,{flex:1}]}/><Button title="Search" secondary onPress={()=>{setPage(1);setQuery(search.trim());}}/></View>}
 {screen==='analytics'&&<View style={s.wrap}>{[1,7,30,180,365].map(v=><Pressable key={v} onPress={()=>setDays(v)} style={[s.chip,days===v&&s.navActive]}><Text style={s.label}>{v}d</Text></Pressable>)}</View>}
 {data!==null&&screen==='overview'&&<View style={s.metrics}>{[['Orders today',str(summary.ordersToday)],['Revenue today',money(summary.revenueToday)],['Active orders',str(summary.activeOrders)],['Ready orders',str(summary.readyOrders)]].map(([k,v])=><View key={k} style={s.metric}><Text style={s.muted}>{k}</Text><Text style={s.metricValue}>{v||'—'}</Text></View>)}</View>}
 {data!==null&&screen==='analytics'&&<View style={s.metrics}>{[['Orders',str(d.orders)],['Collected',money(d.collected)],['Order value',money(d.orderValue)],['Cancelled',str(d.cancelled)]].map(([k,v])=><View key={k} style={s.metric}><Text style={s.muted}>{k}</Text><Text style={s.metricValue}>{v||'—'}</Text></View>)}</View>}
 {data!==null&&screen==='pickupSettings'&&<View style={s.card}><Text style={s.cardTitle}>Self-service ordering</Text><Text style={s.muted}>Ordering enabled: {str(d.enabled)} · Payment configured: {str(d.paymentsConfigured)}</Text><Button disabled={busy||d.enabled!==true&&d.enabled!==false} title={d.enabled?'Pause ordering':'Enable ordering'} onPress={()=>confirm('Change pickup availability',()=>void write('/branches/'+branch+'/pickup/settings?enabled='+String(!d.enabled),undefined,'PUT'))}/></View>}
 {data!==null&&screen==='website'&&<View style={s.card}><Text style={s.cardTitle}>Published branding</Text>{Object.entries(d).filter(([k,v])=>/name|title|subtitle|theme|color|description/i.test(k)&&typeof v==='string').map(([k,v])=><Text key={k} style={s.muted}>{k}: {str(v)}</Text>)}<Text style={s.muted}>Editing and image uploads are not yet available on mobile.</Text></View>}
 {data!==null&&screen==='features'&&<Text style={s.cardTitle}>{str(d.planName)} · {pretty(d.subscriptionStatus)}</Text>}
 {data!==null&&screen==='invoices'&&<Text style={s.cardTitle}>Unpaid: {paise(d.unpaidPaise)}</Text>}
 {screen==='bills'||screen==='pickupPayments'?<Text style={s.muted}>Read-only financial view in this pilot. Payment confirmation remains in the verified website workflow.</Text>:null}
 </View>;
 return <View style={{flex:1}}><FlatList data={rows} keyExtractor={(r,i)=>idOf(r)||str(r.orderNumber||r.key||r.code||r.name)+':'+i} contentContainerStyle={s.content} ListHeaderComponent={header} refreshControl={<RefreshControl refreshing={loading} onRefresh={()=>void load(false)} tintColor={C.green}/>} renderItem={({item})=>{const a=describe(screen,item);return <Pressable onPress={()=>{setSelected(item);setReply('');}} style={s.card}><View style={s.between}><Text style={[s.cardTitle,{flex:1}]}>{a.title}</Text>{a.meta?<Text style={s.badge}>{a.meta}</Text>:null}</View>{a.sub?<Text style={s.muted}>{a.sub}</Text>:null}{a.detail?<Text style={s.body}>{a.detail}</Text>:null}</Pressable>;}} ListEmptyComponent={loading?<ActivityIndicator color={C.green} size="large"/>:data!==null&&screen!=='website'&&screen!=='pickupSettings'?<Text style={s.muted}>No records to display.</Text>:null} ListFooterComponent={paged&&Number.isFinite(total)?<View style={s.between}><Button title="Previous" secondary disabled={page<=1} onPress={()=>setPage(n=>n-1)}/><Text style={s.muted}>Page {page}</Text><Button title="Next" secondary disabled={page*size>=total} onPress={()=>setPage(n=>n+1)}/></View>:null}/>
 <Modal visible={!!selected} transparent animationType="slide" onRequestClose={()=>{if(!busy)setSelected(null);}}><View style={s.overlay}><ScrollView style={s.sheet} contentContainerStyle={{gap:12}}>{selected&&<><Text style={s.title}>{describe(screen,selected).title}</Text><Text style={s.muted}>{describe(screen,selected).sub}</Text><Text style={s.body}>{describe(screen,selected).detail}</Text><Text style={s.badge}>{describe(screen,selected).meta}</Text>{(screen==='pickup'||screen==='pickupHistory')&&list(selected.items).map((i,k)=><View key={idOf(i)||String(k)} style={s.card}><Text style={s.cardTitle}>{str(i.quantity)} × {str(i.name)}</Text><Text style={s.muted}>{pretty(i.status)}</Text>{screen==='pickup'&&(owner||access.permissions.includes('kitchen:operate'))&&uuid(idOf(i))&&['NEW','PREPARING','READY','PENDING'].includes(str(i.status))&&<Button disabled={busy} title={i.status==='READY'?'Mark collected':'Mark ready'} onPress={()=>confirm('Update pickup item',()=>void write('/branches/'+branch+'/pickup/items/'+idOf(i)+'?status='+(i.status==='READY'?'COLLECTED':'READY'),undefined))}/>}</View>)}{actions(selected)}<Button title="Close" disabled={busy} secondary onPress={()=>setSelected(null)}/></>}</ScrollView></View></Modal></View>;
}
export default function App(){return <SafeAreaProvider><AppContent/></SafeAreaProvider>;}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},center:{flex:1,alignItems:'center',justifyContent:'center',gap:20,backgroundColor:C.bg,padding:24},login:{padding:24,paddingTop:28,gap:16,flexGrow:1,maxWidth:520,width:'100%',alignSelf:'center'},brandRow:{flexDirection:'row',alignItems:'center',gap:10},logo:{width:46,height:46,borderRadius:14,backgroundColor:C.green,alignItems:'center',justifyContent:'center'},logoText:{fontSize:31,fontWeight:'800',color:'white'},brand:{fontSize:27,fontWeight:'800',color:C.ink},brandSmall:{fontSize:15,fontWeight:'500',color:C.muted},hero:{backgroundColor:C.green,borderRadius:25,padding:24,gap:13,marginVertical:8},heroTitle:{fontSize:30,lineHeight:37,fontWeight:'800',color:'white'},heroSub:{fontSize:15,lineHeight:22,color:'#DCEBDD'},title:{fontSize:27,fontWeight:'800',color:C.ink,letterSpacing:-.6},muted:{fontSize:13,lineHeight:20,color:C.muted},label:{fontSize:13,fontWeight:'700',color:C.ink},input:{minHeight:50,borderRadius:13,borderColor:C.line,borderWidth:1,backgroundColor:C.surface,paddingHorizontal:14,fontSize:15,color:C.ink},button:{minHeight:48,paddingHorizontal:16,paddingVertical:12,backgroundColor:C.green,borderRadius:13,alignItems:'center',justifyContent:'center'},buttonText:{fontSize:14,fontWeight:'700',color:'white'},secondary:{backgroundColor:C.surface,borderWidth:1,borderColor:C.line},secondaryText:{color:C.green},error:{flexDirection:'row',gap:9,backgroundColor:'#FBE9E4',padding:12,borderRadius:12},errorText:{flex:1,color:C.error,fontSize:13,lineHeight:19},link:{fontSize:13,fontWeight:'700',color:C.green},footer:{fontSize:12,color:C.muted,textAlign:'center',paddingTop:18},header:{flexDirection:'row',alignItems:'center',paddingHorizontal:20,paddingVertical:14,gap:12},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1.5,color:C.muted},headerTitle:{fontSize:22,fontWeight:'800',color:C.ink,marginTop:3},iconButton:{width:48,height:48,borderRadius:15,borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center'},branch:{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:20,paddingVertical:10,borderBottomWidth:1,borderColor:C.line},branchText:{flex:1,color:C.green,fontSize:14,fontWeight:'700'},padded:{padding:20,gap:12},content:{padding:20,gap:12,maxWidth:900,width:'100%',alignSelf:'center',paddingBottom:30},card:{backgroundColor:C.surface,borderColor:C.line,borderWidth:1,borderRadius:17,padding:16,gap:8},cardTitle:{fontSize:16,fontWeight:'800',color:C.ink},body:{fontSize:14,lineHeight:21,color:C.ink},badge:{color:C.green,fontSize:12,fontWeight:'700',backgroundColor:C.accent,paddingVertical:5,paddingHorizontal:9,borderRadius:8,alignSelf:'flex-start'},between:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},tool:{backgroundColor:C.surface,borderColor:C.line,borderWidth:1,borderRadius:16,padding:14,flexDirection:'row',alignItems:'center',gap:12},tile:{width:45,height:45,backgroundColor:C.accent,borderRadius:14,alignItems:'center',justifyContent:'center'},nav:{backgroundColor:C.surface,borderTopWidth:1,borderColor:C.line,flexDirection:'row',paddingTop:8,paddingBottom:8},navItem:{flex:1,alignItems:'center',gap:4,minHeight:48},navIcon:{paddingHorizontal:17,paddingVertical:5,borderRadius:15},navActive:{backgroundColor:C.accent},navLabel:{fontSize:11,fontWeight:'600',color:C.green},metrics:{flexDirection:'row',flexWrap:'wrap',gap:10},metric:{flexBasis:'46%',flexGrow:1,backgroundColor:C.surface,borderRadius:16,borderWidth:1,borderColor:C.line,padding:14,gap:7},metricValue:{fontSize:24,fontWeight:'800',color:C.green},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{borderRadius:12,borderWidth:1,borderColor:C.line,padding:12},search:{flexDirection:'row',gap:8},overlay:{flex:1,backgroundColor:'#00000070',justifyContent:'flex-end'},sheet:{flexGrow:0,maxHeight:'85%',backgroundColor:C.surface,borderTopLeftRadius:28,borderTopRightRadius:28,padding:23,gap:13}
});
