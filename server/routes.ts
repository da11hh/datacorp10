import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { checkCompliance, reprocessCheck } from "./lib/datacorpCompliance";
import { validateCPF, normalizeCPF } from "./lib/crypto";
import { isBigdatacorpConfigured } from "./lib/bigdatacorpClient";
import { getSupabaseMaster, isSupabaseMasterConfigured } from "./lib/supabaseMaster";
import { z } from "zod";

const DEMO_TENANT_ID = "00000000-0000-0000-0000-000000000001";

const checkCpfSchema = z.object({
  cpf: z.string().min(11).max(14),
  tenantId: z.string().optional(),
  leadId: z.string().optional(),
  submissionId: z.string().optional(),
});

function convertSupabaseCheckToCamelCase(check: any) {
  return {
    id: check.id,
    cpfHash: check.cpf_hash,
    cpfEncrypted: check.cpf_encrypted,
    tenantId: check.tenant_id,
    leadId: check.lead_id,
    submissionId: check.submission_id,
    status: check.status,
    riskScore: check.risk_score,
    payload: check.payload,
    consultedAt: check.consulted_at,
    expiresAt: check.expires_at,
    source: check.source,
    apiCost: check.api_cost,
    createdBy: check.created_by,
    createdAt: check.created_at,
    updatedAt: check.updated_at,
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/compliance/check", async (req: Request, res: Response) => {
    try {
      const { cpf, tenantId, leadId, submissionId } = checkCpfSchema.parse(req.body);

      const normalizedCpf = normalizeCPF(cpf);
      
      if (!validateCPF(normalizedCpf)) {
        return res.status(400).json({
          error: "CPF inválido. Verifique os dígitos verificadores.",
        });
      }

      if (!isBigdatacorpConfigured()) {
        return res.status(503).json({
          error: "API Bigdatacorp não configurada. Configure TOKEN_ID nas secrets.",
        });
      }

      const result = await checkCompliance(normalizedCpf, {
        tenantId: tenantId || DEMO_TENANT_ID,
        leadId,
        submissionId,
      });

      return res.json(result);
    } catch (error) {
      console.error("Erro ao consultar CPF:", error);
      return res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao processar consulta",
      });
    }
  });

  app.get("/api/compliance/stats", async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || DEMO_TENANT_ID;
      
      let stats;
      if (isSupabaseMasterConfigured()) {
        const supabase = getSupabaseMaster();
        const { data: checks, error } = await supabase
          .from('datacorp_checks')
          .select('*')
          .eq('tenant_id', tenantId);
        
        if (error) {
          console.error("Erro ao buscar stats do Supabase:", error);
          return res.status(500).json({ error: "Erro ao buscar estatísticas" });
        }
        
        const totalChecks = checks?.length || 0;
        const approved = checks?.filter((c: any) => c.status === 'approved').length || 0;
        const rejected = checks?.filter((c: any) => c.status === 'rejected').length || 0;
        const manualReview = checks?.filter((c: any) => c.status === 'manual_review').length || 0;
        const errorCount = checks?.filter((c: any) => c.status === 'error').length || 0;
        const cacheSavings = totalChecks * 0.05;
        
        stats = {
          totalChecks,
          cacheSavings,
          avgResponseTime: 250,
          statusDistribution: {
            approved,
            rejected,
            manual_review: manualReview,
            error: errorCount,
          },
        };
      } else {
        stats = await storage.getComplianceStats(tenantId);
      }
      
      return res.json(stats);
    } catch (error) {
      console.error("Erro ao buscar estatísticas:", error);
      return res.status(500).json({
        error: "Erro ao buscar estatísticas",
      });
    }
  });

  app.get("/api/compliance/recent", async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || DEMO_TENANT_ID;
      const limit = parseInt(req.query.limit as string) || 10;
      
      let checks;
      if (isSupabaseMasterConfigured()) {
        const supabase = getSupabaseMaster();
        const { data, error } = await supabase
          .from('datacorp_checks')
          .select('*')
          .eq('tenant_id', tenantId)
          .order('consulted_at', { ascending: false })
          .limit(limit);
        
        if (error) {
          console.error("Erro ao buscar do Supabase:", error);
          return res.status(500).json({ error: "Erro ao buscar consultas recentes" });
        }
        checks = data?.map(convertSupabaseCheckToCamelCase) || [];
      } else {
        checks = await storage.getChecksByTenant(tenantId, limit);
      }
      
      return res.json(checks);
    } catch (error) {
      console.error("Erro ao buscar consultas recentes:", error);
      return res.status(500).json({
        error: "Erro ao buscar consultas recentes",
      });
    }
  });

  app.get("/api/compliance/history", async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || DEMO_TENANT_ID;
      const limit = parseInt(req.query.limit as string) || 50;
      
      let checks;
      if (isSupabaseMasterConfigured()) {
        const supabase = getSupabaseMaster();
        const { data, error } = await supabase
          .from('datacorp_checks')
          .select('*')
          .eq('tenant_id', tenantId)
          .order('consulted_at', { ascending: false })
          .limit(limit);
        
        if (error) {
          console.error("Erro ao buscar histórico do Supabase:", error);
          return res.status(500).json({ error: "Erro ao buscar histórico" });
        }
        checks = data?.map(convertSupabaseCheckToCamelCase) || [];
      } else {
        checks = await storage.getChecksByTenant(tenantId, limit);
      }
      
      return res.json(checks);
    } catch (error) {
      console.error("Erro ao buscar histórico:", error);
      return res.status(500).json({
        error: "Erro ao buscar histórico",
      });
    }
  });

  app.get("/api/compliance/check/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      let check;
      if (isSupabaseMasterConfigured()) {
        const supabase = getSupabaseMaster();
        const { data, error } = await supabase
          .from('datacorp_checks')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) {
          if (error.code === 'PGRST116') {
            return res.status(404).json({ error: "Consulta não encontrada" });
          }
          console.error("Erro ao buscar do Supabase:", error);
          return res.status(500).json({ error: "Erro ao buscar consulta" });
        }
        check = convertSupabaseCheckToCamelCase(data);
      } else {
        check = await storage.getCheckById(id);
      }
      
      if (!check) {
        return res.status(404).json({ error: "Consulta não encontrada" });
      }

      return res.json(check);
    } catch (error) {
      console.error("Erro ao buscar consulta:", error);
      return res.status(500).json({
        error: "Erro ao buscar consulta",
      });
    }
  });

  app.post("/api/compliance/reprocess/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenantId = (req.body.tenantId as string) || DEMO_TENANT_ID;
      
      const result = await reprocessCheck(id, tenantId);
      return res.json(result);
    } catch (error) {
      console.error("Erro ao reprocessar consulta:", error);
      return res.status(500).json({
        error: error instanceof Error ? error.message : "Erro ao reprocessar consulta",
      });
    }
  });

  app.get("/api/tenants", async (_req: Request, res: Response) => {
    try {
      const tenants = await storage.getAllTenants();
      return res.json(tenants);
    } catch (error) {
      console.error("Erro ao buscar tenants:", error);
      return res.status(500).json({
        error: "Erro ao buscar tenants",
      });
    }
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      bigdatacorpConfigured: isBigdatacorpConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  const httpServer = createServer(app);

  return httpServer;
}
