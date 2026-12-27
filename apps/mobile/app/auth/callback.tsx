// Native WebBrowser returns the URL to the in-flight PKCE handler. Never exchange a second time here.
import { Redirect } from 'expo-router';
export default function AuthCallback(){ return <Redirect href='/'/>; }
