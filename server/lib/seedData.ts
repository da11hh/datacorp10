import { db } from "../db";
import { tenantsRegistry } from "@shared/schema";
import { eq } from "drizzle-orm";
import { getSupabaseMaster, isSupabaseMasterConfigured } from "./supabaseMaster";

export const DEMO_TENANT_ID = "00000000-0000-0000-0000-000000000001";

async function seedTenantInSupabaseMaster() {
  try {
    const supabase = getSupabaseMaster();
    
    const { data: existing, error: selectError } = await supabase
      .from('tenants_registry')
      .select('*')
      .eq('id', DEMO_TENANT_ID)
      .single();

    if (existing) {
      console.log("✓ Demo tenant already exists in Supabase MESTRE");
      return existing;
    }

    const { data, error } = await supabase
      .from('tenants_registry')
      .insert({
        id: DEMO_TENANT_ID,
        slug: 'demo-tenant',
        company_name: 'Demo Company (Desenvolvimento)',
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '42501') {
        console.log("⚠️  RLS bloqueando criação de tenant. Execute o SQL de correção RLS no Supabase primeiro.");
        console.log("⚠️  Arquivo: CORRIGIR_RLS_FINAL_CORRETO.sql");
      } else {
        console.error("Erro ao criar tenant no Supabase MESTRE:", error);
      }
      return null;
    }

    console.log("✓ Demo tenant criado no Supabase MESTRE");
    return data;
  } catch (error) {
    console.error("Exceção ao criar tenant no Supabase MESTRE:", error);
    return null;
  }
}

export async function seedDemoTenant() {
  try {
    // Registrar no Supabase Master se configurado
    if (isSupabaseMasterConfigured()) {
      console.log("🔗 Conectando ao Supabase MESTRE...");
      await seedTenantInSupabaseMaster();
    }

    // Também registrar no banco local (para desenvolvimento)
    const existing = await db
      .select()
      .from(tenantsRegistry)
      .where(eq(tenantsRegistry.id, DEMO_TENANT_ID))
      .limit(1);

    if (existing.length > 0) {
      console.log("✓ Demo tenant already exists");
      return existing[0];
    }

    const result = await db
      .insert(tenantsRegistry)
      .values({
        id: DEMO_TENANT_ID,
        slug: "demo",
        companyName: "Demo Corporation",
        isActive: true,
      })
      .returning();

    console.log("✓ Demo tenant created successfully");
    return result[0];
  } catch (error) {
    console.error("Error seeding demo tenant:", error);
    throw error;
  }
}
