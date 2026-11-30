BEGIN;
ALTER TABLE public.pdi_cases ADD COLUMN IF NOT EXISTS planning_body_days integer NOT NULL DEFAULT 0 CHECK (planning_body_days BETWEEN 0 AND 365);
ALTER TABLE public.pdi_cases ADD COLUMN IF NOT EXISTS planning_fitments boolean NOT NULL DEFAULT false;
ALTER TABLE public.pdi_cases ADD COLUMN IF NOT EXISTS planning_completion_date date;
CREATE OR REPLACE FUNCTION public.elt_planning_completion(p_arrival date,p_days integer) RETURNS date LANGUAGE plpgsql IMMUTABLE STRICT AS $$
DECLARE d date:=p_arrival; n integer:=p_days;
BEGIN
 WHILE n>0 LOOP
 d:=d+1;
 IF extract(isodow from d)<6 THEN n:=n-1; END IF;
 END LOOP;
 RETURN d;
END $$;
CREATE OR REPLACE FUNCTION public.elt_refresh_planning_completion() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 NEW.planning_completion_date:=public.elt_planning_completion(COALESCE(NEW.received_at::date,NEW.oem_eta::date),5+NEW.planning_body_days+CASE WHEN NEW.planning_fitments THEN 2 ELSE 0 END);
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS elt_refresh_planning_completion ON public.pdi_cases;
CREATE TRIGGER elt_refresh_planning_completion BEFORE INSERT OR UPDATE OF oem_eta,received_at,planning_body_days,planning_fitments ON public.pdi_cases FOR EACH ROW EXECUTE FUNCTION public.elt_refresh_planning_completion();
COMMIT;
