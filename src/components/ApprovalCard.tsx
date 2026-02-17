import { useState } from 'react';
import type { AiRun } from '../types';
import { ChevronDown, ChevronUp, Check, Clock, Edit2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

interface ApprovalCardProps {
    run: AiRun;
    onApprove: (id: string, finalDraft: { subject: string; body: string }) => Promise<void>;
    onReject: (id: string) => Promise<void>;
}

export default function ApprovalCard({ run, onApprove, onReject }: ApprovalCardProps) {
    const [expanded, setExpanded] = useState(false);
    const [editedBody, setEditedBody] = useState(run.decision?.draft?.body || '');
    const [processing, setProcessing] = useState(false);

    // Fallback for null decision (shouldn't happen in pending state if valid)
    if (!run.decision || !run.decision.draft) return null;

    const confidence = (run.confidence || 0) * 100;
    let confidenceColor = 'text-red-600 bg-red-50 ring-red-500/10';
    if (confidence >= 90) confidenceColor = 'text-green-700 bg-green-50 ring-green-600/20';
    else if (confidence >= 75) confidenceColor = 'text-amber-700 bg-amber-50 ring-amber-600/20';

    const timeAgo = (date: string) => {
        const diff = new Date().getTime() - new Date(date).getTime();
        const minutes = Math.floor(diff / 60000);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        return `${Math.floor(hours / 24)}d ago`;
    };

    const handleApprove = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setProcessing(true);
        try {
            await onApprove(run.id, {
                subject: run.decision?.draft?.subject || '',
                body: editedBody,
            });
        } finally {
            setProcessing(false);
        }
    };

    const handleReject = async (e: React.MouseEvent) => {
        e.stopPropagation();
        setProcessing(true);
        try {
            await onReject(run.id);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div
            onClick={() => setExpanded(!expanded)}
            className={cn(
                "bg-white border rounded-lg transition-all duration-200 cursor-pointer hover:shadow-md",
                expanded ? "border-primary ring-1 ring-primary shadow-lg" : "border-neutral-200"
            )}
        >
            {/* Header (Always Visible) */}
            <div className="p-4 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-neutral-900 truncate">
                            {run.contacts?.first_name} {run.contacts?.last_name}
                        </h3>
                        <span className="text-neutral-400 text-sm">•</span>
                        <span className="text-sm text-neutral-600">
                            Child: {run.contacts?.child_name}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="font-medium text-neutral-700">
                            {run.decision.action === 'send_email' ? 'Send Email' : 'Action Required'}
                        </span>
                        {!expanded && (
                            <span className="text-neutral-400 truncate max-w-[300px]">
                                - {run.decision.draft.body.substring(0, 80).replace(/\n/g, ' ')}...
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0">
                    <div className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset", confidenceColor)}>
                        {Math.round(confidence)}%
                    </div>
                    <div className="flex items-center text-xs text-neutral-400 gap-1">
                        <Clock className="w-3 h-3" />
                        {timeAgo(run.created_at)}
                    </div>
                    {expanded ? <ChevronUp className="w-5 h-5 text-neutral-400" /> : <ChevronDown className="w-5 h-5 text-neutral-400" />}
                </div>
            </div>

            {/* Expanded Content */}
            {expanded && (
                <div className="px-4 pb-4 border-t border-neutral-100 mt-2 pt-4 cursor-default" onClick={(e) => e.stopPropagation()}>
                    {/* AI Reasoning */}
                    <div className="bg-neutral-50 border-l-4 border-primary/40 p-3 rounded-r-md mb-4">
                        <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1 flex items-center gap-1">
                            AI Reasoning
                        </h4>
                        <p className="text-sm text-neutral-700 leading-relaxed">
                            {run.decision.reasoning}
                        </p>
                    </div>

                    {/* Draft Editor */}
                    <div className="space-y-3 mb-4">
                        <div>
                            <label className="block text-xs font-medium text-neutral-500 mb-1">Subject</label>
                            <div className="text-sm font-medium text-neutral-900 px-3 py-2 bg-neutral-50 rounded border border-neutral-200">
                                {run.decision.draft.subject}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-neutral-500 mb-1 flex items-center justify-between">
                                <span>Email Body</span>
                                <span className="flex items-center gap-1 text-primary text-xs"><Edit2 className="w-3 h-3" /> Editable</span>
                            </label>
                            <textarea
                                value={editedBody}
                                onChange={(e) => setEditedBody(e.target.value)}
                                className="w-full h-48 p-3 text-sm text-neutral-800 border border-neutral-200 rounded-md focus:ring-2 focus:ring-primary focus:border-transparent font-sans leading-relaxed resize-none"
                            />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                            onClick={handleReject}
                            disabled={processing}
                            className="px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-200 rounded-md hover:bg-neutral-50 hover:text-neutral-900 transition-colors disabled:opacity-50"
                        >
                            {processing ? 'Processing...' : 'Reject'}
                        </button>
                        <button
                            onClick={handleApprove}
                            disabled={processing}
                            className="px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary-hover rounded-md shadow-sm transition-all transform active:scale-95 flex items-center gap-2 disabled:opacity-50"
                        >
                            <Check className="w-4 h-4" />
                            {processing ? 'Sending...' : 'Approve & Send'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
