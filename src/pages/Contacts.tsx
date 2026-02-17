import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Contact, Interaction } from '../types';
import { ChevronDown, ChevronUp, Mail, MessageSquare, Phone, User as UserIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

export default function Contacts() {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedContactId, setExpandedContactId] = useState<string | null>(null);
    const [interactions, setInteractions] = useState<{ [key: string]: Interaction[] }>({});
    const [loadingInteractions, setLoadingInteractions] = useState<string | null>(null);

    useEffect(() => {
        fetchContacts();
    }, []);

    const fetchContacts = async () => {
        try {
            const { data, error } = await supabase
                .from('contacts')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setContacts(data as Contact[] || []);
        } catch (error) {
            console.error('Error fetching contacts:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = async (contactId: string) => {
        if (expandedContactId === contactId) {
            setExpandedContactId(null);
            return;
        }

        setExpandedContactId(contactId);

        if (!interactions[contactId]) {
            setLoadingInteractions(contactId);
            try {
                const { data, error } = await supabase
                    .from('interactions')
                    .select('*')
                    .eq('contact_id', contactId)
                    .order('created_at', { ascending: false });

                if (error) throw error;
                setInteractions(prev => ({ ...prev, [contactId]: data as Interaction[] }));
            } catch (error) {
                console.error('Error fetching interactions:', error);
            } finally {
                setLoadingInteractions(null);
            }
        }
    };

    const getStageBadgeColor = (stage: string) => {
        switch (stage) {
            case 'new_enquiry': return 'bg-blue-100 text-blue-800';
            case 'contacted': return 'bg-purple-100 text-purple-800';
            case 'tour_scheduled': return 'bg-yellow-100 text-yellow-800';
            case 'tour_completed': return 'bg-orange-100 text-orange-800';
            case 'offered': return 'bg-green-100 text-green-800';
            case 'enrolled': return 'bg-green-800 text-white';
            case 'waitlisted': return 'bg-neutral-100 text-neutral-800';
            case 'lost': return 'bg-red-100 text-red-800';
            default: return 'bg-neutral-100 text-neutral-800';
        }
    };

    const formatStage = (stage: string) => {
        return stage.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-neutral-400">
                <div className="animate-pulse">Loading contacts...</div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-neutral-900">Contacts</h2>
                <p className="text-neutral-500">Manage enquiries and families</p>
            </div>

            <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden shadow-sm">
                <table className="min-w-full divide-y divide-neutral-200">
                    <thead className="bg-neutral-50">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                                Name
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                                Child
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                                Stage
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                                Source
                            </th>
                            <th scope="col" className="w-10"></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-neutral-200">
                        {contacts.map((contact) => (
                            <>
                                <tr
                                    key={contact.id}
                                    onClick={() => toggleExpand(contact.id)}
                                    className={cn(
                                        "hover:bg-neutral-50 cursor-pointer transition-colors",
                                        expandedContactId === contact.id ? "bg-neutral-50" : ""
                                    )}
                                >
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0 h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                                                {contact.first_name[0]}{contact.last_name?.[0]}
                                            </div>
                                            <div className="ml-4">
                                                <div className="text-sm font-medium text-neutral-900">{contact.first_name} {contact.last_name}</div>
                                                <div className="text-sm text-neutral-500">{contact.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-neutral-900">{contact.child_name}</div>
                                        <div className="text-xs text-neutral-500">
                                            {contact.child_dob ? new Date().getFullYear() - new Date(contact.child_dob).getFullYear() + ' years old' : 'Age unknown'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={cn("px-2 inline-flex text-xs leading-5 font-semibold rounded-full", getStageBadgeColor(contact.stage))}>
                                            {formatStage(contact.stage)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-500">
                                        <span className="capitalize">{contact.source.replace('_', ' ')}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        {expandedContactId === contact.id ? (
                                            <ChevronUp className="w-5 h-5 text-neutral-400" />
                                        ) : (
                                            <ChevronDown className="w-5 h-5 text-neutral-400" />
                                        )}
                                    </td>
                                </tr>

                                {/* Expanded Details */}
                                {expandedContactId === contact.id && (
                                    <tr>
                                        <td colSpan={5} className="bg-neutral-50 px-6 py-4 border-b border-neutral-200">
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                                {/* Details Column */}
                                                <div className="space-y-4">
                                                    <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Contact Details</h4>
                                                    <div className="space-y-2 text-sm">
                                                        <div className="flex items-center gap-2 text-neutral-700">
                                                            <UserIcon className="w-4 h-4 text-neutral-400" />
                                                            {contact.first_name} {contact.last_name}
                                                        </div>
                                                        <div className="flex items-center gap-2 text-neutral-700">
                                                            <Mail className="w-4 h-4 text-neutral-400" />
                                                            <a href={`mailto:${contact.email}`} className="text-primary hover:underline">{contact.email}</a>
                                                        </div>
                                                        {contact.phone && (
                                                            <div className="flex items-center gap-2 text-neutral-700">
                                                                <Phone className="w-4 h-4 text-neutral-400" />
                                                                {contact.phone}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wide pt-4">Enquiry Info</h4>
                                                    <div className="space-y-2 text-sm text-neutral-700">
                                                        <p><span className="text-neutral-500">Desired Start:</span> {contact.desired_start_date || 'Not specified'}</p>
                                                        <p><span className="text-neutral-500">Days:</span> {contact.days_required?.join(', ') || 'Any'}</p>
                                                    </div>
                                                </div>

                                                {/* Interactions Column */}
                                                <div className="md:col-span-2 space-y-4">
                                                    <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Interaction History</h4>

                                                    {loadingInteractions === contact.id ? (
                                                        <div className="text-sm text-neutral-500 animate-pulse">Loading history...</div>
                                                    ) : (
                                                        <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                                                            {(interactions[contact.id] || []).length === 0 ? (
                                                                <div className="text-sm text-neutral-500 italic">No interactions recorded.</div>
                                                            ) : (
                                                                interactions[contact.id]?.map((interaction) => (
                                                                    <div key={interaction.id} className="flex gap-3 text-sm">
                                                                        <div className={cn(
                                                                            "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5",
                                                                            interaction.direction === 'inbound' ? "bg-neutral-200 text-neutral-600" : "bg-primary/10 text-primary"
                                                                        )}>
                                                                            <MessageSquare className="w-4 h-4" />
                                                                        </div>
                                                                        <div className="flex-1 space-y-1">
                                                                            <div className="flex items-center justify-between">
                                                                                <span className="font-medium text-neutral-900">
                                                                                    {interaction.direction === 'inbound' ? 'Inbound message' : 'Outbound reply'}
                                                                                    {interaction.channel === 'form' && ' via Form'}
                                                                                    {interaction.channel === 'email' && ' via Email'}
                                                                                </span>
                                                                                <span className="text-xs text-neutral-400">
                                                                                    {new Date(interaction.created_at).toLocaleDateString()} {new Date(interaction.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                                </span>
                                                                            </div>
                                                                            <div className="bg-white border border-neutral-200 rounded-md p-3 text-neutral-700 shadow-sm">
                                                                                {interaction.subject && (
                                                                                    <div className="font-medium mb-1 border-b border-neutral-100 pb-1">{interaction.subject}</div>
                                                                                )}
                                                                                <p className="whitespace-pre-wrap">{interaction.body}</p>
                                                                                {interaction.is_ai_generated && (
                                                                                    <div className="mt-2 text-xs font-medium text-primary flex items-center gap-1">
                                                                                        ✨ AI Generated
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </>
                        ))}
                    </tbody>
                </table>

                {contacts.length === 0 && (
                    <div className="p-12 text-center text-neutral-500">
                        No contacts found.
                    </div>
                )}
            </div>
        </div>
    );
}
