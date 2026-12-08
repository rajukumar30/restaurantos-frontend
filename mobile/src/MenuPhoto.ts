import * as Picker from 'expo-image-picker';
import {manipulateAsync,SaveFormat} from 'expo-image-manipulator';
import * as FS from 'expo-file-system/legacy';
export type LocalPhoto={uri:string;bytes:number};
const LIMIT=500*1024,TARGET=200*1024;
export async function removeLocalPhoto(photo:LocalPhoto|null){if(photo&&FS.cacheDirectory&&photo.uri.startsWith(FS.cacheDirectory))await FS.deleteAsync(photo.uri,{idempotent:true}).catch(()=>{});}
export async function pickMenuPhoto():Promise<LocalPhoto|null>{
 // The system gallery selects a single photo; no camera, microphone or broad media access requested.
 const result=await Picker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[5,4],quality:1,allowsMultipleSelection:false,exif:false,base64:false});
 if(result.canceled)return null;
 const asset=result.assets[0];
 if(!asset||!asset.uri||!Number.isSafeInteger(asset.width)||!Number.isSafeInteger(asset.height)||asset.width<5||asset.height<4||asset.width*asset.height>50000000||(asset.fileSize??0)>25*1024*1024)throw Error('Choose a smaller, valid photo (up to 25 MB).');
 const unit=Math.floor(Math.min(asset.width/5,asset.height/4));
 const w=unit*5,h=unit*4;
 const crop={originX:Math.floor((asset.width-w)/2),originY:Math.floor((asset.height-h)/2),width:w,height:h};
 let normalized:string|null=null,best:LocalPhoto|null=null,keep=false;
 try{
 const initial=await manipulateAsync(asset.uri,[{crop},{resize:{width:800,height:640}}],{compress:0.9,format:SaveFormat.JPEG});
 normalized=initial.uri;
 if(initial.width!==800||initial.height!==640)throw Error('Photo crop could not be verified.');
 for(const quality of [0.9,0.78,0.65,0.5,0.35]){
 const output: Awaited<ReturnType<typeof manipulateAsync>> = quality===0.9?initial:await manipulateAsync(initial.uri,[],{compress:quality,format:SaveFormat.JPEG});
 try{const info=await FS.getInfoAsync(output.uri);if(!info.exists||info.isDirectory||output.width!==800||output.height!==640||!Number.isFinite(info.size)||info.size<=0)throw Error('Unable to verify compressed photo.');
 if(info.size<=LIMIT&&(!best||info.size<=TARGET)){if(best&&best.uri!==normalized)await removeLocalPhoto(best);best={uri:output.uri,bytes:info.size};}
 if(best&&best.bytes<=TARGET)break;
 }finally{if(output.uri!==normalized&&output.uri!==best?.uri)await removeLocalPhoto({uri:output.uri,bytes:0});}
 }
 if(!best)throw Error('Photo exceeds the 500 KB upload limit. Choose another photo.');
 keep=true;return best;
 }finally{if(normalized&&(!keep||normalized!==best?.uri))await removeLocalPhoto({uri:normalized,bytes:0});if(!keep&&best&&best.uri!==normalized)await removeLocalPhoto(best);}
}
