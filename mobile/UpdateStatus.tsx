import React from 'react';
import {Text,View,Pressable,Alert} from 'react-native';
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
 return <View style={{alignItems:'center',gap:8}}>
  <Text style={{fontSize:12,color:'#617269'}}>{Updates.isEnabled?'Testing updates · '+(Updates.isEmbeddedLaunch?'Installed build':'Downloaded update'):'Installed build · OTA not configured'}</Text>
  {Updates.isEnabled&&<Pressable accessibilityRole="button" disabled={busy||checking} onPress={()=>void check()} style={{padding:12,opacity:(busy||checking)?0.5:1}}><Text style={{color:'#214B39',fontWeight:'700'}}>{checking?'Checking…':'Check for updates'}</Text></Pressable>}
 </View>;
}
