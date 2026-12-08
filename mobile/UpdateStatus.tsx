import React from 'react';
import {Text,View,Pressable,Alert,Platform} from 'react-native';
import * as Updates from 'expo-updates';

// Only exposed before sign-in. Never restart a running restaurant service or payment.
export function UpdateStatus({busy=false}:{busy?:boolean}){
 const [checking,setChecking]=React.useState(false);
 const lock=React.useRef(false);
 async function check(){
  if(lock.current||busy||!Updates.isEnabled)return;
  lock.current=true;setChecking(true);
  try{
   const result=await Updates.checkForUpdateAsync();
   if(!result.isAvailable){Alert.alert('Up to date','No compatible update is currently available.');return;}
   await Updates.fetchUpdateAsync();
   Alert.alert('Update downloaded','The update will apply when you next open Orvilo. Sign in only after restarting if you want to use it immediately.');
  }catch{Alert.alert('Update unavailable','Your installed version is still available. Try again later.');}
  finally{lock.current=false;setChecking(false);}
 }
 return <View style={{alignItems:'center',gap:4}}> 
  <Text style={{fontFamily:Platform.OS==='android'?'sans-serif':'System',fontSize:11,color:'#617078'}}>{Updates.isEnabled?'Testing channel · '+(Updates.isEmbeddedLaunch?'Installed build':'Downloaded update'):'App updates unavailable'}</Text>
  {Updates.isEnabled&&<Text selectable style={{fontFamily:Platform.OS==='android'?'sans-serif':'System',fontSize:10,color:'#617078',textAlign:'center'}}>Runtime: {Updates.runtimeVersion??'unknown'}</Text>}
  {Updates.isEnabled&&<Pressable accessibilityRole="button" disabled={busy||checking} onPress={()=>void check()} style={{padding:12,opacity:(busy||checking)?0.5:1}}><Text style={{fontFamily:Platform.OS==='android'?'sans-serif':'System',color:'#173D32',fontWeight:'600',fontSize:13}}>{checking?'Checking…':'Check for updates'}</Text></Pressable>}
 </View>;
}
