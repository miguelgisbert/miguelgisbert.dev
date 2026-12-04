export type DemoProject = {
  id: number;
  slug: string;
  name: string;
  folder: string;
  city: string | null;
  price: number;
  maintenance: number;
  email: string | null;
  whatsapp: string | null;
  contact_name: string | null;
  demo_url: string | null;
  local_url: string | null;
  proposal_url: string | null;
  local_proposal_url: string | null;
  status: string;
  contacted_email: boolean;
  contacted_whatsapp: boolean;
  contacted_email_at: string | Date | null;
  contacted_whatsapp_at: string | Date | null;
  replied_at: string | Date | null;
  reply_text: string | null;
  notes: string | null;
  email_subject: string | null;
  email_body: string | null;
  whatsapp_body: string | null;
  created_at: string | Date;
  updated_at: string | Date;
  archived_at: string | Date | null;
};

export type DemoMessage = {
  id: number;
  project_id: number;
  channel: string;
  direction: string;
  subject: string | null;
  body: string | null;
  created_at: string | Date;
};

export type ActionResult = { ok?: string; error?: string } | null;
