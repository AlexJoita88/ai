'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Conversation {
  id: string;
  content: string;
  role: string;
  agent: string;
  created_at: string;
}

export default function Dashboard() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversations();
    
    // Realtime updates
    const channel = supabase
      .channel('conversations')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'conversations' 
      }, (payload) => {
        setConversations(prev => [payload.new as Conversation, ...prev]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  async function fetchConversations() {
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (data) setConversations(data);
    setLoading(false);
  }

  const agentColor: Record<string, string> = {
    design: 'bg-purple-100 text-purple-800',
    frontend: 'bg-blue-100 text-blue-800',
    seo: 'bg-green-100 text-green-800',
    backend: 'bg-orange-100 text-orange-800',
    general: 'bg-gray-100 text-gray-800',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Hermes Dashboard</h1>
            <p className="text-sm text-gray-500">Multi-Agent AI System</p>
          </div>
          <div className="flex gap-3">
            {['Design', 'Frontend', 'SEO', 'Backend'].map(agent => (
              <span key={agent} className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                ✅ {agent}
              </span>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Conversații', value: conversations.length },
            { label: 'Design Requests', value: conversations.filter(c => c.agent?.includes('Design')).length },
            { label: 'Cod Generat', value: conversations.filter(c => c.agent?.includes('Frontend') || c.agent?.includes('Backend')).length },
            { label: 'SEO Reports', value: conversations.filter(c => c.agent?.includes('SEO')).length },
          ].map(stat => (
            <div key={stat.label} className="bg-white rounded-xl p-4 border">
              <p className="text-sm text-gray-500">{stat.label}</p>
              <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border">
          <div className="px-6 py-4 border-b">
            <h2 className="font-semibold text-gray-900">Istoric Conversații</h2>
          </div>
          {loading ? (
            <div className="p-8 text-center text-gray-500">Se încarcă...</div>
          ) : (
            <div className="divide-y">
              {conversations.map(conv => (
                <div key={conv.id} className="px-6 py-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      agentColor[conv.agent?.toLowerCase().includes('design') ? 'design' :
                        conv.agent?.toLowerCase().includes('frontend') ? 'frontend' :
                        conv.agent?.toLowerCase().includes('seo') ? 'seo' :
                        conv.agent?.toLowerCase().includes('backend') ? 'backend' : 'general']
                    }`}>
                      {conv.agent || 'General'}
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(conv.created_at).toLocaleString('ro-RO')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 line-clamp-3">{conv.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}