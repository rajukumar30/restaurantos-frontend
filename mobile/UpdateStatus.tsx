import React from 'react';
import {Text,View,Pressable,Alert,Platform,ActivityIndicator} from 'react-native';
import * as Updates from 'expo-updates';
import {brandFont} from './src/BrandFont';
// Signed-in users may download an update, but must reopen deliberately outside active operations.
export function UpdateStatus({busy=false,downloadOnly=false}:{busy?:boolean;downloadOnly?:boolean}){
 const [checking,setChecking]=React.useState(false),[details,setDetails]=React.useState(false),[status,setStatus]=React.useState(''),[ready,setReady]=React.useState(false);
 const lock=React.useRef(false);
 const font=Platform.OS==='android'?'sans-serif':'System';
 async function restart(){if(downloadOnly||busy||lock.current)return;lock.current=true;try{await Updates.reloadAsync();}catch{lock.current=false;setStatus('Restart the app manually to apply the download.');}}
 async function check(){
  if(lock.current||busy||!Updates.isEnabled)return;
  lock.current=true;setChecking(true);setStatus('Checking for a signed update…');
  try{
   const result=await Updates.checkForUpdateAsync();
   if(!result.isAvailable){setStatus('No newer compatible update.');return;}
   setStatus('Downloading verified update…');
   const fetched=await Updates.fetchUpdateAsync();
   if(fetched.isNew){setReady(true);setStatus(downloadOnly?'Update downloaded. Close and reopen the app when service permits.':'Update ready to install.');}
   else setStatus('No new update downloaded. Reopen the app to use any cached update.');
  }catch{setStatus('Update check failed. Open diagnostics for details.');setDetails(true);}
  finally{lock.current=false;setChecking(false);}
 }
 async function diagnose(){let codes='';try{const logs=await Updates.readLogEntriesAsync(3600000);codes=logs.slice(-6).map(l=>String(l.code)).join(', ');}catch{}Alert.alert('Update diagnostics','Runtime: '+(Updates.runtimeVersion??'unknown')+'\nUpdate: '+(Updates.updateId??'embedded')+'\nCreated: '+(Updates.createdAt?.toISOString()??'unknown')+'\nRecent codes: '+(codes||'none'));}
 return <View style={{alignItems:'center',gap:7}}>
  <Text style={{fontFamily:font,...brandFont(undefined),fontSize:11,color:'#657371'}}>Orvilo Business · {Updates.isEnabled?(Updates.isEmbeddedLaunch?'Built-in release':'OTA release'):'Updates unavailable'}</Text>
  {!!status&&<Text accessibilityLiveRegion="polite" style={{fontFamily:font,fontSize:12,color:'#657371',textAlign:'center'}}>{status}</Text>}
  {Updates.isEnabled&&<View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:16,flexWrap:'wrap'}}><Pressable accessibilityRole="button" disabled={busy||checking||(ready&&downloadOnly)} onPress={()=>void (ready?restart():check())} style={{paddingVertical:10,opacity:(busy||checking)?0.5:1}}>{checking?<ActivityIndicator color="#12574A"/>:<Text style={{fontFamily:font,color:'#12574A',fontWeight:'700',fontSize:13}}>{ready?(downloadOnly?'Update downloaded':'Restart & apply'):'Check for updates'}</Text>}</Pressable><Pressable accessibilityRole="button" onPress={()=>setDetails(v=>!v)} style={{paddingVertical:10}}><Text style={{fontFamily:font,fontSize:12,color:'#657371'}}>{details?'Hide details':'Version details'}</Text></Pressable></View>}
  {details&&<><Text selectable style={{fontFamily:font,fontSize:10,color:'#657371',textAlign:'center'}}>Runtime: {Updates.runtimeVersion??'unknown'}</Text><Pressable accessibilityRole="button" onPress={()=>void diagnose()}><Text style={{fontFamily:font,color:'#12574A',fontSize:12}}>Update diagnostics</Text></Pressable></>}
 </View>;
}
