BEGIN;
CREATE OR REPLACE FUNCTION public.elt_sales_role(p_role text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.user_profiles p WHERE p.user_id=auth.uid() AND p.is_active=true AND
 (p.is_admin=true OR lower(p_role) IN (SELECT lower(trim(both '"' from trim(v))) FROM regexp_split_to_table(trim(both '[]{}' from p.roles::text), ',') v)))
$$;
REVOKE ALL ON FUNCTION public.elt_sales_role(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.elt_sales_role(text) TO authenticated;
CREATE TABLE IF NOT EXISTS public.sales_vehicle_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), salesperson_id uuid NOT NULL DEFAULT auth.uid(),
 customer text NOT NULL CHECK(length(trim(customer))>0), make text NOT NULL, model text NOT NULL,
 external_fitments jsonb NOT NULL DEFAULT '[]', internal_fitments jsonb NOT NULL DEFAULT '[]',
 quotation_path text NOT NULL, payment_path text NOT NULL,
 status text NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','Ordered')),
 created_at timestamptz NOT NULL DEFAULT now(), ordered_at timestamptz
);
ALTER TABLE public.sales_vehicle_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sales_vehicle_requests FROM anon,authenticated;
GRANT SELECT ON public.sales_vehicle_requests TO authenticated;
GRANT INSERT(id,customer,make,model,external_fitments,internal_fitments,quotation_path,payment_path) ON public.sales_vehicle_requests TO authenticated;
DROP POLICY IF EXISTS elt_request_read ON public.sales_vehicle_requests;
CREATE POLICY elt_request_read ON public.sales_vehicle_requests FOR SELECT TO authenticated USING ((salesperson_id=auth.uid() AND public.elt_sales_role('sales person')) OR public.elt_sales_role('sales admin'));
DROP POLICY IF EXISTS elt_request_insert ON public.sales_vehicle_requests;
CREATE POLICY elt_request_insert ON public.sales_vehicle_requests FOR INSERT TO authenticated WITH CHECK (salesperson_id=auth.uid() AND public.elt_sales_role('sales person') AND status='Pending');
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES ('sales-request-documents','sales-request-documents',false,10485760,ARRAY['application/pdf','image/jpeg','image/png']) ON CONFLICT(id) DO NOTHING;
DROP POLICY IF EXISTS elt_request_doc_upload ON storage.objects;
CREATE POLICY elt_request_doc_upload ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='sales-request-documents' AND (storage.foldername(name))[1]=auth.uid()::text AND public.elt_sales_role('sales person'));
DROP POLICY IF EXISTS elt_request_doc_read ON storage.objects;
CREATE POLICY elt_request_doc_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='sales-request-documents' AND (((storage.foldername(name))[1]=auth.uid()::text AND public.elt_sales_role('sales person')) OR (public.elt_sales_role('sales admin') AND EXISTS(SELECT 1 FROM public.sales_vehicle_requests r WHERE name IN (r.quotation_path,r.payment_path)))));
CREATE OR REPLACE FUNCTION public.elt_validate_sales_request() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.quotation_path NOT LIKE NEW.salesperson_id::text||'/'||NEW.id::text||'/quotation.%' OR NEW.payment_path NOT LIKE NEW.salesperson_id::text||'/'||NEW.id::text||'/payment.%' OR
 NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='sales-request-documents' AND name=NEW.quotation_path) OR
 NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='sales-request-documents' AND name=NEW.payment_path) THEN RAISE EXCEPTION 'Both uploaded documents are required'; END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS elt_validate_sales_request ON public.sales_vehicle_requests;
CREATE TRIGGER elt_validate_sales_request BEFORE INSERT ON public.sales_vehicle_requests FOR EACH ROW EXECUTE FUNCTION public.elt_validate_sales_request();
ALTER TABLE public.pdi_cases ADD COLUMN IF NOT EXISTS sales_request_id uuid REFERENCES public.sales_vehicle_requests(id);
CREATE UNIQUE INDEX IF NOT EXISTS elt_pdi_sales_request_unique ON public.pdi_cases(sales_request_id) WHERE sales_request_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.elt_convert_sales_request() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.sales_vehicle_requests%ROWTYPE; person_name text;
BEGIN
 IF NEW.sales_request_id IS NULL THEN RETURN NEW; END IF;
 IF NOT public.elt_sales_role('sales admin') THEN RAISE EXCEPTION 'Only Sales Admin may order a requested vehicle'; END IF;
 SELECT * INTO r FROM public.sales_vehicle_requests WHERE id=NEW.sales_request_id FOR UPDATE;
 IF NOT FOUND OR r.status <> 'Pending' THEN RAISE EXCEPTION 'Request already ordered or unavailable'; END IF;
 IF NEW.order_status IS DISTINCT FROM 'Awaiting Arrival' THEN RAISE EXCEPTION 'Request must enter Awaiting Arrival'; END IF;
 SELECT full_name INTO person_name FROM public.user_profiles WHERE user_id=r.salesperson_id;
 NEW.make:=r.make; NEW.model:=r.model; NEW.allocated_salesperson_id:=r.salesperson_id; NEW.allocated_salesperson_name:=person_name;
 NEW.stock_classification:='Sold'; NEW.allocated_customer:=r.customer;
 UPDATE public.sales_vehicle_requests SET status='Ordered',ordered_at=now() WHERE id=r.id;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS elt_convert_sales_request ON public.pdi_cases;
CREATE TRIGGER elt_convert_sales_request BEFORE INSERT ON public.pdi_cases FOR EACH ROW EXECUTE FUNCTION public.elt_convert_sales_request();
-- Restrictive guards prevent other permissive storage policies from widening access.
DROP POLICY IF EXISTS elt_request_doc_read_guard ON storage.objects;
CREATE POLICY elt_request_doc_read_guard ON storage.objects AS RESTRICTIVE FOR SELECT TO authenticated USING (bucket_id <> 'sales-request-documents' OR (((storage.foldername(name))[1]=auth.uid()::text AND public.elt_sales_role('sales person')) OR (public.elt_sales_role('sales admin') AND EXISTS(SELECT 1 FROM public.sales_vehicle_requests r WHERE name IN (r.quotation_path,r.payment_path)))));
DROP POLICY IF EXISTS elt_request_doc_insert_guard ON storage.objects;
CREATE POLICY elt_request_doc_insert_guard ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (bucket_id <> 'sales-request-documents' OR ((storage.foldername(name))[1]=auth.uid()::text AND public.elt_sales_role('sales person')));
DROP POLICY IF EXISTS elt_request_doc_update_guard ON storage.objects;
CREATE POLICY elt_request_doc_update_guard ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated USING (bucket_id <> 'sales-request-documents') WITH CHECK (bucket_id <> 'sales-request-documents');
DROP POLICY IF EXISTS elt_request_doc_delete_guard ON storage.objects;
CREATE POLICY elt_request_doc_delete_guard ON storage.objects AS RESTRICTIVE FOR DELETE TO authenticated USING (bucket_id <> 'sales-request-documents');
DROP POLICY IF EXISTS elt_request_doc_anon_guard ON storage.objects;
CREATE POLICY elt_request_doc_anon_guard ON storage.objects AS RESTRICTIVE FOR ALL TO anon USING (bucket_id <> 'sales-request-documents') WITH CHECK (bucket_id <> 'sales-request-documents');
COMMIT;
