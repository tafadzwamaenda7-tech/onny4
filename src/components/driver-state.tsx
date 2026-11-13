import { createContext, useContext, useState, type ReactNode } from 'react';
type Profile = { name:string; city:string; vehicle:string; seats:number };
type Message = {id:number;text:string;time:string};
type DriverState = { online:boolean;setOnline:(v:boolean)=>void;profile:Profile;setProfile:(v:Profile)=>void;messages:Message[];sendMessage:(v:string)=>void;initials:string };
const DriverContext=createContext<DriverState|null>(null);
export function DriverStateProvider({children}:{children:ReactNode}) {
 const [online,setOnline]=useState(false);
 const [profile,setProfile]=useState<Profile>({name:'Tafadzwa Maenda',city:'Harare',vehicle:'Toyota Corolla',seats:4});
 const [messages,setMessages]=useState<Message[]>([]);
 function sendMessage(text:string) { if(!text.trim()) return; const time=new Intl.DateTimeFormat('en',{hour:'2-digit',minute:'2-digit'}).format(new Date()); setMessages(m=>[...m,{id:m.length+1,text:text.trim(),time}]); }
 const initials=profile.name.split(' ').filter(Boolean).slice(0,2).map(n=>n[0]).join('').toUpperCase();
 return <DriverContext.Provider value={{online,setOnline,profile,setProfile,messages,sendMessage,initials}}>{children}</DriverContext.Provider>;
}
export function useDriverState() { const state=useContext(DriverContext); if(!state) throw new Error('Driver state provider is missing'); return state; }
