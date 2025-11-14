import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { log } from '../vite';

const SUPABASE_MASTER_URL = process.env.SUPABASE_MASTER_URL;
const SUPABASE_MASTER_SERVICE_ROLE_KEY = process.env.SUPABASE_MASTER_SERVICE_ROLE_KEY;

let supabaseMasterClient: SupabaseClient | null = null;

export function getSupabaseMaster(): SupabaseClient {
  if (supabaseMasterClient) {
    return supabaseMasterClient;
  }

  if (!SUPABASE_MASTER_URL || !SUPABASE_MASTER_SERVICE_ROLE_KEY) {
    log('⚠️  Supabase MESTRE não configurado. Configure SUPABASE_MASTER_URL e SUPABASE_MASTER_SERVICE_ROLE_KEY nas secrets.');
    throw new Error(
      'Supabase MESTRE não configurado. Para produção multi-tenant, você precisa configurar um Supabase separado para cache centralizado.'
    );
  }

  supabaseMasterClient = createClient(
    SUPABASE_MASTER_URL,
    SUPABASE_MASTER_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );

  log('✅ Supabase MESTRE conectado');
  return supabaseMasterClient;
}

export function isSupabaseMasterConfigured(): boolean {
  return !!SUPABASE_MASTER_URL && !!SUPABASE_MASTER_SERVICE_ROLE_KEY;
}

export interface DatacorpCheck {
  id: string;
  cpf_hash: string;
  cpf_encrypted: string;
  tenant_id: string;
  lead_id?: string;
  submission_id?: string;
  status: 'approved' | 'rejected' | 'manual_review' | 'error' | 'pending';
  risk_score: number;
  payload: any;
  consulted_at: string;
  expires_at: string;
  source: string;
  api_cost: number;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface ComplianceAuditLog {
  id: string;
  check_id: string;
  tenant_id: string;
  action: 'view' | 'check' | 'reprocess' | 'export' | 'delete';
  user_id?: string;
  ip_address?: string;
  user_agent?: string;
  timestamp: string;
}

export interface TenantRegistry {
  tenant_id: string;
  tenant_slug: string;
  company_name: string;
  is_active: boolean;
  created_at: string;
}
