import { Link } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';
import { CarFront, Home, Map, Wallet, MessageCircle, UserRound, Mic, ChevronRight, ArrowUpRight, Send, ShieldCheck, Bell, Headphones } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const navigation = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/map', label: 'Map', icon: Map },
  { to: '/earnings', label: 'Earnings', icon: Wallet },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/profile', label: 'Profile', icon: UserRound },
] as const;

export function DriverShell({ children }: { children: ReactNode }) {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState('');
  return <div className="app-shell">
    <aside className="sidebar">
      <Link to="/" className="brand"><span className="brand-icon"><CarFront size={24} /></span>tiendesei<span className="text-xs">.</span></Link>
      <nav className="nav-links" aria-label="Main navigation">{navigation.map(({ to, label, icon: Icon }) => <Link key={to} to={to} activeOptions={{ exact: true }} className="nav-link"><Icon size={20} /><span>{label}</span></Link>)}</nav>
      <div className="sidebar-footer"><div className="flex items-center gap-3"><div className="avatar">TM</div><div><p className="text-sm font-semibold">Tafadzwa Maenda</p><p className="mt-1 text-xs text-muted-foreground">Driver partner</p></div></div><div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck size={14} /> Tiendesei Fleet Partner</div></div>
    </aside>
    <main className="workspace">
      <header className="topbar"><span className="topbar-label">Your city. Your journey.</span><Button variant="ghost" className="assistant-button" onClick={() => setAssistantOpen(true)}><span className="mic-circle"><Mic size={19} /></span><span className="text-left"><span className="block text-sm font-bold">Ask Basti</span><span className="block text-[11px] font-normal text-muted-foreground">A little help along the way</span></span><ChevronRight className="text-primary" /></Button><div className="topbar-meta flex items-center gap-4"><span className="status-pill">Sample account</span><Button variant="ghost" size="icon" aria-label="Notifications" onClick={() => { setAssistantOpen(true); setResponse('You’re all caught up. There are no new notifications in this sample account.'); }}><Bell size={20} /></Button></div></header>
      {children}
    </main>
    <Button className="floating-mic" size="icon" aria-label="Ask Basti" onClick={() => setAssistantOpen(true)}><Mic size={25} /></Button>
    <Dialog open={assistantOpen} onOpenChange={setAssistantOpen}><DialogContent className="max-w-[calc(100%-32px)] sm:max-w-md"><DialogTitle className="flex items-center gap-2"><Headphones className="text-primary" /> Ask Basti</DialogTitle><DialogDescription>Sample assistant · live voice support isn’t connected.</DialogDescription><p className="text-sm leading-relaxed">Hi Tafadzwa. What’s on your mind?</p>{response && <div className="message-bubble">{response}</div>}<div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => setResponse('Your sample account has no rides today. You can explore previous trips in Earnings.')}>Today’s earnings <ArrowUpRight /></Button><Button variant="secondary" onClick={() => setResponse('Your sample vehicle is a Toyota Corolla. Open Profile to view your vehicle and account details.')}>My vehicle <ArrowUpRight /></Button></div><form className="message-form" onSubmit={e => { e.preventDefault(); if (!question.trim()) return; setResponse('This is a sample assistant, so I can’t access live trip information yet. You can view your sample trips, vehicle, and earnings from the menu.'); setQuestion(''); }}><Input aria-label="Ask a question" placeholder="Ask a question…" value={question} onChange={e => setQuestion(e.target.value)} /><Button size="icon" aria-label="Send question" disabled={!question.trim()}><Send /></Button></form></DialogContent></Dialog>
  </div>;
}

export function pageHead(title: string, description: string) {
  return { meta: [{ title: `${title} · Tiendesei` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} · Tiendesei` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] };
}