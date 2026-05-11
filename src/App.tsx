import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  deleteDoc
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/useAuth';
import { 
  LayoutDashboard, 
  Users, 
  Zap, 
  Settings, 
  Plus, 
  Search, 
  MoreVertical,
  ArrowUpRight,
  TrendingUp,
  Mail,
  MessageSquare,
  Linkedin,
  Instagram,
  Brain,
  ChevronRight,
  LogOut,
  Moon,
  Sun,
  Globe,
  Loader2
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeBusiness, generateOutreach, BusinessAnalysis, OutreachMessage } from '@/services/aiService';

// --- Types ---
interface Lead {
  id: string;
  businessName: string;
  website: string;
  industry?: string;
  status: 'new' | 'analyzing' | 'ready' | 'sent' | 'replied' | 'rejected';
  contactName?: string;
  scores?: any;
  analysis?: BusinessAnalysis;
  createdAt: any;
  ownerId: string;
}

export default function App() {
  const { user, loading: authLoading, login, logout, isLoggingIn } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isAddingLead, setIsAddingLead] = useState(false);
  const [newLeadUrl, setNewLeadUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (user) {
      const q = query(
        collection(db, 'leads'),
        where('ownerId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const leadData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lead));
        setLeads(leadData);
      });
      return unsubscribe;
    }
  }, [user]);

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newLeadUrl) return;

    try {
      setIsAnalyzing(true);
      toast.info("Discovering business digital presence...");
      
      // Step 1: Fetch content via server proxy
      const scrapeRes = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newLeadUrl })
      });
      const scrapeData = await scrapeRes.json();
      
      if (scrapeData.error) throw new Error(scrapeData.error);

      // Step 2: AI Analysis
      toast.info("AI Analysis in progress...");
      const analysis = await analyzeBusiness(scrapeData.content, scrapeData.title);

      // Step 3: Save to Firestore
      const leadDoc = await addDoc(collection(db, 'leads'), {
        businessName: analysis.businessName || scrapeData.title || newLeadUrl,
        website: newLeadUrl,
        industry: analysis.industry,
        status: 'ready',
        analysis: analysis,
        scores: {
          quality: analysis.overallScore,
          branding: analysis.brandingScore,
          website: analysis.uxScore,
          conversion: analysis.conversionScore,
        },
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });

      setNewLeadUrl('');
      setIsAddingLead(false);
      toast.success("Lead added and analyzed successfully!");
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to add lead");
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (authLoading) return <div className="h-screen flex items-center justify-center bg-background"><Loader2 className="animate-spin text-primary" /></div>;

  if (!user) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 ${isDarkMode ? 'dark bg-zinc-950' : 'bg-stone-50'}`}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-8"
        >
          <div className="space-y-2">
            <h1 className="text-6xl font-heading tracking-tight italic">Aura</h1>
            <p className="text-muted-foreground font-sans uppercase tracking-[0.2em] text-xs">Premium Outreach Intelligence</p>
          </div>
          <Card className="border-none shadow-2xl glass p-8">
            <h2 className="text-2xl font-semibold mb-6">Strategic growth starts here.</h2>
            <Button onClick={login} size="lg" className="w-full premium-gradient text-white h-12" disabled={authLoading || isLoggingIn}>
              {isLoggingIn ? <Loader2 className="animate-spin mr-2" /> : "Access Dashboard"}
            </Button>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex ${isDarkMode ? 'dark bg-[#050505]' : 'bg-[#fafaf9]'} text-foreground font-sans`}>
      <Toaster position="top-right" theme={isDarkMode ? 'dark' : 'light'} />
      
      {/* Sidebar */}
      <aside className="w-[220px] border-r border-border h-screen sticky top-0 flex flex-col p-6 space-y-12 hidden md:flex shrink-0">
        <div className="flex items-center space-x-3">
          <span className="text-lg font-sans font-bold tracking-[0.2em] text-primary uppercase">Aura AI</span>
        </div>

        <nav className="flex-1 space-y-4">
          <SidebarLink active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<div className={`w-2 h-2 rounded-full ${activeTab === 'dashboard' ? 'bg-accent' : 'bg-transparent'}`} />} label="Outreach Hub" />
          <SidebarLink active={activeTab === 'leads'} onClick={() => setActiveTab('leads')} label="Leads Intelligence" />
          <SidebarLink active={activeTab === 'agency'} onClick={() => setActiveTab('settings')} label="Agency Growth" />
          <SidebarLink active={activeTab === 'automation'} onClick={() => setActiveTab('settings')} label="Automation Flow" />
          <SidebarLink active={activeTab === 'scoring'} onClick={() => setActiveTab('settings')} label="Lead Scoring" />
          <SidebarLink active={activeTab === 'analytics'} onClick={() => setActiveTab('settings')} label="Analytics" />
        </nav>

        <div className="pt-6 border-t border-border space-y-4">
          <div className="p-4 glass rounded-xl text-[11px] text-muted-foreground">
             <div className="mb-2 opacity-50 uppercase font-bold tracking-wider">Subscription</div>
             <div className="font-bold text-foreground">Premium Enterprise</div>
          </div>
          <div className="flex items-center space-x-3 px-3 py-2">
            <div className="w-8 h-8 bg-zinc-800 rounded-full overflow-hidden">
               {user.photoURL && <img src={user.photoURL} alt={user.displayName || ''} />}
            </div>
            <div className="flex-1 min-w-0">
               <p className="text-xs font-medium truncate">{user.displayName}</p>
            </div>
            <button onClick={logout} className="text-muted-foreground hover:text-foreground">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        <header className="h-20 border-b border-border flex items-center justify-between px-8 shrink-0">
          <div>
            <h1 className="text-2xl font-light tracking-tight">Lead <span className="text-primary font-semibold italic">Analysis</span> & Outreach</h1>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">Consultant Mode: High-Ticket/Luxury Branding Agency</p>
          </div>
          <div className="flex items-center space-x-6">
             <div className="text-right">
                <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Daily Quota</div>
                <div className="text-sm font-bold">42 / 100 Sent</div>
             </div>
             <Button variant="ghost" size="icon" onClick={() => setIsDarkMode(!isDarkMode)} className="rounded-full h-10 w-10 border border-border">
               {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
             </Button>
             <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center text-black font-bold">
               {user.displayName?.split(' ').map(n => n[0]).join('')}
             </div>
          </div>
        </header>

        <section className="flex-1 overflow-hidden p-8">
           {activeTab === 'dashboard' && (
             <div className="flex items-center justify-between mb-8">
                <h2 className="text-lg font-heading text-muted-foreground uppercase tracking-widest">Market Overview</h2>
                <Dialog open={isAddingLead} onOpenChange={setIsAddingLead}>
                  <DialogTrigger render={<Button className="premium-gradient text-black font-bold uppercase tracking-widest text-[11px] h-10 px-6" />}>
                    Add Discovery
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px] glass border-border/50">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-heading">Analyze Business</DialogTitle>
                      <DialogDescription>
                        Enter a business website URL to identify growth opportunities.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddLead} className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wider opacity-60">Website URL</label>
                        <Input 
                            placeholder="https://luxuryclinic.com" 
                            value={newLeadUrl} 
                            onChange={(e) => setNewLeadUrl(e.target.value)}
                            disabled={isAnalyzing}
                            className="h-12 bg-white/5 border-white/10"
                          />
                      </div>
                      <Button disabled={isAnalyzing || !newLeadUrl} type="submit" className="w-full h-12 premium-gradient text-black font-bold uppercase tracking-widest text-[11px]">
                        {isAnalyzing ? <Loader2 className="animate-spin mr-2" /> : "Run AI Analysis"}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
             </div>
           )}
           {activeTab === 'dashboard' && <DashboardView leads={leads} onSelectLead={(l) => { setSelectedLead(l); setActiveTab('leads'); }} />}
           {activeTab === 'leads' && <LeadsView leads={leads} selectedLead={selectedLead} onSelectLead={setSelectedLead} />}
           {activeTab === 'settings' && <SettingsView />}
        </section>
      </main>
    </div>

  );
}

