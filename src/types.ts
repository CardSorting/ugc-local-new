export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'client' | 'creator' | 'admin';
}

export interface Lead {
  id?: string;
  name: string;
  email: string;
  businessName: string;
  message?: string;
  createdAt: string;
  status: 'new' | 'contacted' | 'closed';
}

export interface CreatorApplication {
  id?: string;
  uid?: string;
  briefId?: string;
  name: string;
  email: string;
  phone: string;
  portfolioUrl: string;
  socialHandle: string;
  experience: string;
  city: string;
  createdAt: string;
  status: 'pending' | 'reviewed' | 'accepted' | 'rejected';
}

export interface Payment {
  id?: string;
  uid: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
  description: string;
  createdAt: string;
}

export interface CampaignBrief {
  id?: string;
  clientId: string;
  title: string;
  description: string;
  requirements: string;
  budget: number;
  status: 'active' | 'completed' | 'draft';
  createdAt: string;
  deadline: string;
  type: string;
}

export interface UGCExample {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  businessType: string;
}

export interface Notification {
  id?: string;
  uid: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface Chat {
  id?: string;
  participants: string[];
  lastMessage?: string;
  lastMessageAt: string;
  briefId?: string;
}

export interface Message {
  id?: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface Block {
  id?: string;
  blockerId: string;
  blockedId: string;
  createdAt: string;
}
