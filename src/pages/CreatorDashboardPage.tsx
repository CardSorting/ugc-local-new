import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { LayoutDashboard, Video, DollarSign, User as UserIcon, Settings, LogIn, Clock, CheckCircle2, XCircle, AlertCircle, ExternalLink, Calendar, Briefcase } from 'lucide-react';
import { signIn, getCreatorApplications, getCreatorPayments, subscribeToUser, getCampaignBriefs, applyToBrief } from '../firebaseService';
import { CreatorApplication, Payment, User, CampaignBrief } from '../types';
import { Link } from 'react-router-dom';
import { CAMPAIGN_TEMPLATES } from '../constants';
import { Globe, Clock as ClockIcon, Package, CheckCircle, MessageSquare } from 'lucide-react';
import MessageButton from '../components/MessageButton';

export default function CreatorDashboardPage() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<CreatorApplication[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [briefs, setBriefs] = useState<CampaignBrief[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'briefs' | 'applications' | 'payments' | 'profile'>('overview');
  const [applyingId, setApplyingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubUser = subscribeToUser(user.uid, (data) => {
        setUserData(data);
        setLoading(false);
      });
      const unsubApps = getCreatorApplications(user.uid, setApplications);
      const unsubPayments = getCreatorPayments(user.uid, setPayments);
      const unsubBriefs = getCampaignBriefs(setBriefs);
      
      return () => {
        unsubUser();
        unsubApps();
        unsubPayments();
        unsubBriefs();
      };
    }
  }, [user]);

  const handleApply = async (briefId: string) => {
    if (!userData || !briefId) return;
    
    setApplyingId(briefId);
    try {
      await applyToBrief(briefId, userData);
      // Success feedback could be added here
    } catch (error) {
      console.error('Failed to apply:', error);
    } finally {
      setApplyingId(null);
    }
  };

  const hasApplied = (briefId: string) => {
    return applications.some(app => app.briefId === briefId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 pt-32 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <LayoutDashboard className="w-10 h-10 text-emerald-500" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Creator Dashboard</h1>
          <p className="text-zinc-400 mb-8">Please log in to manage your creator profile and track your earnings.</p>
          <button 
            onClick={signIn}
            className="w-full flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all"
          >
            <LogIn className="w-5 h-5" />
            <span>Login with Google</span>
          </button>
        </div>
      </div>
    );
  }

  if (userData?.role === 'client') {
    return (
      <div className="min-h-screen bg-zinc-950 pt-32 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <AlertCircle className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Wrong Dashboard</h1>
          <p className="text-zinc-400 mb-8">You are currently logged in as a Client. Please use the Client Dashboard to manage your campaigns.</p>
          <Link 
            to="/dashboard"
            className="w-full flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all"
          >
            <span>Go to Client Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  const totalEarnings = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingEarnings = payments
    .filter(p => p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="pt-24 min-h-screen bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
          <div>
            <h1 className="font-display text-5xl uppercase tracking-tighter mb-2">Creator Hub</h1>
            <p className="text-zinc-500">Manage your applications and track your local impact.</p>
          </div>
          <div className="flex bg-zinc-900 p-1 rounded-2xl border border-zinc-800 overflow-x-auto custom-scrollbar">
            {(['overview', 'briefs', 'applications', 'payments', 'profile'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all whitespace-nowrap ${
                  activeTab === tab 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500 mb-4">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">${totalEarnings.toLocaleString()}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Total Earnings</div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500 mb-4">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">${pendingEarnings.toLocaleString()}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Pending Payments</div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-500 mb-4">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">{briefs.length}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Available Briefs</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                  <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                    <h2 className="text-xl font-bold">Available Briefs</h2>
                    <button onClick={() => setActiveTab('briefs')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-400">View All</button>
                  </div>
                  <div className="p-8 space-y-4">
                    {briefs.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No active briefs available.</p>
                    ) : (
                      briefs.slice(0, 3).map((brief) => (
                        <div key={brief.id} className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                          <div>
                            <div className="font-semibold text-white">{brief.title}</div>
                            <div className="text-xs text-zinc-500">Budget: ${brief.budget}</div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="text-right mr-4">
                              <div className="text-[10px] font-mono text-zinc-500 uppercase">Deadline</div>
                              <div className="text-xs text-white">{new Date(brief.deadline).toLocaleDateString()}</div>
                            </div>
                            <button 
                              onClick={() => handleApply(brief.id!)}
                              disabled={hasApplied(brief.id!) || applyingId === brief.id}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                hasApplied(brief.id!) 
                                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20'
                              }`}
                            >
                              {applyingId === brief.id ? 'Applying...' : hasApplied(brief.id!) ? 'Applied' : 'Apply'}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                  <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                    <h2 className="text-xl font-bold">Recent Payments</h2>
                    <button onClick={() => setActiveTab('payments')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-400">View All</button>
                  </div>
                  <div className="p-8 space-y-4">
                    {payments.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No payment history yet.</p>
                    ) : (
                      payments.slice(0, 3).map((payment) => (
                        <div key={payment.id} className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                          <div>
                            <div className="font-semibold text-white">{payment.description}</div>
                            <div className="text-xs text-zinc-500">{new Date(payment.createdAt).toLocaleDateString()}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-white">${payment.amount}</div>
                            <div className={`text-[10px] font-bold uppercase tracking-wider ${
                              payment.status === 'completed' ? 'text-emerald-500' :
                              payment.status === 'pending' ? 'text-amber-500' :
                              'text-red-500'
                            }`}>
                              {payment.status}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'briefs' && (
            <motion.div
              key="briefs"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-800">
                <h2 className="text-2xl font-bold">Available Campaign Briefs</h2>
              </div>
              <div className="p-8">
                {briefs.length === 0 ? (
                  <div className="text-center py-20">
                    <Briefcase className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                    <h3 className="text-xl font-bold text-white mb-2">No active briefs</h3>
                    <p className="text-zinc-500">Check back later for new opportunities from local businesses.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6">
                    {briefs.map((brief) => (
                      <div key={brief.id} className="p-8 bg-zinc-950 rounded-[32px] border border-zinc-800 hover:border-emerald-500/30 transition-all group">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                          <div className="flex-grow">
                            <div className="flex items-center space-x-3 mb-4">
                              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold uppercase tracking-widest">Active Brief</span>
                              {brief.type && (
                                <span className="px-3 py-1 bg-zinc-800 text-zinc-400 rounded-full text-[10px] font-bold uppercase tracking-widest">{brief.type.replace('-', ' ')}</span>
                              )}
                              <span className="text-zinc-600 text-xs font-mono">ID: {brief.id?.slice(0, 8)}</span>
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-emerald-500 transition-colors">{brief.title}</h3>
                            <p className="text-zinc-400 mb-6 leading-relaxed max-w-3xl">{brief.description}</p>
                            
                            {/* Template Details for Creators */}
                            {CAMPAIGN_TEMPLATES.find(t => t.id === brief.type) && (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800">
                                <div className="flex items-center space-x-2">
                                  <Globe className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.platform}</div>
                                    Platform
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <ClockIcon className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.estimatedTurnaround}</div>
                                    Turnaround
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Package className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.deliverables.length} Items</div>
                                    Deliverables
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.category}</div>
                                    Goal
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                              <div className="space-y-2">
                                <h4 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Requirements</h4>
                                <p className="text-sm text-zinc-300">{brief.requirements}</p>
                              </div>
                              <div className="flex flex-wrap gap-8">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Budget</div>
                                  <div className="text-xl font-bold text-white">${brief.budget}</div>
                                </div>
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Deadline</div>
                                  <div className="text-xl font-bold text-white">{new Date(brief.deadline).toLocaleDateString()}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col space-y-3 lg:w-48">
                            <button 
                              onClick={() => handleApply(brief.id!)}
                              disabled={hasApplied(brief.id!) || applyingId === brief.id}
                              className={`w-full py-4 rounded-2xl font-bold transition-all shadow-lg ${
                                hasApplied(brief.id!) 
                                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed shadow-none' 
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/20'
                              }`}
                            >
                              {applyingId === brief.id ? 'Applying...' : hasApplied(brief.id!) ? 'Applied' : 'Apply Now'}
                            </button>
                            <MessageButton 
                              recipientId={brief.clientId} 
                              currentUserId={user.uid}
                              briefId={brief.id}
                              className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 py-4 rounded-2xl font-bold transition-all border border-zinc-800 flex items-center justify-center space-x-2"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'applications' && (
            <motion.div
              key="applications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-800">
                <h2 className="text-2xl font-bold">Your Applications</h2>
              </div>
              <div className="p-8">
                {applications.length === 0 ? (
                  <div className="text-center py-20">
                    <Video className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                    <h3 className="text-xl font-bold text-white mb-2">No applications found</h3>
                    <p className="text-zinc-500 mb-8">You haven't submitted any creator applications yet.</p>
                    <a href="/apply" className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold transition-all">
                      Apply Now
                    </a>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {applications.map((app) => (
                      <div key={app.id} className="p-6 bg-zinc-950 rounded-3xl border border-zinc-800 hover:border-emerald-500/30 transition-all group">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                          <div className="flex items-start space-x-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                              app.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                              app.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500' :
                              'bg-red-500/10 text-red-500'
                            }`}>
                              {app.status === 'pending' ? <Clock className="w-6 h-6" /> :
                               app.status === 'accepted' ? <CheckCircle2 className="w-6 h-6" /> :
                               <XCircle className="w-6 h-6" />}
                            </div>
                            <div>
                              <h3 className="text-xl font-bold text-white mb-1">
                                {app.briefId 
                                  ? briefs.find(b => b.id === app.briefId)?.title || 'Campaign Application'
                                  : `${app.city} Application`}
                              </h3>
                              <p className="text-zinc-500 text-sm mb-2">Submitted on {new Date(app.createdAt).toLocaleDateString()}</p>
                              <div className="flex flex-wrap gap-2">
                                <span className="px-2 py-1 bg-zinc-900 rounded text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{app.socialHandle}</span>
                                <a href={app.portfolioUrl} target="_blank" rel="noopener noreferrer" className="px-2 py-1 bg-zinc-900 rounded text-[10px] font-mono text-emerald-500 uppercase tracking-wider flex items-center space-x-1 hover:bg-zinc-800">
                                  <span>Portfolio</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end">
                            <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-2 ${
                              app.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                              app.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500' :
                              'bg-red-500/10 text-red-500'
                            }`}>
                              {app.status}
                            </div>
                            <p className="text-xs text-zinc-600">ID: {app.id?.slice(0, 8)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Payment History</h2>
                <div className="text-right">
                  <div className="text-sm text-zinc-500 uppercase font-mono tracking-wider">Available Balance</div>
                  <div className="text-3xl font-display text-emerald-500">${totalEarnings.toLocaleString()}</div>
                </div>
              </div>
              <div className="p-8">
                {payments.length === 0 ? (
                  <div className="text-center py-20">
                    <DollarSign className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                    <h3 className="text-xl font-bold text-white mb-2">No payments yet</h3>
                    <p className="text-zinc-500">Earnings from your approved content will appear here.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                          <th className="pb-4 font-normal">Date</th>
                          <th className="pb-4 font-normal">Description</th>
                          <th className="pb-4 font-normal">Status</th>
                          <th className="pb-4 font-normal text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {payments.map((payment) => (
                          <tr key={payment.id} className="group">
                            <td className="py-6 text-sm text-zinc-400">{new Date(payment.createdAt).toLocaleDateString()}</td>
                            <td className="py-6">
                              <div className="font-semibold text-white">{payment.description}</div>
                              <div className="text-xs text-zinc-500">ID: {payment.id?.slice(0, 8)}</div>
                            </td>
                            <td className="py-6">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                payment.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500' :
                                payment.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                                'bg-red-500/10 text-red-500'
                              }`}>
                                {payment.status}
                              </span>
                            </td>
                            <td className="py-6 text-right">
                              <div className="font-bold text-white text-lg">${payment.amount}</div>
                              <div className="text-[10px] text-zinc-500 uppercase">{payment.currency}</div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8 sm:p-12">
                <div className="flex items-center space-x-6 mb-12">
                  <div className="relative group">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt={user.displayName || ''} className="w-24 h-24 rounded-3xl object-cover border-2 border-zinc-800 group-hover:border-emerald-500/50 transition-all" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-24 h-24 bg-zinc-800 rounded-3xl flex items-center justify-center border-2 border-zinc-800 group-hover:border-emerald-500/50 transition-all">
                        <UserIcon className="w-10 h-10 text-zinc-600" />
                      </div>
                    )}
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center border-4 border-zinc-900">
                      <Settings className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-white mb-1">{user.displayName}</h2>
                    <p className="text-zinc-500">{user.email}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="p-6 bg-zinc-950 rounded-2xl border border-zinc-800">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-white">Account Status</h3>
                      <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold uppercase tracking-wider">Active Creator</span>
                    </div>
                    <p className="text-sm text-zinc-500">Your account is in good standing. You are eligible to receive new campaign briefs.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button className="flex items-center justify-center space-x-2 bg-zinc-800 hover:bg-zinc-700 text-white py-4 rounded-xl font-semibold transition-all">
                      <UserIcon className="w-4 h-4" />
                      <span>Edit Profile</span>
                    </button>
                    <button className="flex items-center justify-center space-x-2 bg-zinc-800 hover:bg-zinc-700 text-white py-4 rounded-xl font-semibold transition-all">
                      <Settings className="w-4 h-4" />
                      <span>Account Settings</span>
                    </button>
                  </div>

                  <div className="pt-6 border-t border-zinc-800">
                    <div className="flex items-start space-x-3 text-amber-500/80 bg-amber-500/5 p-4 rounded-xl border border-amber-500/10">
                      <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                      <p className="text-xs leading-relaxed">
                        To update your payment method or tax information, please contact our talent support team directly.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