function SidebarLink({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon?: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center space-x-3 text-left transition-all duration-200 ${
        active 
          ? 'text-primary font-bold' 
          : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      {icon}
      <span className="text-[13px] tracking-tight">{label}</span>
    </button>
  );
}

// --- Views ---

function DashboardView({ leads, onSelectLead }: { leads: Lead[], onSelectLead: (l: Lead) => void }) {
  const stats = [
    { label: "Active Leads", value: leads.length, change: "+12%", icon: <Users size={20} /> },
    { label: "Avg Pulse Score", value: leads.length ? Math.round(leads.reduce((a,b) => a + (b.scores?.quality || 0), 0) / leads.length) : 0, change: "Optimal", icon: <TrendingUp size={20} /> },
    { label: "Outreach Sent", value: leads.filter(l => l.status === 'sent').length, change: "3 Pending", icon: <Mail size={20} /> },
  ];

  const recentLeads = leads.slice(0, 5);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((s, i) => (
          <Card key={i} className="glass border-none shadow-sm overflow-hidden group">
             <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-widest text-muted-foreground">{s.label}</CardTitle>
                <div className="text-muted-foreground group-hover:text-primary transition-colors">{s.icon}</div>
             </CardHeader>
             <CardContent>
                <div className="text-3xl font-heading font-medium">{s.value}</div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center">
                  <ArrowUpRight size={14} className="text-emerald-500 mr-1" />
                  {s.change}
                </p>
             </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="glass border-none">
          <CardHeader>
            <CardTitle>Recent Insights</CardTitle>
            <CardDescription>Businesses analyzed in the last 24 hours.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             {recentLeads.map(lead => (
               <div 
                  key={lead.id} 
                  className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-white/5 cursor-pointer transition-colors"
                  onClick={() => onSelectLead(lead)}
                >
                 <div className="flex items-center space-x-3">
                   <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center font-heading text-lg">
                     {lead.businessName[0]}
                   </div>
                   <div>
                     <p className="font-medium text-sm">{lead.businessName}</p>
                     <p className="text-xs text-muted-foreground truncate max-w-[150px]">{lead.website}</p>
                   </div>
                 </div>
                 <div className="text-right">
                    <Badge variant="outline" className="text-[10px] uppercase tracking-tighter">
                      {lead.scores?.quality || 0}% Signal
                    </Badge>
                 </div>
               </div>
             ))}
             {leads.length === 0 && <p className="text-center text-muted-foreground py-8">No leads discovered yet.</p>}
          </CardContent>
        </Card>

        <Card className="premium-gradient border-none text-white overflow-hidden relative">
           <CardHeader className="relative z-10">
             <CardTitle className="text-2xl font-heading">Discover High-Ticket Leads</CardTitle>
             <CardDescription className="text-zinc-400">Our AI identifies clinics, showrooms, and luxury brands with weak digital presence.</CardDescription>
           </CardHeader>
           <CardContent className="space-y-4 relative z-10 pt-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="bg-white/10 text-white border-white/10">Healthcare</Badge>
                <Badge variant="secondary" className="bg-white/10 text-white border-white/10">Architecture</Badge>
                <Badge variant="secondary" className="bg-white/10 text-white border-white/10">Luxury Retail</Badge>
                <Badge variant="secondary" className="bg-white/10 text-white border-white/10">Hospitality</Badge>
              </div>
              <p className="text-sm opacity-80 leading-relaxed italic border-l-2 border-white/20 pl-4">
                "Finding businesses where the product quality exceeds the digital story."
              </p>
           </CardContent>
           <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-white/5 rounded-full blur-3xl" />
        </Card>
      </div>
    </div>
  );
}

function LeadsView({ leads, selectedLead, onSelectLead }: { leads: Lead[], selectedLead: Lead | null, onSelectLead: (l: Lead | null) => void }) {
  const [searchTerm, setSearchTerm] = useState('');
  
  const filteredLeads = leads.filter(l => 
    l.businessName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    l.website.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-full flex gap-8 animate-in fade-in duration-500">
      <div className={`flex-1 space-y-6 flex flex-col ${selectedLead ? 'hidden lg:flex' : ''}`}>
        <div className="flex items-center space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Search leads..." 
              className="pl-10 glass" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <ScrollArea className="flex-1 -mx-2">
          <div className="p-2 space-y-3">
            {filteredLeads.map(lead => (
               <LeadCard 
                  key={lead.id} 
                  lead={lead} 
                  active={selectedLead?.id === lead.id} 
                  onClick={() => onSelectLead(lead)} 
                />
            ))}
            {filteredLeads.length === 0 && (
              <div className="text-center py-20 bg-white/5 rounded-xl border border-dashed border-border/50">
                <Users className="mx-auto mb-4 text-muted-foreground opacity-20" size={48} />
                <p className="text-muted-foreground">No leads found.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Selected Lead Detailed View */}
      <AnimatePresence mode="wait">
        {selectedLead ? (
          <motion.div 
            key={selectedLead.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="w-full lg:w-[600px] xl:w-[800px] flex flex-col space-y-6 shrink-0"
          >
            <LeadDetail lead={selectedLead} onBack={() => onSelectLead(null)} />
          </motion.div>
        ) : (
          <div className="hidden lg:flex flex-1 items-center justify-center text-center p-12 border border-dashed border-border rounded-3xl">
            <div className="max-w-xs space-y-4">
               <Brain size={48} className="mx-auto text-muted-foreground opacity-30" />
               <p className="text-muted-foreground">Select a business to view deep AI analysis and generate strategic outreach.</p>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LeadCard({ lead, active, onClick }: { lead: Lead, active: boolean, onClick: () => void, key?: string }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'sent': return 'bg-primary/20 text-primary border-primary/30';
      case 'analyzing': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      default: return 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20';
    }
  };

  return (
    <Card 
      onClick={onClick}
      className={`border-none flex flex-col p-5 cursor-pointer transition-all duration-300 ${
        active 
          ? 'bg-primary/10 ring-1 ring-primary/50 shadow-2xl shadow-primary/5' 
          : 'glass hover:bg-white/5'
      }`}
    >
       <div className="flex items-start justify-between mb-4">
         <div className="flex items-center space-x-4 overflow-hidden">
           <div className="w-12 h-12 rounded-xl bg-white/5 flex-shrink-0 flex items-center justify-center font-heading text-2xl text-primary border border-white/5">
             {lead.businessName[0]}
           </div>
           <div className="overflow-hidden">
             <h4 className="font-bold truncate text-sm tracking-tight">{lead.businessName}</h4>
             <p className="text-[10px] text-muted-foreground truncate uppercase tracking-widest">{new URL(lead.website).hostname}</p>
           </div>
         </div>
         <Badge className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${getStatusColor(lead.status)}`}>
           {lead.status}
         </Badge>
       </div>

       <div className="grid grid-cols-3 gap-3 mt-auto">
          <div className="text-center p-2 rounded-lg bg-black/20 border border-white/5">
             <p className="text-[9px] uppercase tracking-tighter text-muted-foreground mb-1">Signal</p>
             <p className="text-xs font-bold text-primary">{lead.scores?.quality || 0}%</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-black/20 border border-white/5">
             <p className="text-[9px] uppercase tracking-tighter text-muted-foreground mb-1">Brand</p>
             <p className="text-xs font-bold">{lead.scores?.branding || 0}%</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-black/20 border border-white/5">
             <p className="text-[9px] uppercase tracking-tighter text-muted-foreground mb-1">UX Need</p>
             <p className="text-xs font-bold text-rose-400">{100 - (lead.scores?.website || 0)}%</p>
          </div>
       </div>
    </Card>
  );
}

function LeadDetail({ lead, onBack }: { lead: Lead, onBack: () => void }) {
  const [messages, setMessages] = useState<OutreachMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<'email' | 'whatsapp' | 'linkedin' | 'instagram'>('email');

  const generateNewMessage = async () => {
    if (!lead.analysis) return;
    setIsGenerating(true);
    try {
      const msg = await generateOutreach(lead.analysis, selectedChannel);
      setMessages([msg, ...messages]);
      toast.success(`${selectedChannel.charAt(0).toUpperCase() + selectedChannel.slice(1)} outreach generated!`);
    } catch (error) {
      toast.error("Failed to generate outreach");
    } finally {
      setIsGenerating(false);
    }
  };

  const deleteLead = async () => {
    if (!confirm("Are you sure you want to delete this lead?")) return;
    await deleteDoc(doc(db, 'leads', lead.id));
    onBack();
    toast.success("Lead removed.");
  };

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-6 overflow-hidden">
      {/* Analysis Panel */}
      <Card className="panel glass p-6 overflow-hidden flex flex-col border-none">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center text-xl shrink-0">✨</div>
            <div className="overflow-hidden">
              <div className="text-sm font-bold truncate">{lead.businessName}</div>
              <div className="text-[11px] text-muted-foreground truncate">{lead.industry} • {new URL(lead.website).hostname}</div>
            </div>
          </div>
          <Badge className="bg-primary/20 text-primary border border-primary/30 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full shrink-0">
            {lead.scores?.quality >= 80 ? 'High Priority' : 'Standard'}
          </Badge>
        </div>

        <ScrollArea className="flex-1 -mr-2 pr-2">
          <div className="space-y-4">
            <div className="audit-line">
              <span className="audit-label">Lead Score</span>
              <div className="flex items-center gap-4">
                <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${lead.scores?.quality || 0}%` }}
                    className="h-full bg-primary shadow-[0_0_8px_rgba(197,160,89,0.5)]" 
                  />
                </div>
                <span className="text-xs font-bold">{(lead.scores?.quality / 10).toFixed(1)}/10</span>
              </div>
            </div>

            <div className="audit-line">
              <span className="audit-label">Identified Weaknesses</span>
              <ul className="space-y-2 mt-2">
                {lead.analysis?.weaknesses.map((w, i) => (
                  <li key={i} className="text-xs leading-relaxed flex items-start text-[#E0E0E0]">
                    <span className="text-primary mr-2">•</span> {w}
                  </li>
                ))}
              </ul>
            </div>

            <div className="audit-line">
              <span className="audit-label">Strategic Summary</span>
              <p className="text-xs leading-relaxed font-semibold text-primary italic mt-2">
                "{lead.analysis?.summary}"
              </p>
            </div>

            {lead.analysis?.competitors && lead.analysis.competitors.length > 0 && (
              <div className="audit-line border-b-0">
                <span className="audit-label">Competitive Insights</span>
                <div className="space-y-3 mt-3">
                  {lead.analysis.competitors.map((comp, i) => (
                    <div key={i} className="p-3 rounded-lg bg-white/5 border border-white/5">
                      <div className="text-[11px] font-bold text-primary uppercase tracking-wider mb-1">{comp.name}</div>
                      <p className="text-[11px] leading-relaxed text-muted-foreground italic">"{comp.advantage}"</p>
                    </div>
                  ))}
                  {lead.analysis.competitiveEdge && (
                    <div className="mt-2 text-[11px] text-foreground font-medium border-t border-white/5 pt-2">
                      <span className="text-primary tracking-widest uppercase text-[9px] mr-2">Strategy:</span>
                      {lead.analysis.competitiveEdge}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="mt-auto pt-6 border-t border-border/50">
           <Button variant="outline" size="sm" onClick={deleteLead} className="w-full text-destructive border-transparent hover:bg-destructive/10 text-[11px] font-bold uppercase tracking-widest mb-4">
             Delete Lead Data
           </Button>
           <Button className="w-full py-4 bg-white text-black hover:bg-white/90 text-[11px] font-bold rounded-lg uppercase tracking-widest h-auto">
             Regenerate Audit
           </Button>
        </div>
      </Card>

      {/* Outreach Engine Panel */}
      <Card className="panel glass p-6 overflow-hidden flex flex-col border-none">
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2 p-1 bg-black/20 rounded-lg border border-white/5">
            {(['email', 'whatsapp', 'linkedin', 'instagram'] as const).map((ch) => (
               <button
                  key={ch}
                  onClick={() => setSelectedChannel(ch)}
                  className={`px-4 py-2 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all ${
                    selectedChannel === ch ? 'bg-primary text-black' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {ch}
               </button>
            ))}
          </div>
          <div className="text-[11px] text-muted-foreground italic">Tone: Strategic Consultant</div>
        </div>

        {messages.length > 0 && selectedChannel === 'email' && (
          <div className="text-xs text-muted-foreground mb-4 flex items-center gap-2">
            <span className="font-mono opacity-50 uppercase tracking-tighter">Subject:</span>
            <span className="text-foreground font-medium">{messages[0].subject}</span>
          </div>
        )}

        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="message-box">
             {isGenerating ? (
               <div className="h-full flex items-center justify-center italic opacity-50">
                 Generating strategic outreach...
               </div>
             ) : messages.length > 0 ? (
               messages[0].content
             ) : (
               <div className="h-full flex items-center justify-center text-center p-8 opacity-40">
                 Click below to generate a highly personalized outreach message based on our analysis.
               </div>
             )}
          </div>
        </div>

        <div className="flex gap-4 mt-6 h-12">
          <Button variant="outline" className="flex-1 h-full border-border rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-white/5 transition-all">
            Schedule Follow-up
          </Button>
          <Button 
            onClick={generateNewMessage} 
            disabled={isGenerating}
            className="flex-1 h-full bg-primary text-black font-bold rounded-lg text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(197,160,89,0.3)] hover:bg-primary/90"
          >
            {isGenerating ? <Loader2 className="animate-spin" /> : messages.length > 0 ? "Regenerate" : "Send Now"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

function SettingsView() {
  return (
    <div className="max-w-2xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pt-10">
      <div className="space-y-4">
        <h1 className="text-4xl font-heading text-center">Agency Persona</h1>
        <p className="text-center text-muted-foreground">Configure how Aura represents your agency during outreach.</p>
      </div>

      <div className="space-y-8 glass p-8 rounded-3xl border-none">
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-widest opacity-60">Agency Name</label>
          <Input placeholder="Luminary Studio" className="h-12 bg-white/5 border-white/10" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-widest opacity-60">Signature Services</label>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center space-x-2 p-3 rounded-xl bg-white/5 border border-white/10">
               <div className="w-2 h-2 rounded-full bg-primary" />
               <span className="text-sm">Web Design</span>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-xl bg-white/5 border border-white/10">
               <div className="w-2 h-2 rounded-full bg-primary" />
               <span className="text-sm">UI/UX Audit</span>
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-widest opacity-60">Outreach Tone</label>
          <select className="w-full h-12 bg-white/5 border border-white/10 rounded-lg px-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary">
            <option>Premium & Sophisticated</option>
            <option>Friendly & Conversational</option>
            <option>Corporate & Strategic</option>
            <option>Startup Modern</option>
          </select>
        </div>
        <Button className="w-full h-12 premium-gradient text-white">Save Configuration</Button>
      </div>
    </div>
  );
}
