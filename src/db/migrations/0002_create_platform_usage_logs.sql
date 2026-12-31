CREATE TABLE IF NOT EXISTS public.platform_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id uuid NOT NULL REFERENCES public.platform_app_instances(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  event_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  app_version text NULL,
  session_id text NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  received_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_usage_logs_event_type_check
    CHECK (event_type IN ('app_opened', 'app_closed', 'heartbeat', 'server_connected', 'server_disconnected', 'channel_started', 'channel_stopped', 'data_usage', 'device_registered', 'error'))
);

CREATE INDEX IF NOT EXISTS platform_usage_logs_instance_time_idx
  ON public.platform_usage_logs (instance_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS platform_usage_logs_event_time_idx
  ON public.platform_usage_logs (event_type, occurred_at DESC);

CREATE INDEX IF NOT EXISTS platform_usage_logs_received_at_idx
  ON public.platform_usage_logs (received_at DESC);
