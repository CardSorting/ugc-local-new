import { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { LayoutDashboard, Video, BarChart3, Settings, LogIn, AlertCircle, Plus, X, Calendar, DollarSign, FileText, User as UserIcon, ExternalLink } from 'lucide-react';
import { signIn, subscribeToUser, createCampaignBrief, getClientCampaignBriefs, getBriefApplications, updateUser } from '../firebaseService';
import { User, CampaignBrief, CreatorApplication } from '../types';
import { Link } from 'react-router-dom';
import { CAMPAIGN_TEMPLATES, CampaignTemplate } from '../constants';
import { GoogleGenAI } from "@google/genai";
import { Sparkles, CheckCircle, Clock as ClockIcon, Globe as GlobeIcon, Package, Users } from 'lucide-react';
import MessageButton from '../components/MessageButton';

export default function DashboardPage() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [briefs, setBriefs] = useState<CampaignBrief[]>([]);
  const [briefApplications, setBriefApplications] = useState<Record<string, CreatorApplication[]>>({});
  const [expandedBrief, setExpandedBrief] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'profile'>('overview');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    bio: '',
    city: '',
    phone: ''
  });

  useEffect(() => {
    if (userData) {
      setProfileForm({
        displayName: userData.displayName || '',
        bio: userData.bio || '',
        city: userData.city || '',
        phone: userData.phone || ''
      });
    }
  }, [userData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSavingProfile(true);
    try {
      await updateUser(user.uid, profileForm);
      setIsEditingProfile(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    budget: '',
    deadline: '',
    type: CAMPAIGN_TEMPLATES[0].id
  });

  const handleTemplateSelect = (template: CampaignTemplate) => {
    setFormData({
      ...formData,
      title: template.name,
      description: template.description,
      requirements: template.requirements,
      budget: template.defaultBudget.toString(),
      type: template.id
    });
  };

  const optimizeBrief = async () => {
    if (!formData.title || !formData.description) return;
    
    setIsOptimizing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const template = CAMPAIGN_TEMPLATES.find(t => t.id === formData.type);
      
      const prompt = `
        As a marketing expert, optimize this campaign brief for a local business.
        Template Type: ${template?.name}
        Current Title: ${formData.title}
        Current Description: ${formData.description}
        Current Requirements: ${formData.requirements}
        
        Please provide a more professional and compelling version of the description and requirements.
        Return the result in JSON format with "description" and "requirements" fields.
        Keep it concise but impactful for local creators.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const result = JSON.parse(response.text || '{}');
      if (result.description && result.requirements) {
        setFormData({
          ...formData,
          description: result.description,
          requirements: result.requirements
        });
      }
    } catch (error) {
      console.error('Optimization failed:', error);
    } finally {
      setIsOptimizing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribe = subscribeToUser(user.uid, (data) => {
        setUserData(data);
        setLoading(false);
      });
      
      const unsubBriefs = getClientCampaignBriefs(user.uid, (data) => {
        setBriefs(data);
        // Subscribe to applications for each brief
        data.forEach(brief => {
          if (brief.id) {
            getBriefApplications(brief.id, (apps) => {
              setBriefApplications(prev => ({ ...prev, [brief.id!]: apps }));
            });
          }
        });
      });
      
      return () => {
        unsubscribe();
        unsubBriefs();
      };
    }
  }, [user]);

  const handleCreateBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);
    try {
      const selectedTemplate = CAMPAIGN_TEMPLATES.find(t => t.id === formData.type);
      
      await createCampaignBrief({
        clientId: user.uid,
        title: formData.title,
        description: formData.description,
        requirements: formData.requirements,
        budget: Number(formData.budget),
        deadline: new Date(formData.deadline).toISOString(),
        type: formData.type,
        platform: selectedTemplate?.platform
      });
      setIsModalOpen(false);
      setFormData({ title: '', description: '', requirements: '', budget: '', deadline: '', type: CAMPAIGN_TEMPLATES[0].id });
    } catch (error) {
      console.error('Failed to create brief:', error);
    } finally {
      setIsSubmitting(false);
    }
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
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Client Dashboard</h1>
          <p className="text-zinc-400 mb-8">Please log in to view your active campaigns and performance data.</p>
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

  if (userData?.role === 'creator') {
    return (
      <div className="min-h-screen bg-zinc-950 pt-32 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <AlertCircle className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Wrong Dashboard</h1>
          <p className="text-zinc-400 mb-8">You are currently logged in as a Creator. Please use the Creator Hub to manage your profile.</p>
          <Link 
            to="/dashboard-redirect"
            className="w-full flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all"
          >
            <span>Go to Creator Hub</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 min-h-screen bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="font-display text-5xl uppercase tracking-tighter">Welcome, {user.displayName?.split(' ')[0]}</h1>
              <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-full">
                Client
              </span>
            </div>
            <p className="text-zinc-500">Here's what's happening with your local campaigns.</p>
          </div>
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex bg-zinc-900 p-1 rounded-2xl border border-zinc-800">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'overview' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'profile' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Profile
              </button>
            </div>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg shadow-emerald-900/20"
            >
              <Plus className="w-5 h-5" />
              <span>New Campaign Brief</span>
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                {[
                  { label: 'Active Campaigns', value: briefs.filter(b => b.status === 'active').length.toString(), icon: <Video className="w-5 h-5" /> },
                  { label: 'Total Views', value: '12.4K', icon: <BarChart3 className="w-5 h-5" /> },
                  { label: 'Avg. Engagement', value: '4.8%', icon: <Settings className="w-5 h-5" /> }
                ].map((stat, i) => (
                  <div key={i} className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
                        {stat.icon}
                      </div>
                    </div>
                    <div className="text-4xl font-display text-white mb-1">{stat.value}</div>
                    <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                  <h2 className="text-xl font-bold">Your Campaign Briefs</h2>
                  <button className="text-emerald-500 text-sm font-semibold hover:text-emerald-400">View All</button>
                </div>
                <div className="p-8">
                  {briefs.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                      <p className="text-zinc-500">No content available yet. Start your first campaign!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {briefs.map((brief) => (
                        <div key={brief.id} className="bg-zinc-950 rounded-2xl border border-zinc-800 hover:border-emerald-500/30 transition-all overflow-hidden">
                          <div 
                            className="p-6 cursor-pointer"
                            onClick={() => setExpandedBrief(expandedBrief === brief.id ? null : brief.id || null)}
                          >
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div>
                                <h3 className="text-lg font-bold text-white mb-1">{brief.title}</h3>
                                <p className="text-sm text-zinc-500 line-clamp-1 mb-3">{brief.description}</p>
                                <div className="flex flex-wrap gap-4">
                                  <div className="flex items-center space-x-2 text-xs text-zinc-400">
                                    <DollarSign className="w-3 h-3" />
                                    <span>Budget: ${brief.budget}</span>
                                  </div>
                                  <div className="flex items-center space-x-2 text-xs text-zinc-400">
                                    <Calendar className="w-3 h-3" />
                                    <span>Deadline: {new Date(brief.deadline).toLocaleDateString()}</span>
                                  </div>
                                  <div className="flex items-center space-x-2 text-xs text-emerald-500 font-bold">
                                    <Users className="w-3 h-3" />
                                    <span>{briefApplications[brief.id!]?.length || 0} Applicants</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-4">
                                <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  brief.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' :
                                  brief.status === 'completed' ? 'bg-blue-500/10 text-blue-500' :
                                  'bg-zinc-500/10 text-zinc-500'
                                }`}>
                                  {brief.status}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Applicants List */}
                          <AnimatePresence>
                            {expandedBrief === brief.id && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="border-t border-zinc-800 bg-zinc-900/30"
                              >
                                <div className="p-6 space-y-4">
                                  <h4 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-4">Applicants</h4>
                                  {(!briefApplications[brief.id!] || briefApplications[brief.id!].length === 0) ? (
                                    <p className="text-sm text-zinc-600 italic">No applications yet.</p>
                                  ) : (
                                    <div className="grid grid-cols-1 gap-3">
                                      {briefApplications[brief.id!].map((app) => (
                                        <div key={app.id} className="flex items-center justify-between p-4 bg-zinc-950 rounded-xl border border-zinc-800">
                                          <div className="flex items-center space-x-4">
                                            <div className="w-10 h-10 bg-zinc-900 rounded-full flex items-center justify-center border border-zinc-800">
                                              <UserIcon className="w-5 h-5 text-zinc-600" />
                                            </div>
                                            <div>
                                              <div className="font-bold text-white">{app.name}</div>
                                              <div className="text-xs text-zinc-500">{app.socialHandle} • {app.city}</div>
                                            </div>
                                          </div>
                                          <div className="flex items-center space-x-3">
                                            <a 
                                              href={app.portfolioUrl} 
                                              target="_blank" 
                                              rel="noopener noreferrer"
                                              className="p-2 text-zinc-400 hover:text-emerald-500 transition-colors"
                                              title="View Portfolio"
                                            >
                                              <ExternalLink className="w-4 h-4" />
                                            </a>
                                            {app.uid && (
                                              <MessageButton 
                                                recipientId={app.uid} 
                                                currentUserId={user.uid}
                                                briefId={brief.id} 
                                                className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-3 py-1.5 rounded-lg text-xs font-bold border border-zinc-800"
                                              />
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8 sm:p-12">
                {!isEditingProfile ? (
                  <>
                    <div className="flex items-center space-x-6 mb-12">
                      <div className="relative group">
                        {user.photoURL ? (
                          <img src={user.photoURL} alt={user.displayName || ''} className="w-24 h-24 rounded-3xl object-cover border-2 border-zinc-800 group-hover:border-emerald-500/50 transition-all" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-24 h-24 bg-zinc-800 rounded-3xl flex items-center justify-center border-2 border-zinc-800 group-hover:border-emerald-500/50 transition-all">
                            <UserIcon className="w-10 h-10 text-zinc-600" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h2 className="text-3xl font-bold text-white mb-1">{userData?.displayName}</h2>
                        <p className="text-zinc-500">{user.email}</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Location</label>
                          <p className="text-white font-medium">{userData?.city || 'Not set'}</p>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Phone</label>
                          <p className="text-white font-medium">{userData?.phone || 'Not set'}</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Bio</label>
                        <p className="text-zinc-400 text-sm leading-relaxed">{userData?.bio || 'No bio provided yet.'}</p>
                      </div>

                      <div className="pt-8">
                        <button 
                          onClick={() => setIsEditingProfile(true)}
                          className="w-full flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-xl font-semibold transition-all"
                        >
                          <UserIcon className="w-4 h-4" />
                          <span>Edit Profile</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <form onSubmit={handleSaveProfile} className="space-y-6">
                    <div className="flex items-center justify-between mb-8">
                      <h2 className="text-2xl font-bold text-white">Edit Profile</h2>
                      <button 
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="text-zinc-500 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Display Name</label>
                        <input
                          type="text"
                          value={profileForm.displayName}
                          onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">City</label>
                          <input
                            type="text"
                            value={profileForm.city}
                            onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Phone</label>
                          <input
                            type="tel"
                            value={profileForm.phone}
                            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Bio</label>
                        <textarea
                          rows={4}
                          value={profileForm.bio}
                          onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all resize-none"
                        />
                      </div>
                    </div>

                    <button
                      disabled={isSavingProfile}
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                    >
                      {isSavingProfile ? 'Saving Changes...' : 'Save Profile'}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Create Brief Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <h2 className="text-2xl font-bold">New Campaign Brief</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-8 pb-0">
                <label className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-4 block">Select a Template</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {CAMPAIGN_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => handleTemplateSelect(template)}
                      className={`p-3 rounded-xl border transition-all text-center group flex flex-col items-center justify-center space-y-2 ${
                        formData.type === template.id 
                          ? 'bg-emerald-600/10 border-emerald-500 text-emerald-500' 
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                      }`}
                    >
                      <div className="text-[10px] font-bold leading-tight uppercase tracking-tighter">{template.name.split(' ')[0]}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Template Details Summary */}
              {CAMPAIGN_TEMPLATES.find(t => t.id === formData.type) && (
                <div className="px-8 pt-6">
                  <div className="bg-zinc-950/50 border border-zinc-800 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="flex items-center space-x-2">
                      <GlobeIcon className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.platform}</div>
                        Platform
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <ClockIcon className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.estimatedTurnaround}</div>
                        Turnaround
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Package className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.deliverables.length} Items</div>
                        Deliverables
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.category}</div>
                        Goal
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleCreateBrief} className="p-8 space-y-6 max-h-[50vh] overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Campaign Details</label>
                  <button
                    type="button"
                    onClick={optimizeBrief}
                    disabled={isOptimizing || !formData.description}
                    className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-emerald-500 hover:text-emerald-400 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className={`w-3 h-3 ${isOptimizing ? 'animate-pulse' : ''}`} />
                    <span>{isOptimizing ? 'Optimizing...' : 'AI Optimize Brief'}</span>
                  </button>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Campaign Title</label>
                  <input
                    required
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    placeholder="e.g. Summer Collection Showcase"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Description</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all resize-none"
                    placeholder="Describe your campaign goals..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Requirements</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all resize-none"
                    placeholder="List specific requirements (e.g. 15s video, vertical format)..."
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Budget ($)</label>
                    <input
                      required
                      type="number"
                      value={formData.budget}
                      onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                      placeholder="500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Deadline</label>
                    <input
                      required
                      type="date"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>
                <button
                  disabled={isSubmitting}
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                >
                  {isSubmitting ? 'Creating...' : 'Post Campaign Brief'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
