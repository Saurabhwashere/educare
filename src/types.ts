export interface Contact {
    id: string;
    first_name: string;
    last_name: string | null;
    email: string;
    phone: string | null;
    child_name: string;
    child_dob: string | null;
    desired_start_date: string | null;
    days_required: string[] | null;
    source: string;
    stage: string;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

export interface Interaction {
    id: string;
    contact_id: string;
    direction: 'inbound' | 'outbound';
    channel: 'form' | 'email' | 'manual';
    subject: string | null;
    body: string;
    is_ai_generated: boolean;
    ai_run_id: string | null;
    created_at: string;
}

export interface AiRun {
    id: string;
    contact_id: string;
    trigger_type: 'enquiry_form' | 'manual';
    context_snapshot: any;
    llm_response_raw: string | null;
    decision: {
        action: string;
        reasoning: string;
        stage_update?: string;
        draft?: {
            subject: string;
            body: string;
        };
    } | null;
    confidence: number | null;
    llm_model: string | null;
    status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
    final_draft: {
        subject: string;
        body: string;
    } | null;
    executed_at: string | null;
    error: string | null;
    created_at: string;

    // Joined fields
    contacts?: Contact;
}
