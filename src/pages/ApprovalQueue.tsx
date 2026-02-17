import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { AiRun } from '../types';
import ApprovalCard from '../components/ApprovalCard';
import { CheckCircle2 } from 'lucide-react';

export default function ApprovalQueue() {
    const [approvals, setApprovals] = useState<AiRun[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchApprovals();

        // Subscribe to changes
        const channel = supabase
            .channel('schema-db-changes')
            .on(
                'postgres_changes',
                {
                    event: '*', // Listen to INSERT and UPDATE
                    schema: 'public',
                    table: 'ai_runs',
                },
                (payload) => {
                    console.log('Realtime update:', payload);
                    // Simple strategy: re-fetch to get joined data (contacts) confidently
                    // Or optimistically update if we had contact data available in the payload (we usually don't for relations)
                    fetchApprovals();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const fetchApprovals = async () => {
        try {
            const { data, error } = await supabase
                .from('ai_runs')
                .select(`
          *,
          contacts (
            first_name,
            last_name,
            child_name,
            child_dob
          )
        `)
                .eq('status', 'pending')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setApprovals(data as AiRun[] || []);
        } catch (error) {
            console.error('Error fetching approvals:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id: string, finalDraft: { subject: string; body: string }) => {
        // 1. Call n8n Webhook (Mocked for now)
        console.log('Calling n8n webhook for approval...', { id, finalDraft });

        // In a real app, this would be a fetch call to the webhook
        // await fetch(import.meta.env.VITE_N8N_WEBHOOK_URL, { 
        //   method: 'POST', 
        //   body: JSON.stringify({ ai_run_id: id, status: 'approved', final_draft: finalDraft }) 
        // });

        // 2. Optimistic update (remove from list immediately)
        setApprovals(prev => prev.filter(a => a.id !== id));

        // 3. Update DB (Actually the webhook would do this, but for MVP UI feedback we might Update local state first)
        // The requirement says "Frontend picks it up via Supabase Realtime", so actually the n8n webhook 
        // should update the status to 'executed'. 
        // BUT the brief says: "Operator clicks Approve -> frontend calls n8n webhook". 
        // And "When approved: ... Card animates out".

        // We should probably rely on the Realtime update to remove it, but for UI responsiveness we animate it out.
    };

    const handleReject = async (id: string) => {
        console.log('Rejecting...', id);
        // Mock webhook call
        setApprovals(prev => prev.filter(a => a.id !== id));
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-neutral-400">
                <div className="animate-pulse">Loading approvals...</div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-neutral-900">Approval Queue</h2>
                    <p className="text-neutral-500">Review pending AI responses</p>
                </div>
                <div className="text-sm font-medium text-neutral-500 bg-white px-3 py-1 rounded-full border border-neutral-200">
                    {approvals.length} Pending
                </div>
            </div>

            {approvals.length === 0 ? (
                <div className="bg-white p-12 text-center rounded-lg border border-neutral-200 flex flex-col items-center justify-center min-h-[300px]">
                    <div className="bg-green-50 text-green-600 rounded-full p-4 mb-4">
                        <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-medium text-neutral-900 mb-1">All caught up!</h3>
                    <p className="text-neutral-500">No actions need your approval right now.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {approvals.map((run) => (
                        <ApprovalCard
                            key={run.id}
                            run={run}
                            onApprove={handleApprove}
                            onReject={handleReject}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
