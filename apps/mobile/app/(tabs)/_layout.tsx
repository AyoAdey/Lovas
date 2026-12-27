import { Redirect, Tabs } from 'expo-router';
import { useSession } from '../../src/session';
import { colors, Screen, Body } from '../../src/ui';
export default function CoupleTabs(){const {state,loading,session}=useSession();if(loading)return <Screen><Body>Loading…</Body></Screen>;if(!session||!state?.couple_id)return <Redirect href='/'/>;return <Tabs screenOptions={{headerShown:false,tabBarActiveTintColor:colors.accent,tabBarInactiveTintColor:colors.muted,tabBarStyle:{backgroundColor:colors.paper}}}><Tabs.Screen name='home' options={{title:'Home'}}/><Tabs.Screen name='chat' options={{title:'Chat'}}/><Tabs.Screen name='plans' options={{title:'Plans'}}/><Tabs.Screen name='us' options={{title:'Us'}}/></Tabs>}
