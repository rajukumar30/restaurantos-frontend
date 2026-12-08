import {StyleSheet,type TextStyle,type StyleProp} from 'react-native';
import {useFonts} from 'expo-font';
let ready=false;
export function useBrandFonts(){const [loaded,error]=useFonts({OrviloRegular:require('../.ota/fonts/Inter_400Regular.ttf'),OrviloBold:require('../.ota/fonts/Inter_700Bold.ttf')});ready=loaded;return loaded||!!error;}
export function brandFont(style:StyleProp<TextStyle>):TextStyle|undefined{if(!ready)return undefined;const w=StyleSheet.flatten(style)?.fontWeight;return {fontFamily:w==='bold'||Number(w)>=600?'OrviloBold':'OrviloRegular',fontWeight:'normal'};}
