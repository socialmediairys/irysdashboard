export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      agenda_itens: {
        Row: {
          cliente_id: string | null
          concluido: boolean
          created_at: string
          data_hora: string
          descricao: string | null
          duracao_min: number | null
          id: string
          org_id: string | null
          prioridade: string | null
          responsavel_id: string | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          concluido?: boolean
          created_at?: string
          data_hora: string
          descricao?: string | null
          duracao_min?: number | null
          id?: string
          org_id?: string | null
          prioridade?: string | null
          responsavel_id?: string | null
          titulo: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string | null
          concluido?: boolean
          created_at?: string
          data_hora?: string
          descricao?: string | null
          duracao_min?: number | null
          id?: string
          org_id?: string | null
          prioridade?: string | null
          responsavel_id?: string | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_itens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_itens_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_logs: {
        Row: {
          acao: string
          cliente_id: string | null
          created_at: string
          erro: string | null
          id: string
          input_tokens: number | null
          modelo: string
          modulo: string
          org_id: string
          output_tokens: number | null
          sucesso: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          cliente_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          input_tokens?: number | null
          modelo: string
          modulo: string
          org_id?: string
          output_tokens?: number | null
          sucesso: boolean
          user_id?: string
        }
        Update: {
          acao?: string
          cliente_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          input_tokens?: number | null
          modelo?: string
          modulo?: string
          org_id?: string
          output_tokens?: number | null
          sucesso?: boolean
          user_id?: string
        }
        Relationships: []
      }
      arquivos: {
        Row: {
          bucket: string
          cliente_id: string | null
          contexto: Database["public"]["Enums"]["arquivo_contexto"]
          created_at: string
          descricao: string | null
          duracao_segundos: number | null
          id: string
          nome_original: string
          nome_storage: string
          ordem: number
          org_id: string
          tamanho_bytes: number | null
          tarefa_id: string | null
          tipo_arquivo: Database["public"]["Enums"]["arquivo_tipo"]
          titulo: string | null
          updated_at: string
          uploader_id: string | null
          url_publica: string | null
          visivel_cliente: boolean
        }
        ComputedFields: never
        Insert: {
          bucket: string
          cliente_id?: string | null
          contexto?: Database["public"]["Enums"]["arquivo_contexto"]
          created_at?: string
          descricao?: string | null
          duracao_segundos?: number | null
          id?: string
          nome_original: string
          nome_storage: string
          ordem?: number
          org_id?: string
          tamanho_bytes?: number | null
          tarefa_id?: string | null
          tipo_arquivo?: Database["public"]["Enums"]["arquivo_tipo"]
          titulo?: string | null
          updated_at?: string
          uploader_id?: string | null
          url_publica?: string | null
          visivel_cliente?: boolean
        }
        Update: {
          bucket?: string
          cliente_id?: string | null
          contexto?: Database["public"]["Enums"]["arquivo_contexto"]
          created_at?: string
          descricao?: string | null
          duracao_segundos?: number | null
          id?: string
          nome_original?: string
          nome_storage?: string
          ordem?: number
          org_id?: string
          tamanho_bytes?: number | null
          tarefa_id?: string | null
          tipo_arquivo?: Database["public"]["Enums"]["arquivo_tipo"]
          titulo?: string | null
          updated_at?: string
          uploader_id?: string | null
          url_publica?: string | null
          visivel_cliente?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "arquivos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_reminder_attempts: {
        Row: {
          amount: number
          cliente_id: string
          created_at: string
          entry_id: string
          error_message: string | null
          id: string
          meta_message_id: string | null
          org_id: string
          run_date: string
          stage: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          cliente_id: string
          created_at?: string
          entry_id: string
          error_message?: string | null
          id?: string
          meta_message_id?: string | null
          org_id: string
          run_date: string
          stage: number
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          cliente_id?: string
          created_at?: string
          entry_id?: string
          error_message?: string | null
          id?: string
          meta_message_id?: string | null
          org_id?: string
          run_date?: string
          stage?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_reminder_attempts_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_reminder_attempts_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entradas_financeiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_reminder_attempts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_reminder_contacts: {
        Row: {
          authorized: boolean
          cliente_id: string
          consent_evidence: string | null
          consent_recorded_at: string | null
          org_id: string
          paused: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authorized?: boolean
          cliente_id: string
          consent_evidence?: string | null
          consent_recorded_at?: string | null
          org_id: string
          paused?: boolean
          updated_at?: string
        }
        Update: {
          authorized?: boolean
          cliente_id?: string
          consent_evidence?: string | null
          consent_recorded_at?: string | null
          org_id?: string
          paused?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_reminder_contacts_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_reminder_contacts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_reminder_settings: {
        Row: {
          enabled: boolean
          org_id: string
          send_after: boolean
          send_before: boolean
          send_due: boolean
          template_language: string
          template_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          org_id: string
          send_after?: boolean
          send_before?: boolean
          send_due?: boolean
          template_language?: string
          template_name?: string | null
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          org_id?: string
          send_after?: boolean
          send_before?: boolean
          send_due?: boolean
          template_language?: string
          template_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_reminder_settings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      calendario_estrategico_itens: {
        Row: {
          argumento_id: string | null
          canal: string | null
          cliente_id: string
          created_at: string
          cta: string | null
          data: string
          formato: string | null
          id: string
          jornada: string | null
          mensagem_id: string | null
          objetivo: string | null
          org_id: string
          pilar_id: string | null
          tema_id: string | null
          titulo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          argumento_id?: string | null
          canal?: string | null
          cliente_id: string
          created_at?: string
          cta?: string | null
          data: string
          formato?: string | null
          id?: string
          jornada?: string | null
          mensagem_id?: string | null
          objetivo?: string | null
          org_id?: string
          pilar_id?: string | null
          tema_id?: string | null
          titulo?: string | null
          updated_at?: string
        }
        Update: {
          argumento_id?: string | null
          canal?: string | null
          cliente_id?: string
          created_at?: string
          cta?: string | null
          data?: string
          formato?: string | null
          id?: string
          jornada?: string | null
          mensagem_id?: string | null
          objetivo?: string | null
          org_id?: string
          pilar_id?: string | null
          tema_id?: string | null
          titulo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendario_estrategico_itens_argumento_id_fkey"
            columns: ["argumento_id"]
            isOneToOne: false
            referencedRelation: "editorial_argumentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendario_estrategico_itens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendario_estrategico_itens_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "editorial_mensagens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendario_estrategico_itens_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendario_estrategico_itens_pilar_id_fkey"
            columns: ["pilar_id"]
            isOneToOne: false
            referencedRelation: "editorial_pilares"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendario_estrategico_itens_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "editorial_temas"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          auth_user_id: string | null
          created_at: string
          data_inicio_contrato: string | null
          data_vencimento_contrato: string | null
          email: string | null
          forma_pagamento: Database["public"]["Enums"]["forma_pagamento"] | null
          id: string
          init: string | null
          link_contrato_assinado: string | null
          nome: string
          org_id: string | null
          plano_atual: Database["public"]["Enums"]["plano_atual"] | null
          plano_label: string | null
          slug: string
          status_cadastro: string
          status_contrato: Database["public"]["Enums"]["status_contrato"]
          telefone: string | null
          updated_at: string
          valor_mensal: number | null
          versao_contrato: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          data_inicio_contrato?: string | null
          data_vencimento_contrato?: string | null
          email?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          id?: string
          init?: string | null
          link_contrato_assinado?: string | null
          nome: string
          org_id?: string | null
          plano_atual?: Database["public"]["Enums"]["plano_atual"] | null
          plano_label?: string | null
          slug?: string
          status_cadastro?: string
          status_contrato?: Database["public"]["Enums"]["status_contrato"]
          telefone?: string | null
          updated_at?: string
          valor_mensal?: number | null
          versao_contrato?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          data_inicio_contrato?: string | null
          data_vencimento_contrato?: string | null
          email?: string | null
          forma_pagamento?:
            | Database["public"]["Enums"]["forma_pagamento"]
            | null
          id?: string
          init?: string | null
          link_contrato_assinado?: string | null
          nome?: string
          org_id?: string | null
          plano_atual?: Database["public"]["Enums"]["plano_atual"] | null
          plano_label?: string | null
          slug?: string
          status_cadastro?: string
          status_contrato?: Database["public"]["Enums"]["status_contrato"]
          telefone?: string | null
          updated_at?: string
          valor_mensal?: number | null
          versao_contrato?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_fixas: {
        Row: {
          ativo: boolean
          categoria: string | null
          cliente_id: string | null
          created_at: string
          data_fim: string | null
          data_inicio: string
          descricao: string
          dia_vencimento: number
          frequencia: string
          id: string
          org_id: string
          tipo: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio: string
          descricao: string
          dia_vencimento: number
          frequencia?: string
          id?: string
          org_id?: string
          tipo: string
          updated_at?: string
          valor: number
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          cliente_id?: string | null
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          descricao?: string
          dia_vencimento?: number
          frequencia?: string
          id?: string
          org_id?: string
          tipo?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "contas_fixas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_fixas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudo_comentarios: {
        Row: {
          alvo: string
          autor_id: string | null
          cliente_id: string
          conteudo_id: string
          created_at: string
          id: string
          org_id: string
          texto: string
          tipo: string
          versao_id: string | null
        }
        ComputedFields: never
        Insert: {
          alvo?: string
          autor_id?: string | null
          cliente_id: string
          conteudo_id: string
          created_at?: string
          id?: string
          org_id: string
          texto: string
          tipo?: string
          versao_id?: string | null
        }
        Update: {
          alvo?: string
          autor_id?: string | null
          cliente_id?: string
          conteudo_id?: string
          created_at?: string
          id?: string
          org_id?: string
          texto?: string
          tipo?: string
          versao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_comentarios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_comentarios_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_comentarios_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_comentarios_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "conteudo_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudo_eventos: {
        Row: {
          autor_id: string | null
          conteudo_id: string
          created_at: string
          de: string | null
          detalhe: string | null
          id: string
          org_id: string
          para: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          conteudo_id: string
          created_at?: string
          de?: string | null
          detalhe?: string | null
          id?: string
          org_id: string
          para?: string | null
          tipo: string
        }
        Update: {
          autor_id?: string | null
          conteudo_id?: string
          created_at?: string
          de?: string | null
          detalhe?: string | null
          id?: string
          org_id?: string
          para?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_eventos_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_eventos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudo_ideia_versoes: {
        Row: {
          avaliada_em: string | null
          avaliada_por: string | null
          cliente_id: string
          comentario: string | null
          conteudo_id: string
          desenvolvimento: string | null
          enviada_em: string
          enviada_por: string | null
          envio_chave: string | null
          formato: string | null
          id: string
          numero: number
          org_id: string | null
          retirada_acao: string | null
          retirada_em: string | null
          retirada_por: string | null
          status: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          avaliada_em?: string | null
          avaliada_por?: string | null
          cliente_id: string
          comentario?: string | null
          conteudo_id: string
          desenvolvimento?: string | null
          enviada_em?: string
          enviada_por?: string | null
          envio_chave?: string | null
          formato?: string | null
          id?: string
          numero: number
          org_id?: string | null
          retirada_acao?: string | null
          retirada_em?: string | null
          retirada_por?: string | null
          status?: string
          titulo?: string
        }
        Update: {
          avaliada_em?: string | null
          avaliada_por?: string | null
          cliente_id?: string
          comentario?: string | null
          conteudo_id?: string
          desenvolvimento?: string | null
          enviada_em?: string
          enviada_por?: string | null
          envio_chave?: string | null
          formato?: string | null
          id?: string
          numero?: number
          org_id?: string | null
          retirada_acao?: string | null
          retirada_em?: string | null
          retirada_por?: string | null
          status?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_ideia_versoes_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudo_midias: {
        Row: {
          bucket: string
          conteudo_id: string
          created_at: string
          id: string
          mime: string | null
          nome_original: string | null
          ordem: number
          org_id: string
          storage_path: string
          tamanho_bytes: number | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          bucket?: string
          conteudo_id: string
          created_at?: string
          id?: string
          mime?: string | null
          nome_original?: string | null
          ordem?: number
          org_id: string
          storage_path: string
          tamanho_bytes?: number | null
          tipo: string
        }
        Update: {
          bucket?: string
          conteudo_id?: string
          created_at?: string
          id?: string
          mime?: string | null
          nome_original?: string | null
          ordem?: number
          org_id?: string
          storage_path?: string
          tamanho_bytes?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_midias_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_midias_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudo_versoes: {
        Row: {
          conteudo_id: string
          created_at: string
          enviada_em: string
          enviada_por: string | null
          formato: string | null
          hashtags: string | null
          id: string
          legenda: string | null
          midias: NonNullable<Json>
          numero: number
          org_id: string
          recebida_em: string | null
          recebida_por: string | null
          retirada_acao: string | null
          retirada_em: string | null
          retirada_por: string | null
          status: string
          status_arte: string
          status_legenda: string
          titulo: string | null
        }
        ComputedFields: never
        Insert: {
          conteudo_id: string
          created_at?: string
          enviada_em?: string
          enviada_por?: string | null
          formato?: string | null
          hashtags?: string | null
          id?: string
          legenda?: string | null
          midias?: NonNullable<Json>
          numero: number
          org_id: string
          recebida_em?: string | null
          recebida_por?: string | null
          retirada_acao?: string | null
          retirada_em?: string | null
          retirada_por?: string | null
          status?: string
          status_arte?: string
          status_legenda?: string
          titulo?: string | null
        }
        Update: {
          conteudo_id?: string
          created_at?: string
          enviada_em?: string
          enviada_por?: string | null
          formato?: string | null
          hashtags?: string | null
          id?: string
          legenda?: string | null
          midias?: NonNullable<Json>
          numero?: number
          org_id?: string
          recebida_em?: string | null
          recebida_por?: string | null
          retirada_acao?: string | null
          retirada_em?: string | null
          retirada_por?: string | null
          status?: string
          status_arte?: string
          status_legenda?: string
          titulo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conteudo_versoes_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudo_versoes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudos: {
        Row: {
          argumento_id: string | null
          calendario_item_id: string | null
          canal: string | null
          cliente_id: string
          created_at: string
          created_by: string | null
          cta: string | null
          data_prevista: string | null
          desenvolvimento: string | null
          enviado_cliente_em: string | null
          evidencia_id: string | null
          formato: string | null
          hashtags: string | null
          horario: string | null
          id: string
          ideia_reaberta_em: string | null
          ideia_versao_atual: number
          jornada: string | null
          legenda: string | null
          mensagem_id: string | null
          objetivo: string | null
          ordem: number
          org_id: string
          origem: string
          pilar_id: string | null
          pipeline_mes: string | null
          plataforma: string | null
          plataforma_post_id: string | null
          publicacao_url: string | null
          publicado_em: string | null
          status: string
          status_arte: string
          status_ideia: string
          status_legenda: string
          tema_id: string | null
          titulo: string
          updated_at: string
          versao_atual: number
        }
        ComputedFields: never
        Insert: {
          argumento_id?: string | null
          calendario_item_id?: string | null
          canal?: string | null
          cliente_id: string
          created_at?: string
          created_by?: string | null
          cta?: string | null
          data_prevista?: string | null
          desenvolvimento?: string | null
          enviado_cliente_em?: string | null
          evidencia_id?: string | null
          formato?: string | null
          hashtags?: string | null
          horario?: string | null
          id?: string
          ideia_reaberta_em?: string | null
          ideia_versao_atual?: number
          jornada?: string | null
          legenda?: string | null
          mensagem_id?: string | null
          objetivo?: string | null
          ordem?: number
          org_id: string
          origem?: string
          pilar_id?: string | null
          pipeline_mes?: string | null
          plataforma?: string | null
          plataforma_post_id?: string | null
          publicacao_url?: string | null
          publicado_em?: string | null
          status?: string
          status_arte?: string
          status_ideia?: string
          status_legenda?: string
          tema_id?: string | null
          titulo?: string
          updated_at?: string
          versao_atual?: number
        }
        Update: {
          argumento_id?: string | null
          calendario_item_id?: string | null
          canal?: string | null
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          cta?: string | null
          data_prevista?: string | null
          desenvolvimento?: string | null
          enviado_cliente_em?: string | null
          evidencia_id?: string | null
          formato?: string | null
          hashtags?: string | null
          horario?: string | null
          id?: string
          ideia_reaberta_em?: string | null
          ideia_versao_atual?: number
          jornada?: string | null
          legenda?: string | null
          mensagem_id?: string | null
          objetivo?: string | null
          ordem?: number
          org_id?: string
          origem?: string
          pilar_id?: string | null
          pipeline_mes?: string | null
          plataforma?: string | null
          plataforma_post_id?: string | null
          publicacao_url?: string | null
          publicado_em?: string | null
          status?: string
          status_arte?: string
          status_ideia?: string
          status_legenda?: string
          tema_id?: string | null
          titulo?: string
          updated_at?: string
          versao_atual?: number
        }
        Relationships: [
          {
            foreignKeyName: "conteudos_argumento_id_fkey"
            columns: ["argumento_id"]
            isOneToOne: false
            referencedRelation: "editorial_argumentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_calendario_item_id_fkey"
            columns: ["calendario_item_id"]
            isOneToOne: false
            referencedRelation: "calendario_estrategico_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_evidencia_id_fkey"
            columns: ["evidencia_id"]
            isOneToOne: false
            referencedRelation: "estrategia_evidencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "editorial_mensagens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_pilar_id_fkey"
            columns: ["pilar_id"]
            isOneToOne: false
            referencedRelation: "editorial_pilares"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "editorial_temas"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudos_cliente: {
        Row: {
          cliente_id: string
          created_at: string | null
          created_by: string | null
          descricao: string | null
          id: string
          ordem: number
          org_id: string
          storage_bucket: string | null
          storage_path: string | null
          tipo: string
          titulo: string | null
          topico_id: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          id?: string
          ordem?: number
          org_id?: string
          storage_bucket?: string | null
          storage_path?: string | null
          tipo: string
          titulo?: string | null
          topico_id: string
          url?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          id?: string
          ordem?: number
          org_id?: string
          storage_bucket?: string | null
          storage_path?: string | null
          tipo?: string
          titulo?: string | null
          topico_id?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conteudos_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_cliente_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_cliente_topico_id_fkey"
            columns: ["topico_id"]
            isOneToOne: false
            referencedRelation: "topicos_fase"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudos_globais: {
        Row: {
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          ordem: number
          storage_bucket: string | null
          storage_path: string | null
          tipo: string
          titulo: string | null
          topico_id: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          ordem?: number
          storage_bucket?: string | null
          storage_path?: string | null
          tipo: string
          titulo?: string | null
          topico_id: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          ordem?: number
          storage_bucket?: string | null
          storage_path?: string | null
          tipo?: string
          titulo?: string | null
          topico_id?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conteudos_globais_topico_id_fkey"
            columns: ["topico_id"]
            isOneToOne: false
            referencedRelation: "topicos_fase"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudos_internos: {
        Row: {
          conteudo_id: string
          observacoes: string | null
          org_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conteudo_id: string
          observacoes?: string | null
          org_id: string
          updated_at?: string
        }
        Update: {
          conteudo_id?: string
          observacoes?: string | null
          org_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudos_internos_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: true
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conteudos_internos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_juridicos: {
        Row: {
          cliente_id: string | null
          created_at: string
          id: string
          nome: string
          org_id: string
          publico: boolean
          tipo: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          nome: string
          org_id?: string
          publico?: boolean
          tipo?: string | null
          url: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          nome?: string
          org_id?: string
          publico?: boolean
          tipo?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_juridicos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_juridicos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_argumentos: {
        Row: {
          argumento: string
          cliente_id: string
          created_at: string
          evidencia_id: string | null
          id: string
          mensagem_id: string
          org_id: string
          prova: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          argumento: string
          cliente_id: string
          created_at?: string
          evidencia_id?: string | null
          id?: string
          mensagem_id: string
          org_id?: string
          prova?: string | null
          updated_at?: string
        }
        Update: {
          argumento?: string
          cliente_id?: string
          created_at?: string
          evidencia_id?: string | null
          id?: string
          mensagem_id?: string
          org_id?: string
          prova?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_argumentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_argumentos_evidencia_id_fkey"
            columns: ["evidencia_id"]
            isOneToOne: false
            referencedRelation: "estrategia_evidencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_argumentos_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "editorial_mensagens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_argumentos_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_mensagens: {
        Row: {
          cliente_id: string
          created_at: string
          cta: string | null
          formatos: string[]
          id: string
          jornada: string | null
          mensagem: string
          objetivo_psicologico: string | null
          org_id: string
          tema_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          cta?: string | null
          formatos?: string[]
          id?: string
          jornada?: string | null
          mensagem: string
          objetivo_psicologico?: string | null
          org_id?: string
          tema_id: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          cta?: string | null
          formatos?: string[]
          id?: string
          jornada?: string | null
          mensagem?: string
          objetivo_psicologico?: string | null
          org_id?: string
          tema_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_mensagens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_mensagens_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_mensagens_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "editorial_temas"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_pilares: {
        Row: {
          cliente_id: string
          created_at: string
          descricao: string | null
          id: string
          nome: string
          ordem: number
          org_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          ordem?: number
          org_id?: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          ordem?: number
          org_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_pilares_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_pilares_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_temas: {
        Row: {
          cliente_id: string
          created_at: string
          descricao: string | null
          id: string
          nome: string
          org_id: string
          pilar_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          org_id?: string
          pilar_id: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          org_id?: string
          pilar_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_temas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_temas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editorial_temas_pilar_id_fkey"
            columns: ["pilar_id"]
            isOneToOne: false
            referencedRelation: "editorial_pilares"
            referencedColumns: ["id"]
          },
        ]
      }
      entradas_financeiras: {
        Row: {
          categoria: string | null
          cliente_id: string | null
          competencia: string | null
          conta_fixa_id: string | null
          created_at: string
          data_pagamento: string | null
          data_ref: string
          data_vencimento: string | null
          descricao: string
          fixed_template_id: string | null
          id: string
          is_fixed: boolean
          mensalidade_recorrente_id: string | null
          org_id: string
          recurrence_day: number | null
          status_pagamento: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          cliente_id?: string | null
          competencia?: string | null
          conta_fixa_id?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_ref?: string
          data_vencimento?: string | null
          descricao: string
          fixed_template_id?: string | null
          id?: string
          is_fixed?: boolean
          mensalidade_recorrente_id?: string | null
          org_id?: string
          recurrence_day?: number | null
          status_pagamento?: string
          updated_at?: string
          valor: number
        }
        Update: {
          categoria?: string | null
          cliente_id?: string | null
          competencia?: string | null
          conta_fixa_id?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_ref?: string
          data_vencimento?: string | null
          descricao?: string
          fixed_template_id?: string | null
          id?: string
          is_fixed?: boolean
          mensalidade_recorrente_id?: string | null
          org_id?: string
          recurrence_day?: number | null
          status_pagamento?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "entradas_financeiras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_financeiras_conta_fixa_id_fkey"
            columns: ["conta_fixa_id"]
            isOneToOne: false
            referencedRelation: "contas_fixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_financeiras_fixed_template_id_fkey"
            columns: ["fixed_template_id"]
            isOneToOne: false
            referencedRelation: "entradas_financeiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_financeiras_mensalidade_recorrente_id_fkey"
            columns: ["mensalidade_recorrente_id"]
            isOneToOne: false
            referencedRelation: "mensalidades_recorrentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_financeiras_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_achado_evidencias: {
        Row: {
          achado_id: string
          cliente_id: string
          created_at: string
          evidencia_id: string
          org_id: string
        }
        ComputedFields: never
        Insert: {
          achado_id: string
          cliente_id: string
          created_at?: string
          evidencia_id: string
          org_id?: string
        }
        Update: {
          achado_id?: string
          cliente_id?: string
          created_at?: string
          evidencia_id?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_achado_evidencias_achado_id_fkey"
            columns: ["achado_id"]
            isOneToOne: false
            referencedRelation: "estrategia_achados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_achado_evidencias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_achado_evidencias_evidencia_id_fkey"
            columns: ["evidencia_id"]
            isOneToOne: false
            referencedRelation: "estrategia_evidencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_achado_evidencias_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_achados: {
        Row: {
          cliente_id: string
          created_at: string
          deriva_de: string | null
          descricao: string | null
          etapa: number
          id: string
          org_id: string
          origem: string
          status: string
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          deriva_de?: string | null
          descricao?: string | null
          etapa: number
          id?: string
          org_id?: string
          origem?: string
          status?: string
          tipo: string
          titulo: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          deriva_de?: string | null
          descricao?: string | null
          etapa?: number
          id?: string
          org_id?: string
          origem?: string
          status?: string
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_achados_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_achados_deriva_de_fkey"
            columns: ["deriva_de"]
            isOneToOne: false
            referencedRelation: "estrategia_achados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_achados_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_ai_logs: {
        Row: {
          acao: string
          cliente_id: string
          created_at: string
          id: string
          modelo: string | null
          org_id: string
          sucesso: boolean
          tokens_entrada: number | null
          tokens_saida: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          cliente_id: string
          created_at?: string
          id?: string
          modelo?: string | null
          org_id?: string
          sucesso?: boolean
          tokens_entrada?: number | null
          tokens_saida?: number | null
          user_id: string
        }
        Update: {
          acao?: string
          cliente_id?: string
          created_at?: string
          id?: string
          modelo?: string | null
          org_id?: string
          sucesso?: boolean
          tokens_entrada?: number | null
          tokens_saida?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_ai_logs_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_ai_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_briefing: {
        Row: {
          cliente_id: string
          lacunas: string | null
          mapa: NonNullable<Json>
          org_id: string
          scores: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          lacunas?: string | null
          mapa?: NonNullable<Json>
          org_id?: string
          scores?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          lacunas?: string | null
          mapa?: NonNullable<Json>
          org_id?: string
          scores?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_briefing_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_briefing_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_concorrentes: {
        Row: {
          cliente_id: string
          comunicacao: string | null
          conteudo: string | null
          created_at: string
          cta: string | null
          diferenciais: string | null
          id: string
          nome: string
          oferta: string | null
          oportunidades: string | null
          org_id: string
          posicionamento: string | null
          preco: string | null
          provas: string | null
          publico: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          comunicacao?: string | null
          conteudo?: string | null
          created_at?: string
          cta?: string | null
          diferenciais?: string | null
          id?: string
          nome: string
          oferta?: string | null
          oportunidades?: string | null
          org_id?: string
          posicionamento?: string | null
          preco?: string | null
          provas?: string | null
          publico?: string | null
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          comunicacao?: string | null
          conteudo?: string | null
          created_at?: string
          cta?: string | null
          diferenciais?: string | null
          id?: string
          nome?: string
          oferta?: string | null
          oportunidades?: string | null
          org_id?: string
          posicionamento?: string | null
          preco?: string | null
          provas?: string | null
          publico?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_concorrentes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_concorrentes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_definicoes: {
        Row: {
          campo: string
          cliente_id: string
          created_at: string
          etapa: number
          id: string
          org_id: string
          updated_at: string
          valor: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          cliente_id: string
          created_at?: string
          etapa: number
          id?: string
          org_id?: string
          updated_at?: string
          valor?: string | null
        }
        Update: {
          campo?: string
          cliente_id?: string
          created_at?: string
          etapa?: number
          id?: string
          org_id?: string
          updated_at?: string
          valor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_definicoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_definicoes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_etapas: {
        Row: {
          cliente_id: string
          concluido_em: string | null
          created_at: string
          etapa: number
          id: string
          iniciado_em: string | null
          metadados: NonNullable<Json>
          org_id: string
          progresso: number | null
          status: Database["public"]["Enums"]["estrategia_etapa_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          concluido_em?: string | null
          created_at?: string
          etapa: number
          id?: string
          iniciado_em?: string | null
          metadados?: NonNullable<Json>
          org_id?: string
          progresso?: number | null
          status?: Database["public"]["Enums"]["estrategia_etapa_status"]
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          concluido_em?: string | null
          created_at?: string
          etapa?: number
          id?: string
          iniciado_em?: string | null
          metadados?: NonNullable<Json>
          org_id?: string
          progresso?: number | null
          status?: Database["public"]["Enums"]["estrategia_etapa_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_etapas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_etapas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_evidencias: {
        Row: {
          categoria: string | null
          classificacao: string
          cliente_id: string
          created_at: string
          data_ref: string | null
          etapa: number | null
          evidencia: string | null
          fonte_id: string | null
          id: string
          informacao: string
          muda: string | null
          observacao: string | null
          org_id: string
          origem: string | null
          updated_at: string
          validar: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          classificacao?: string
          cliente_id: string
          created_at?: string
          data_ref?: string | null
          etapa?: number | null
          evidencia?: string | null
          fonte_id?: string | null
          id?: string
          informacao: string
          muda?: string | null
          observacao?: string | null
          org_id?: string
          origem?: string | null
          updated_at?: string
          validar?: string | null
        }
        Update: {
          categoria?: string | null
          classificacao?: string
          cliente_id?: string
          created_at?: string
          data_ref?: string | null
          etapa?: number | null
          evidencia?: string | null
          fonte_id?: string | null
          id?: string
          informacao?: string
          muda?: string | null
          observacao?: string | null
          org_id?: string
          origem?: string | null
          updated_at?: string
          validar?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_evidencias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_evidencias_fonte_id_fkey"
            columns: ["fonte_id"]
            isOneToOne: false
            referencedRelation: "estrategia_fontes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_evidencias_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_fontes: {
        Row: {
          cliente_id: string
          created_at: string
          data_ref: string | null
          etapa: number
          id: string
          nome: string
          observacoes: string | null
          org_id: string
          status: string
          tipo: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          data_ref?: string | null
          etapa: number
          id?: string
          nome: string
          observacoes?: string | null
          org_id?: string
          status?: string
          tipo?: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          data_ref?: string | null
          etapa?: number
          id?: string
          nome?: string
          observacoes?: string | null
          org_id?: string
          status?: string
          tipo?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_fontes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_fontes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategia_sugestoes_ia: {
        Row: {
          cliente_id: string
          conteudo: string
          created_at: string
          etapa: number | null
          id: string
          org_id: string
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          conteudo: string
          created_at?: string
          etapa?: number | null
          id?: string
          org_id?: string
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          conteudo?: string
          created_at?: string
          etapa?: number | null
          id?: string
          org_id?: string
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategia_sugestoes_ia_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategia_sugestoes_ia_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      estrategias: {
        Row: {
          cliente_id: string
          created_at: string
          formatos: NonNullable<Json>
          id: string
          objetivo: string | null
          org_id: string
          pilares: NonNullable<Json>
          qtd_entregaveis: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          formatos?: NonNullable<Json>
          id?: string
          objetivo?: string | null
          org_id?: string
          pilares?: NonNullable<Json>
          qtd_entregaveis?: number
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          formatos?: NonNullable<Json>
          id?: string
          objetivo?: string | null
          org_id?: string
          pilares?: NonNullable<Json>
          qtd_entregaveis?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrategias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estrategias_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      fases: {
        Row: {
          descricao: string | null
          id: number
          nome: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id: number
          nome: string
        }
        Update: {
          descricao?: string | null
          id?: number
          nome?: string
        }
        Relationships: []
      }
      fechamentos_mensais: {
        Row: {
          cliente_id: string
          fechado_em: string | null
          fechado_por: string | null
          id: string
          mes: string
          org_id: string
          reaberto_em: string | null
          reaberto_por: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          mes: string
          org_id: string
          reaberto_em?: string | null
          reaberto_por?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          fechado_em?: string | null
          fechado_por?: string | null
          id?: string
          mes?: string
          org_id?: string
          reaberto_em?: string | null
          reaberto_por?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fechamentos_mensais_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fechamentos_mensais_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ferramentas: {
        Row: {
          categoria: string
          created_at: string
          criado_por: string | null
          custo_mensal: number
          descricao: string | null
          id: string
          nome: string
          org_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          criado_por?: string | null
          custo_mensal?: number
          descricao?: string | null
          id?: string
          nome: string
          org_id?: string
          updated_at?: string
          url: string
        }
        Update: {
          categoria?: string
          created_at?: string
          criado_por?: string | null
          custo_mensal?: number
          descricao?: string | null
          id?: string
          nome?: string
          org_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "ferramentas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      financas_administrativas: {
        Row: {
          categoria: Database["public"]["Enums"]["fin_categoria"]
          categoria_livre: string | null
          cliente_id: string | null
          created_at: string
          data_vencimento: string
          descricao: string | null
          id: string
          org_id: string
          status_pagamento: Database["public"]["Enums"]["fin_status"]
          tipo: Database["public"]["Enums"]["fin_tipo"]
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: Database["public"]["Enums"]["fin_categoria"]
          categoria_livre?: string | null
          cliente_id?: string | null
          created_at?: string
          data_vencimento: string
          descricao?: string | null
          id?: string
          org_id?: string
          status_pagamento?: Database["public"]["Enums"]["fin_status"]
          tipo: Database["public"]["Enums"]["fin_tipo"]
          valor: number
        }
        Update: {
          categoria?: Database["public"]["Enums"]["fin_categoria"]
          categoria_livre?: string | null
          cliente_id?: string | null
          created_at?: string
          data_vencimento?: string
          descricao?: string | null
          id?: string
          org_id?: string
          status_pagamento?: Database["public"]["Enums"]["fin_status"]
          tipo?: Database["public"]["Enums"]["fin_tipo"]
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financas_administrativas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financas_administrativas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      financeiro: {
        Row: {
          created_at: string | null
          data_vencimento: string
          descricao: string
          id: string
          org_id: string | null
          recorrente: boolean | null
          status: string | null
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data_vencimento: string
          descricao: string
          id?: string
          org_id?: string | null
          recorrente?: boolean | null
          status?: string | null
          tipo: string
          valor: number
        }
        Update: {
          created_at?: string | null
          data_vencimento?: string
          descricao?: string
          id?: string
          org_id?: string | null
          recorrente?: boolean | null
          status?: string | null
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "financeiro_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      google_calendar_tokens: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string
          google_email: string | null
          org_id: string | null
          refresh_token: string
          scope: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          expires_at: string
          google_email?: string | null
          org_id?: string | null
          refresh_token: string
          scope?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string
          google_email?: string | null
          org_id?: string | null
          refresh_token?: string
          scope?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_calendar_tokens_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          created_at: string
          data_proxima_acao: string | null
          email: string | null
          etapa: string
          id: string
          nome: string
          observacoes: string | null
          org_id: string
          origem: string | null
          potencial: string | null
          proxima_acao: string | null
          responsavel_id: string | null
          status: string
          telefone: string | null
          ultimo_contato: string | null
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_proxima_acao?: string | null
          email?: string | null
          etapa?: string
          id?: string
          nome: string
          observacoes?: string | null
          org_id?: string
          origem?: string | null
          potencial?: string | null
          proxima_acao?: string | null
          responsavel_id?: string | null
          status?: string
          telefone?: string | null
          ultimo_contato?: string | null
          updated_at?: string
          valor?: number | null
        }
        Update: {
          created_at?: string
          data_proxima_acao?: string | null
          email?: string | null
          etapa?: string
          id?: string
          nome?: string
          observacoes?: string | null
          org_id?: string
          origem?: string | null
          potencial?: string | null
          proxima_acao?: string | null
          responsavel_id?: string | null
          status?: string
          telefone?: string | null
          ultimo_contato?: string | null
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          id: string
          org_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          org_id: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          org_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      mensalidades_recorrentes: {
        Row: {
          ativo: boolean
          cancelado_em: string | null
          cliente_id: string
          competencia_inicial: string
          created_at: string
          dia_vencimento: number
          efetivo_de: string
          id: string
          observacao: string | null
          org_id: string
          pausado_em: string | null
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cancelado_em?: string | null
          cliente_id: string
          competencia_inicial: string
          created_at?: string
          dia_vencimento: number
          efetivo_de?: string
          id?: string
          observacao?: string | null
          org_id?: string
          pausado_em?: string | null
          updated_at?: string
          valor: number
        }
        Update: {
          ativo?: boolean
          cancelado_em?: string | null
          cliente_id?: string
          competencia_inicial?: string
          created_at?: string
          dia_vencimento?: number
          efetivo_de?: string
          id?: string
          observacao?: string | null
          org_id?: string
          pausado_em?: string | null
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "mensalidades_recorrentes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensalidades_recorrentes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_business_pages: {
        Row: {
          client_id: string | null
          created_at: string
          id: string
          ig_user_id: string | null
          ig_username: string | null
          org_id: string | null
          page_access_token: string
          page_id: string
          page_name: string | null
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          id?: string
          ig_user_id?: string | null
          ig_username?: string | null
          org_id?: string | null
          page_access_token: string
          page_id: string
          page_name?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          id?: string
          ig_user_id?: string | null
          ig_username?: string | null
          org_id?: string | null
          page_access_token?: string
          page_id?: string
          page_name?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meta_business_pages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meta_business_pages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          actor_user_id: string | null
          categoria: string
          cliente_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          event_id: string
          id: string
          metadata: NonNullable<Json>
          org_id: string
          read_at: string | null
          recipient_user_id: string
          resumo: string | null
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          categoria: string
          cliente_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          event_id: string
          id?: string
          metadata?: NonNullable<Json>
          org_id: string
          read_at?: string | null
          recipient_user_id: string
          resumo?: string | null
          tipo: string
          titulo: string
        }
        Update: {
          actor_user_id?: string | null
          categoria?: string
          cliente_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          event_id?: string
          id?: string
          metadata?: NonNullable<Json>
          org_id?: string
          read_at?: string | null
          recipient_user_id?: string
          resumo?: string | null
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_checklist: {
        Row: {
          cliente_id: string
          concluido: boolean
          created_at: string
          data_conclusao: string | null
          id: string
          ordem: number
          org_id: string
          responsavel: Database["public"]["Enums"]["checklist_responsavel"]
          tarefa: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          concluido?: boolean
          created_at?: string
          data_conclusao?: string | null
          id?: string
          ordem?: number
          org_id?: string
          responsavel?: Database["public"]["Enums"]["checklist_responsavel"]
          tarefa: string
        }
        Update: {
          cliente_id?: string
          concluido?: boolean
          created_at?: string
          data_conclusao?: string | null
          id?: string
          ordem?: number
          org_id?: string
          responsavel?: Database["public"]["Enums"]["checklist_responsavel"]
          tarefa?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_checklist_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_checklist_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_convites: {
        Row: {
          aceito_em: string | null
          aceito_por: string | null
          criado_em: string
          criado_por: string
          email: string
          expira_em: string
          id: string
          org_id: string
          revogado_em: string | null
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          aceito_em?: string | null
          aceito_por?: string | null
          criado_em?: string
          criado_por: string
          email: string
          expira_em: string
          id?: string
          org_id: string
          revogado_em?: string | null
          role: Database["public"]["Enums"]["app_role"]
          token_hash: string
        }
        Update: {
          aceito_em?: string | null
          aceito_por?: string | null
          criado_em?: string
          criado_por?: string
          email?: string
          expira_em?: string
          id?: string
          org_id?: string
          revogado_em?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_convites_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          criada_por: string | null
          id: string
          logo_url: string | null
          name: string
          onboarding_concluido_em: string | null
          primary_color: string | null
          responsavel_nome: string | null
          suspensa_em: string | null
          suspensa_motivo: string | null
          suspensa_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criada_por?: string | null
          id?: string
          logo_url?: string | null
          name: string
          onboarding_concluido_em?: string | null
          primary_color?: string | null
          responsavel_nome?: string | null
          suspensa_em?: string | null
          suspensa_motivo?: string | null
          suspensa_por?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          criada_por?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          onboarding_concluido_em?: string | null
          primary_color?: string | null
          responsavel_nome?: string | null
          suspensa_em?: string | null
          suspensa_motivo?: string | null
          suspensa_por?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pipeline_status: {
        Row: {
          cliente_id: string
          created_at: string
          etapa: Database["public"]["Enums"]["pipeline_etapa"]
          id: string
          mes: string
          org_id: string
          status: Database["public"]["Enums"]["pipeline_status_valor"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          etapa: Database["public"]["Enums"]["pipeline_etapa"]
          id?: string
          mes: string
          org_id: string
          status?: Database["public"]["Enums"]["pipeline_status_valor"]
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          etapa?: Database["public"]["Enums"]["pipeline_etapa"]
          id?: string
          mes?: string
          org_id?: string
          status?: Database["public"]["Enums"]["pipeline_status_valor"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_status_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_status_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          cliente_id: string | null
          created_at: string
          email: string | null
          id: string
          nome: string | null
          org_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          cliente_id?: string | null
          created_at?: string
          email?: string | null
          id: string
          nome?: string | null
          org_id?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          cliente_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string | null
          org_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      progresso_audio: {
        Row: {
          arquivo_id: string
          cliente_id: string
          concluido: boolean
          id: string
          org_id: string
          posicao_segundos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo_id: string
          cliente_id: string
          concluido?: boolean
          id?: string
          org_id?: string
          posicao_segundos?: number
          updated_at?: string
        }
        Update: {
          arquivo_id?: string
          cliente_id?: string
          concluido?: boolean
          id?: string
          org_id?: string
          posicao_segundos?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "progresso_audio_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progresso_audio_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progresso_audio_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      prompts: {
        Row: {
          categoria: string
          conteudo: string
          created_at: string
          criado_por: string | null
          id: string
          org_id: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          conteudo: string
          created_at?: string
          criado_por?: string | null
          id?: string
          org_id?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          categoria?: string
          conteudo?: string
          created_at?: string
          criado_por?: string | null
          id?: string
          org_id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      referencias: {
        Row: {
          categoria: string
          created_at: string
          criado_por: string | null
          descricao: string | null
          id: string
          org_id: string
          titulo: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          org_id?: string
          titulo: string
          updated_at?: string
          url: string
        }
        Update: {
          categoria?: string
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          org_id?: string
          titulo?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "referencias_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      reportei_connections: {
        Row: {
          company_name: string | null
          created_at: string
          enabled: boolean
          last_checked_at: string | null
          org_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          created_at?: string
          enabled?: boolean
          last_checked_at?: string | null
          org_id: string
          updated_at?: string
        }
        Update: {
          company_name?: string | null
          created_at?: string
          enabled?: boolean
          last_checked_at?: string | null
          org_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reportei_connections_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      reportei_links: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          org_id: string
          project_id: number
          project_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          org_id?: string
          project_id: number
          project_name?: string | null
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          org_id?: string
          project_id?: number
          project_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reportei_links_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reportei_links_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      saas_liberacoes: {
        Row: {
          criado_em: string
          email: string
          expira_em: string | null
          liberado_por: string | null
          org_id: string | null
          revogado_em: string | null
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          email: string
          expira_em?: string | null
          liberado_por?: string | null
          org_id?: string | null
          revogado_em?: string | null
          usado_em?: string | null
        }
        Update: {
          criado_em?: string
          email?: string
          expira_em?: string | null
          liberado_por?: string | null
          org_id?: string | null
          revogado_em?: string | null
          usado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saas_liberacoes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      saidas_financeiras: {
        Row: {
          categoria: string | null
          conta_fixa_id: string | null
          created_at: string
          data_ref: string
          descricao: string
          fixed_template_id: string | null
          id: string
          is_fixed: boolean
          org_id: string
          recorrente: boolean
          recurrence_day: number | null
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          conta_fixa_id?: string | null
          created_at?: string
          data_ref?: string
          descricao: string
          fixed_template_id?: string | null
          id?: string
          is_fixed?: boolean
          org_id?: string
          recorrente?: boolean
          recurrence_day?: number | null
          updated_at?: string
          valor: number
        }
        Update: {
          categoria?: string | null
          conta_fixa_id?: string | null
          created_at?: string
          data_ref?: string
          descricao?: string
          fixed_template_id?: string | null
          id?: string
          is_fixed?: boolean
          org_id?: string
          recorrente?: boolean
          recurrence_day?: number | null
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "saidas_financeiras_conta_fixa_id_fkey"
            columns: ["conta_fixa_id"]
            isOneToOne: false
            referencedRelation: "contas_fixas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saidas_financeiras_fixed_template_id_fkey"
            columns: ["fixed_template_id"]
            isOneToOne: false
            referencedRelation: "saidas_financeiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saidas_financeiras_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      social_accounts: {
        Row: {
          access_token: string | null
          client_id: string
          connection_type: string
          created_at: string
          id: string
          org_id: string
          platform: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          client_id: string
          connection_type?: string
          created_at?: string
          id?: string
          org_id?: string
          platform: string
          username?: string | null
        }
        Update: {
          access_token?: string | null
          client_id?: string
          connection_type?: string
          created_at?: string
          id?: string
          org_id?: string
          platform?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "social_accounts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_accounts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      social_goals: {
        Row: {
          created_at: string
          id: string
          metric: string
          social_account_id: string
          target_date: string | null
          target_value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          metric: string
          social_account_id: string
          target_date?: string | null
          target_value: number
        }
        Update: {
          created_at?: string
          id?: string
          metric?: string
          social_account_id?: string
          target_date?: string | null
          target_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "social_goals_social_account_id_fkey"
            columns: ["social_account_id"]
            isOneToOne: false
            referencedRelation: "social_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_metrics_snapshots: {
        Row: {
          created_at: string
          engagement_rate: number | null
          followers: number | null
          id: string
          impressions: number | null
          reach: number | null
          snapshot_date: string
          social_account_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          engagement_rate?: number | null
          followers?: number | null
          id?: string
          impressions?: number | null
          reach?: number | null
          snapshot_date: string
          social_account_id: string
          source?: string
        }
        Update: {
          created_at?: string
          engagement_rate?: number | null
          followers?: number | null
          id?: string
          impressions?: number | null
          reach?: number | null
          snapshot_date?: string
          social_account_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_metrics_snapshots_social_account_id_fkey"
            columns: ["social_account_id"]
            isOneToOne: false
            referencedRelation: "social_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_cadastro: {
        Row: {
          auth_user_id: string
          cliente_id: string | null
          created_at: string
          email: string
          id: string
          nome: string
          observacao: string | null
          org_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          cliente_id?: string | null
          created_at?: string
          email: string
          id?: string
          nome: string
          observacao?: string | null
          org_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          auth_user_id?: string
          cliente_id?: string | null
          created_at?: string
          email?: string
          id?: string
          nome?: string
          observacao?: string | null
          org_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_cadastro_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_cadastro_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sprints: {
        Row: {
          archived_at: string | null
          created_at: string
          end_date: string | null
          id: string
          name: string
          org_id: string | null
          start_date: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          name: string
          org_id?: string | null
          start_date?: string | null
          status: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          name?: string
          org_id?: string | null
          start_date?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sprints_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      suporte_tickets: {
        Row: {
          assunto: string
          cliente_id: string
          created_by: string | null
          data_abertura: string
          data_resolucao: string | null
          descricao: string | null
          id: string
          org_id: string
          prioridade: Database["public"]["Enums"]["ticket_prioridade"]
          status: Database["public"]["Enums"]["ticket_status"]
        }
        ComputedFields: never
        Insert: {
          assunto: string
          cliente_id: string
          created_by?: string | null
          data_abertura?: string
          data_resolucao?: string | null
          descricao?: string | null
          id?: string
          org_id?: string
          prioridade?: Database["public"]["Enums"]["ticket_prioridade"]
          status?: Database["public"]["Enums"]["ticket_status"]
        }
        Update: {
          assunto?: string
          cliente_id?: string
          created_by?: string | null
          data_abertura?: string
          data_resolucao?: string | null
          descricao?: string | null
          id?: string
          org_id?: string
          prioridade?: Database["public"]["Enums"]["ticket_prioridade"]
          status?: Database["public"]["Enums"]["ticket_status"]
        }
        Relationships: [
          {
            foreignKeyName: "suporte_tickets_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suporte_tickets_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          color: string | null
          id: string
          name: string
          org_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          id?: string
          name: string
          org_id?: string
        }
        Update: {
          color?: string | null
          id?: string
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tags_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefa_comentarios: {
        Row: {
          autor_id: string | null
          conteudo: string
          created_at: string
          id: string
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          conteudo: string
          created_at?: string
          id?: string
          tarefa_id: string
        }
        Update: {
          autor_id?: string | null
          conteudo?: string
          created_at?: string
          id?: string
          tarefa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefa_comentarios_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefa_comentarios_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefa_subtarefas: {
        Row: {
          concluida: boolean
          created_at: string
          id: string
          ordem: number
          org_id: string
          tarefa_id: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluida?: boolean
          created_at?: string
          id?: string
          ordem?: number
          org_id?: string
          tarefa_id: string
          titulo: string
          updated_at?: string
        }
        Update: {
          concluida?: boolean
          created_at?: string
          id?: string
          ordem?: number
          org_id?: string
          tarefa_id?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefa_subtarefas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefa_subtarefas_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefa_tempo_registros: {
        Row: {
          created_at: string
          data: string
          duracao_segundos: number
          id: string
          observacao: string | null
          org_id: string
          origem: string
          tarefa_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: string
          duracao_segundos: number
          id?: string
          observacao?: string | null
          org_id?: string
          origem?: string
          tarefa_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          data?: string
          duracao_segundos?: number
          id?: string
          observacao?: string | null
          org_id?: string
          origem?: string
          tarefa_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tarefa_tempo_registros_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefa_tempo_registros_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas: {
        Row: {
          arquivo_url: string | null
          assignee_id: string | null
          cliente_id: string | null
          conteudo_id: string | null
          created_at: string
          criado_por: string | null
          descricao: string | null
          id: string
          ordem: number
          org_id: string | null
          prazo: string | null
          prioridade: string
          sprint_id: string | null
          status: string
          tempo_estimado_minutos: number | null
          tempo_total_segundos: number
          timer_acumulado_segundos: number
          timer_iniciado_em: string | null
          timer_status: string | null
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo_url?: string | null
          assignee_id?: string | null
          cliente_id?: string | null
          conteudo_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          ordem?: number
          org_id?: string | null
          prazo?: string | null
          prioridade?: string
          sprint_id?: string | null
          status?: string
          tempo_estimado_minutos?: number | null
          tempo_total_segundos?: number
          timer_acumulado_segundos?: number
          timer_iniciado_em?: string | null
          timer_status?: string | null
          tipo?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          arquivo_url?: string | null
          assignee_id?: string | null
          cliente_id?: string | null
          conteudo_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          ordem?: number
          org_id?: string | null
          prazo?: string | null
          prioridade?: string
          sprint_id?: string | null
          status?: string
          tempo_estimado_minutos?: number | null
          tempo_total_segundos?: number
          timer_acumulado_segundos?: number
          timer_iniciado_em?: string | null
          timer_status?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarefas_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tarefas_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          attachments: NonNullable<Json>
          author_id: string | null
          content: string
          created_at: string
          edited_at: string | null
          id: string
          mentions: string[]
          parent_id: string | null
          task_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          author_id?: string | null
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          mentions?: string[]
          parent_id?: string | null
          task_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          author_id?: string | null
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          mentions?: string[]
          parent_id?: string | null
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "task_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      task_tags: {
        Row: {
          tag_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          tag_id: string
          task_id: string
        }
        Update: {
          tag_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_tags_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      topicos_fase: {
        Row: {
          created_at: string | null
          fase_id: number
          id: string
          nome: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          fase_id: number
          id?: string
          nome: string
          ordem?: number
        }
        Update: {
          created_at?: string | null
          fase_id?: number
          id?: string
          nome?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "topicos_fase_fase_id_fkey"
            columns: ["fase_id"]
            isOneToOne: false
            referencedRelation: "fases"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_connections: {
        Row: {
          access_token: string
          created_at: string
          display_phone_number: string | null
          id: string
          org_id: string | null
          phone_number_id: string
          updated_at: string
          user_id: string
          verified_name: string | null
          waba_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string
          display_phone_number?: string | null
          id?: string
          org_id?: string | null
          phone_number_id: string
          updated_at?: string
          user_id: string
          verified_name?: string | null
          waba_id?: string | null
        }
        Update: {
          access_token?: string
          created_at?: string
          display_phone_number?: string | null
          id?: string
          org_id?: string | null
          phone_number_id?: string
          updated_at?: string
          user_id?: string
          verified_name?: string | null
          waba_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_connections_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_envios: {
        Row: {
          cliente_id: string | null
          cliente_nome: string | null
          created_at: string
          delivered_at: string | null
          delivery_status: string | null
          error_message: string | null
          failed_at: string | null
          failure_reason: string | null
          id: string
          language_code: string
          meta_message_id: string | null
          org_id: string | null
          read_at: string | null
          status: string
          template_name: string
          to_phone: string
          user_id: string
          valor_cobrado: number | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          cliente_nome?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_status?: string | null
          error_message?: string | null
          failed_at?: string | null
          failure_reason?: string | null
          id?: string
          language_code?: string
          meta_message_id?: string | null
          org_id?: string | null
          read_at?: string | null
          status: string
          template_name: string
          to_phone: string
          user_id: string
          valor_cobrado?: number | null
        }
        Update: {
          cliente_id?: string | null
          cliente_nome?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_status?: string | null
          error_message?: string | null
          failed_at?: string | null
          failure_reason?: string | null
          id?: string
          language_code?: string
          meta_message_id?: string | null
          org_id?: string | null
          read_at?: string | null
          status?: string
          template_name?: string
          to_phone?: string
          user_id?: string
          valor_cobrado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_envios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_envios_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aceitar_convite: { Args: { _token: string }; Returns: string }
      alterar_fechamento_mensal: {
        Args: { _cliente_id: string; _fechar: boolean; _mes: string }
        Returns: string
      }
      claim_billing_reminder: {
        Args: { _entry_id: string; _run_date: string; _stage: number }
        Returns: string
      }
      cliente_avaliar_conteudo: {
        Args: {
          _comentario?: string
          _decisao: string
          _parte: string
          _versao_id: string
        }
        Returns: string
      }
      cliente_avaliar_ideia: {
        Args: { _comentario?: string; _decisao: string; _versao_id: string }
        Returns: string
      }
      criar_agencia: {
        Args: { _nome: string; _responsavel: string }
        Returns: string
      }
      current_cliente_id: { Args: Record<PropertyKey, never>; Returns: string }
      enviar_ideia: { Args: { _conteudo_id: string }; Returns: number }
      enviar_ideias_lote: {
        Args: { _chave: string; _itens: Json }
        Returns: Json
      }
      excluir_sprint: {
        Args: { _destino?: string; _sprint_id: string }
        Returns: number
      }
      gerar_mensalidades_competencia: {
        Args: { _competencia: string; _dry_run?: boolean }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_team_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
        }[]
      }
      org_criar_convite: {
        Args: {
          _dias: number
          _email: string
          _role: Database["public"]["Enums"]["app_role"]
        }
        Returns: string
      }
      org_definir_papel: {
        Args: {
          _ativo: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      org_renovar_convite: {
        Args: { _dias: number; _id: string }
        Returns: string
      }
      org_revogar_convite: { Args: { _id: string }; Returns: undefined }
      plataforma_liberar_email: {
        Args: { _dias: number; _email: string }
        Returns: undefined
      }
      plataforma_reativar_org: { Args: { _org_id: string }; Returns: undefined }
      plataforma_revogar_liberacao: {
        Args: { _email: string }
        Returns: undefined
      }
      plataforma_suspender_org: {
        Args: { _motivo: string; _org_id: string }
        Returns: undefined
      }
      pode_criar_agencia: { Args: Record<PropertyKey, never>; Returns: boolean }
      portal_conteudos: {
        Args: { _cliente_id: string }
        Returns: {
          canal: string
          created_at: string
          data_prevista: string
          desenvolvimento: string
          formato: string
          id: string
          ideia_versao_atual: number
          ordem: number
          pipeline_mes: string
          publicacao_url: string
          publicado_em: string
          status: string
          status_ideia: string
          titulo: string
          versao_atual: number
        }[]
      }
      registrar_aprovacao_ideia_painel: {
        Args: { _versao_id: string }
        Returns: string
      }
      registrar_aprovacao_painel: {
        Args: { _parte: string; _versao_id: string }
        Returns: string
      }
      retirar_aprovacao: {
        Args: {
          _conteudo_id: string
          _etapa: string
          _reabrir: boolean
          _versao: number
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "cliente"
        | "gestor"
        | "editor"
        | "social"
        | "financeiro"
        | "juridico"
      arquivo_contexto:
        | "central_cliente"
        | "onboarding_sistema"
        | "tarefa"
        | "recurso_marca"
        | "documento_juridico"
        | "geral"
      arquivo_tipo:
        | "audio"
        | "video"
        | "documento"
        | "imagem"
        | "design"
        | "outro"
      checklist_responsavel: "admin" | "cliente"
      estrategia_etapa_status:
        | "nao_iniciada"
        | "em_andamento"
        | "revisar"
        | "concluida"
      fin_categoria:
        | "assinatura_ferramenta"
        | "pro_labore"
        | "impostos"
        | "outro"
      fin_status: "pendente" | "pago"
      fin_tipo: "entrada" | "saida"
      forma_pagamento: "pix" | "boleto" | "cartao_recorrente"
      pipeline_etapa:
        | "estrategia"
        | "linha_editorial"
        | "design"
        | "copy"
        | "metricas"
      pipeline_status_valor:
        | "nao_iniciado"
        | "em_andamento"
        | "concluido"
        | "travado"
      plano_atual: "basico" | "intermediario" | "avancado"
      status_contrato: "ativo" | "pendente_assinatura" | "vencido" | "cancelado"
      ticket_prioridade: "baixa" | "media" | "alta_urgente"
      ticket_status: "aberto" | "em_analise" | "resolvido"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "cliente",
        "gestor",
        "editor",
        "social",
        "financeiro",
        "juridico",
      ],
      arquivo_contexto: [
        "central_cliente",
        "onboarding_sistema",
        "tarefa",
        "recurso_marca",
        "documento_juridico",
        "geral",
      ],
      arquivo_tipo: [
        "audio",
        "video",
        "documento",
        "imagem",
        "design",
        "outro",
      ],
      checklist_responsavel: ["admin", "cliente"],
      estrategia_etapa_status: [
        "nao_iniciada",
        "em_andamento",
        "revisar",
        "concluida",
      ],
      fin_categoria: [
        "assinatura_ferramenta",
        "pro_labore",
        "impostos",
        "outro",
      ],
      fin_status: ["pendente", "pago"],
      fin_tipo: ["entrada", "saida"],
      forma_pagamento: ["pix", "boleto", "cartao_recorrente"],
      pipeline_etapa: [
        "estrategia",
        "linha_editorial",
        "design",
        "copy",
        "metricas",
      ],
      pipeline_status_valor: [
        "nao_iniciado",
        "em_andamento",
        "concluido",
        "travado",
      ],
      plano_atual: ["basico", "intermediario", "avancado"],
      status_contrato: ["ativo", "pendente_assinatura", "vencido", "cancelado"],
      ticket_prioridade: ["baixa", "media", "alta_urgente"],
      ticket_status: ["aberto", "em_analise", "resolvido"],
    },
  },
} as const
