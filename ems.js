/* =========================================================
   ELT VEHICLE SUITE
   EMS OPERATIONS MODULE v1.0

   SECTION 1
   SUPABASE CONNECTION + AUTHENTICATION
========================================================= */


/* =========================================================
   SUPABASE CONFIGURATION
========================================================= */

const SUPABASE_URL =
    'https://upkmtznkhfbwadofaxno.supabase.co';

const SUPABASE_KEY =
    'sb_publishable_Al-SumF_BuGOzzwpIX_yBw_LwGJUYet';

const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );


/* =========================================================
   APPLICATION STATE
========================================================= */

let emsSession = null;
let emsUserProfile = null;
let emsCases = [];
let emsSelectedCase = null;


/* =========================================================
   DOM REFERENCES
========================================================= */

const emsApplication =
    document.getElementById('emsApplication');

const emsLoginMessage =
    document.getElementById('emsLoginMessage');

const signedInUser =
    document.getElementById('signedInUser');

const signOutButton =
    document.getElementById('emsLogoutButton');


/* =========================================================
   LOGIN MESSAGE
========================================================= */

function setEmsLoginMessage(
    message,
    isError = false
) {

    if (!emsLoginMessage) return;

    emsLoginMessage.textContent =
        message || '';

    emsLoginMessage.classList.toggle(
        'hidden',
        !message
    );

    emsLoginMessage.classList.toggle(
        'error',
        Boolean(isError)
    );
}


/* =========================================================
   LOAD USER PROFILE
========================================================= */

async function loadEmsUserProfile() {

    if (!emsSession?.user?.id) {
        const {data:{user},error:authError}=await supabaseClient.auth.getUser();
        if(!authError&&user) emsSession={user};
    }
    if (!emsSession?.user?.id) {

        emsUserProfile = null;

        return false;
    }

    const {
        data,
        error
    } =
        await supabaseClient
            .from('user_profiles')
            .select(
                `
                user_id,
                full_name,
                email,
                roles,
                is_admin,
                is_active
                `
            )
            .eq(
                'user_id',
                emsSession.user.id
            )
            .single();

    if (error) {

        console.error(
            'Could not load EMS user profile:',
            error
        );

        emsUserProfile = null;

        return false;
    }

    if (!data?.is_active) {

        console.error(
            'EMS user profile is inactive.'
        );

        emsUserProfile = null;

        return false;
    }

    emsUserProfile = data;
    if (emsCases.length) renderEmsDashboard();
    return true;
}


/* =========================================================
   DISPLAY SIGNED-IN USER
========================================================= */

function updateEmsSignedInUser() {

    if (!signedInUser) return;

    if (!emsUserProfile) {

        signedInUser.textContent =
            emsSession?.user?.email
                ? `Signed in: ${emsSession.user.email}`
                : 'Not signed in';

        return;
    }

    const roles =
        emsUserProfile.roles || [];

    const accessText =
        emsUserProfile.is_admin
            ? 'Administrator'
            : roles.join(', ');

    signedInUser.textContent =
        `${emsUserProfile.full_name} · ${accessText}`;
}


/* =========================================================
   SHOW EMS APPLICATION
========================================================= */

function showEmsApplication() {

    if (!emsApplication) {

        console.error(
            'emsApplication element was not found.'
        );

        return;
    }

    emsApplication.classList.remove(
        'hidden'
    );

    setEmsLoginMessage('');
}


/* =========================================================
   HIDE EMS APPLICATION
========================================================= */

function hideEmsApplication() {

    if (!emsApplication) return;

    emsApplication.classList.add(
        'hidden'
    );
}


/* =========================================================
   SIGN OUT
========================================================= */

async function signOutEmsUser() {

    const {
        error
    } =
        await supabaseClient.auth.signOut();

    if (error) {

        console.error(
            'EMS sign-out failed:',
            error
        );

        alert(
            'Unable to sign out.'
        );

        return;
    }

    window.location.href =
        'index.html';
}


if (signOutButton) {

    signOutButton.onclick =
        signOutEmsUser;
}


/* =========================================================
   INITIALISE EMS MODULE
========================================================= */

async function initialiseEmsModule() {}

/* =========================================================
   EMS BOOKING PANEL
========================================================= */

function openEmsBookingPanel() {
    const panel = document.getElementById('emsBookingPanel');

    if (!panel) {
        console.error('EMS booking panel not found.');
        return;
    }

    panel.classList.remove('hidden');

    const bookingDate = document.getElementById('emsBookingDate');

    if (bookingDate && !bookingDate.value) {
        const today = new Date();
        const localDate = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, '0'),
            String(today.getDate()).padStart(2, '0')
        ].join('-');

        bookingDate.value = localDate;
    }

    panel.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}


function closeEmsBookingPanel() {
    const panel = document.getElementById('emsBookingPanel');

    if (!panel) return;

    panel.classList.add('hidden');
}


/* ---------------------------------------------------------
   BOOKING PANEL BUTTON EVENTS
--------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {

    const newBookingButton =
        document.getElementById('newEmsBookingButton');

    const closeBookingButton =
        document.getElementById('closeEmsBookingButton');

    const cancelBookingButton =
        document.getElementById('cancelEmsBookingButton');


    if (newBookingButton) {
        newBookingButton.addEventListener(
            'click',
            openEmsBookingPanel
        );
    }


    if (closeBookingButton) {
        closeBookingButton.addEventListener(
            'click',
            closeEmsBookingPanel
        );
    }


    if (cancelBookingButton) {
        cancelBookingButton.addEventListener(
            'click',
            closeEmsBookingPanel
        );
    }
    });
/* ---------------------------------------------------------
   EMS SIGNED-IN USER DISPLAY
--------------------------------------------------------- */

async function loadEmsSignedInUser() {
    const signedInUser = document.getElementById('signedInUser');

    if (!signedInUser) return;

    try {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) {
            console.error('EMS session error:', error);
            signedInUser.textContent = 'User';
            return;
        }

        const user = data?.session?.user;

        if (!user) {
            signedInUser.textContent = 'Not signed in';
            return;
        }

        const fullName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email?.split('@')[0] ||
            'User';

        const role =
            user.user_metadata?.role ||
            user.app_metadata?.role ||
            'Administrator';

        signedInUser.textContent = `${fullName} · ${role}`;

    } catch (error) {
        console.error('EMS user display error:', error);
        signedInUser.textContent = 'User';
    }
}

document.addEventListener('DOMContentLoaded', loadEmsSignedInUser);
/* =========================================================
   EMS BOOKING FORM
   Create new EMS case
========================================================= */

const emsBookingForm = document.getElementById('emsBookingForm');

if (emsBookingForm) {
    emsBookingForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        console.log('EMS booking form submitted');

        const registration =
            document.getElementById('emsRegistration')?.value.trim() || '';

        const vin =
            document.getElementById('emsVin')?.value.trim() || '';

        const make =
    document.getElementById('emsVehicleMake')?.value.trim() || '';

const model =
    document.getElementById('emsVehicleModel')?.value.trim() || '';

        const customer =
            document.getElementById('emsCustomer')?.value.trim() || '';

        const contactPerson =
            document.getElementById('emsContactPerson')?.value.trim() || '';

        const contactNumber =
            document.getElementById('emsContactNumber')?.value.trim() || '';

        const jobCard =
            document.getElementById('emsJobCard')?.value.trim() || '';

        const bookingDate =
            document.getElementById('emsBookingDate')?.value || '';

        const expectedArrival =
            document.getElementById('emsExpectedArrival')?.value || '';

        const workDescription =
            document.getElementById('emsWorkDescription')?.value.trim() || '';

        const notes =
            document.getElementById('emsBookingNotes')?.value.trim() || '';
        const preAuthNumber = document.getElementById('emsPreAuthNumber')?.value.trim() || '';

       try {
    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError) {
        throw sessionError;
    }

    const user = sessionData?.session?.user;

    if (!user) {
        throw new Error('No authenticated user found.');
    }

    // Generate EMS number
    const today = new Date();
    const datePart =
        today.getFullYear().toString() +
        String(today.getMonth() + 1).padStart(2, '0') +
        String(today.getDate()).padStart(2, '0');

    const randomPart =
        String(Math.floor(Math.random() * 900) + 100);

    const emsNo = `EMS-${datePart}-${randomPart}`;

    const newCase = {
        ems_no: emsNo,
        vin: vin,
        registration_no: registration || null,

        vehicle_make: make,
        vehicle_model: model,

        customer_name: customer,
        contact_person: contactPerson || null,
        contact_number: contactNumber || null,

        job_card_no: jobCard || null,

        booking_date: bookingDate,
        expected_arrival: expectedArrival || null,

        booking_details: workDescription,
        pre_auth_number: preAuthNumber || null,
        notes: notes || null,

        workflow_status: 'In Progress',
        current_phase: 1,
        current_step: 1,

        started_at: new Date().toISOString(),
        current_step_started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),

        created_by: user.id
    };

    console.log('Creating EMS case:', newCase);

    const { data, error } = await supabaseClient
        .from('ems_cases')
        .insert([newCase])
        .select()
        .single();

    if (error) {
        throw error;
    }

    console.log('EMS CASE CREATED:', data);

    alert(`EMS Booking ${data.ems_no} created successfully.`);

    emsBookingForm.reset();

    closeEmsBookingPanel();

} catch (error) {
    console.error('EMS booking creation failed:', error);

    alert(
        'EMS booking could not be created.\n\n' +
        (error.message || 'Unknown error')
    );
}
});
}

/* ============================================================
   SECTION 8
   EMS DASHBOARD DATA LOADER
============================================================ */

async function loadEmsCases() {
    console.log('Loading EMS cases from Supabase...');

    try {
     const {data:{session},error:sessionError}=await supabaseClient.auth.getSession();
     if(sessionError)throw sessionError;
     if(!session){
       const body=document.getElementById('emsDashboardBody');
       if(body)body.innerHTML='<tr><td colspan="8" class="empty-table">Not signed in. Please sign in to ELT Vehicle Suite, then return to EMS and refresh.</td></tr>';
       const msg=document.getElementById('signedInUser');if(msg)msg.textContent='Not signed in';
       return;
     }
     const { data, error } = await supabaseClient
    .from('ems_cases')
    .select('*');

        if (error) {
            throw error;
        }

        emsCases = data || [];
        await emsLoadStepProgress();

        console.log('EMS CASES LOADED:', emsCases);
        renderEmsDashboard();

    } catch (error) {
        console.error('Failed to load EMS cases:', error);
        const body=document.getElementById('emsDashboardBody');
        if(body)body.innerHTML='<tr><td colspan="8" class="empty-table">EMS data could not be loaded. Please check your sign-in and refresh. Details: '+emsEscape(error.message||'Unknown error')+'</td></tr>';
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    await loadEmsUserProfile();
    if (!await window.eltModuleGuard(supabaseClient,'ems',emsSession?.user?.id)) { if (!emsUserProfile) location.replace('pdi.html'); return; }
    updateEmsSignedInUser();
    await loadEmsCases();
});

/* Client-facing EMS status is derived from phase and completed Phase 3 steps.
   Phase 3 step 6 = authorisation received. Do not infer from imported source labels. */
let emsStepProgress = new Map();
async function emsLoadStepProgress(){
  emsStepProgress=new Map();
  const ids=emsCases.map(c=>c.id);
  if(!ids.length)return;
  for(let offset=0;offset<ids.length;offset+=150){
    const {data,error}=await supabaseClient.from('ems_step_events')
      .select('ems_case_id,step_key').in('ems_case_id',ids.slice(offset,offset+150));
    if(error){console.warn('EMS step progress unavailable:',error.message);return;}
    for(const row of data||[]){
      const key=String(row.ems_case_id);
      if(!emsStepProgress.has(key))emsStepProgress.set(key,new Set());
      emsStepProgress.get(key).add(row.step_key);
    }
  }
}
function emsClientStatus(c,keys){
  const phase=Number(c.current_phase||1);
  if(phase>=4)return 'Complete';
  if(phase<=2)return 'In Assessment';
  const done=keys||emsStepProgress.get(String(c.id))||new Set();
  return done.has('authorised')?'Auth Received / In Progress':'Awaiting Auth';
}
/* ============================================================
   EMS DASHBOARD RENDERING
============================================================ */

function renderEmsDashboard() {
    const dashboardBody = document.getElementById('emsDashboardBody');

    const activeCount = document.getElementById('emsActiveCount');
    const phase1Count = document.getElementById('emsPhase1Count');
    const phase2Count = document.getElementById('emsPhase2Count');
    const phase3Count = document.getElementById('emsPhase3Count');
    const phase4Count = document.getElementById('emsPhase4Count');

    if (!dashboardBody) {
        console.error('EMS dashboard body not found.');
        return;
    }

    const activeCases = emsCases.filter(
        item => !['completed','released','collected','archived','deleted'].includes(String(item.workflow_status||'').trim().toLowerCase())
    );

    // Update dashboard counters
    if (activeCount) {
        activeCount.textContent = activeCases.length;
    }

    if (phase1Count) {
        phase1Count.textContent =
            activeCases.filter(item => Number(item.current_phase) === 1).length;
    }

    if (phase2Count) {
        phase2Count.textContent =
            activeCases.filter(item => Number(item.current_phase) === 2).length;
    }

    if (phase3Count) {
        phase3Count.textContent =
            activeCases.filter(item => Number(item.current_phase) === 3).length;
    }

    if (phase4Count) {
        phase4Count.textContent =
            activeCases.filter(item => Number(item.current_phase) === 4).length;
    }

    // Search the active vehicle list without changing phase KPI totals.
    const searchTerm = String(
        document.getElementById('emsSearchInput')?.value || ''
    ).trim().toLowerCase();
    const visibleCases = activeCases.filter(item =>
        !searchTerm || [
            item.registration_no, item.vin, item.job_card_no,
            item.ems_no, item.customer_name, item.workflow_status, item.pre_auth_number, item.booking_details
        ].some(value => String(value ?? '').toLowerCase().includes(searchTerm))
    );

    // Empty state
    if (visibleCases.length === 0) {
        dashboardBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    ${searchTerm ? 'No vehicles match your search.' : 'No active EMS vehicles.'}
                </td>
            </tr>
        `;
        return;
    }

    // Render vehicle rows
    dashboardBody.innerHTML = visibleCases.map(item => {

        const bookingDate = item.booking_date
            ? new Date(item.booking_date + 'T00:00:00').toLocaleDateString('en-ZA')
            : '-';

        const startDate = item.started_at
            ? new Date(item.started_at)
            : null;

        const daysInProgress = startDate
            ? Math.max(
                0,
                Math.floor(
                    (Date.now() - startDate.getTime()) /
                    (1000 * 60 * 60 * 24)
                )
            )
            : 0;

        return `
            <tr>
                <td>${item.registration_no || '-'}</td>
                <td>${item.vin || '-'}</td>
                <td>${item.job_card_no || '-'}</td>
                <td>${bookingDate}</td>
                <td>Phase ${item.current_phase || 1}</td>
                <td>${emsEscape(emsClientStatus(item))}</td>
                <td>${daysInProgress}</td>
                <td>
                    <button
                        type="button"
                        class="secondary-button"
                        data-ems-id="${item.id}"
                    >
                        View
                    </button>
                    ${emsUserProfile?.is_admin?'<button type="button" class="ems-archive-button" data-ems-archive="'+item.id+'">Delete</button>':''}
                </td>
            </tr>
        `;
    }).join('');

    console.log('EMS dashboard rendered:', visibleCases.length);
}
/* ============================================================
   EMS VEHICLE WORKFLOW
============================================================ */
function renderEmsPhase1(caseData) {

    const arrivalButton =
        document.getElementById('confirmEmsArrivalButton');

    const arrivalStatusText =
        document.getElementById('emsArrivalStatusText');

    const jobCardStep =
        document.getElementById('emsStepJobCard');

    const jobCardInput =
        document.getElementById('emsActualJobCard');

    const jobCardButton =
        document.getElementById('confirmEmsJobCardButton');

    const jobCardStatusText =
        document.getElementById('emsJobCardStatusText');
     const phase1StatusBadge =
    document.getElementById('emsPhase1Status');

    if (!arrivalButton || !jobCardStep || !jobCardInput || !jobCardButton) {
        console.warn('EMS Phase 1 controls not found.');
        return;
    }

    const vehicleArrived = Boolean(caseData.vehicle_arrived_at);
    const jobCardOpened = Boolean(caseData.job_card_opened_at);

    /* ==========================================
   PHASE 1 STATUS BADGE
========================================== */

if (phase1StatusBadge) {

    phase1StatusBadge.classList.remove(
        'awaiting',
        'received',
        'completed'
    );

    if (jobCardOpened) {
        phase1StatusBadge.textContent = 'Job Card Opened';
        phase1StatusBadge.classList.add('completed');

    } else if (vehicleArrived) {
        phase1StatusBadge.textContent = 'Vehicle Received';
        phase1StatusBadge.classList.add('received');

    } else {
        phase1StatusBadge.textContent = 'Awaiting Vehicle';
        phase1StatusBadge.classList.add('awaiting');
    }
}

    /* ==========================================
       STEP 2 — VEHICLE ARRIVAL
       ========================================== */

    if (vehicleArrived) {

        arrivalButton.disabled = true;
        arrivalButton.textContent = '✓ Vehicle Arrived';

        if (arrivalStatusText) {
            arrivalStatusText.textContent =
                'Vehicle arrival confirmed.';
        }

    } else {

        arrivalButton.disabled = false;
        arrivalButton.textContent = 'Confirm Vehicle Arrived';

        if (arrivalStatusText) {
            arrivalStatusText.textContent =
                'Waiting for vehicle arrival.';
        }
    }


    /* ==========================================
       STEP 3 — JOB CARD / REPAIR ORDER
       ========================================== */

    if (vehicleArrived && !jobCardOpened) {

        jobCardStep.classList.remove('locked');

        jobCardInput.disabled = false;
        jobCardButton.disabled = false;

        jobCardButton.textContent =
            'Confirm Job Card Opened';

        if (jobCardStatusText) {
            jobCardStatusText.textContent =
                'Vehicle received. Enter the Repair Order / Job Card number.';
        }

    } else if (jobCardOpened) {

        jobCardStep.classList.remove('locked');

        jobCardInput.value =
            caseData.job_card_no || '';

        jobCardInput.disabled = true;
        jobCardButton.disabled = true;

        jobCardButton.textContent =
            '✓ Job Card Opened';

        if (jobCardStatusText) {
            jobCardStatusText.textContent =
                `Job Card ${caseData.job_card_no || ''} opened successfully.`;
        }

    } else {

        jobCardStep.classList.add('locked');

        jobCardInput.disabled = true;
        jobCardButton.disabled = true;

        jobCardButton.textContent =
            'Confirm Job Card Opened';

        if (jobCardStatusText) {
            jobCardStatusText.textContent =
                'Available after vehicle arrival is confirmed.';
        }
    }
}
function openEmsWorkflow(emsId) {

    const selectedCase = emsCases.find(
        item => String(item.id) === String(emsId)
    );

    if (!selectedCase) {
        console.error('EMS case not found:', emsId);
        return;
    }
    // Store the selected EMS case for workflow actions
emsSelectedCase = selectedCase;
 const archiveWorkflowButton=document.getElementById('emsArchiveWorkflowButton');
 if(archiveWorkflowButton){
  archiveWorkflowButton.classList.remove('hidden');
  archiveWorkflowButton.disabled=false;
  archiveWorkflowButton.title='Archive vehicle (administrator permission required)';
  archiveWorkflowButton.dataset.emsArchive=selectedCase.id;
 }

    console.log('Opening EMS workflow:', selectedCase);

    const workflowSection =
        document.getElementById('emsWorkflowSection');

    document.getElementById('emsWorkflowTitle').textContent =
        selectedCase.registration_no ||
        selectedCase.vin ||
        'EMS Vehicle';

    document.getElementById('emsWorkflowNumber').textContent =
        selectedCase.ems_no || 'EMS Case';

    document.getElementById('emsWorkflowRegistration').textContent =
        selectedCase.registration_no || '-';

    document.getElementById('emsWorkflowVin').textContent =
        selectedCase.vin || '-';

    document.getElementById('emsWorkflowJobCard').textContent =
        selectedCase.job_card_no || '-';
    const editJobButton=document.getElementById('emsEditJobNumberButton');
    if(editJobButton) editJobButton.classList.remove('hidden');

    document.getElementById('emsWorkflowCustomer').textContent =
        selectedCase.customer_name || '-';

    document.getElementById('emsWorkflowPhase').textContent =
        `Phase ${selectedCase.current_phase || 1}`;

   document.getElementById('emsWorkflowStatus').textContent = emsClientStatus(selectedCase);
   const authInput=document.getElementById('emsWorkflowAuthNumber');
   if(authInput)authInput.value=selectedCase.pre_auth_number||'';
   const authMessage=document.getElementById('emsAuthSaveMessage');
   if(authMessage)authMessage.textContent='Changes are saved to the vehicle record.';

/* Render current EMS phase */
renderEmsPhase1(selectedCase);

// ============================================
// DISPLAY CORRECT EMS PHASE
// ============================================

const phase1Workflow =
    document.getElementById('emsPhase1Workflow');

const phase2Workflow =
    document.getElementById('emsPhase2Workflow');

// Hide both first
if (phase1Workflow) {
    phase1Workflow.classList.add('hidden');
}

if (phase2Workflow) {
    phase2Workflow.classList.add('hidden');
}

// Show the phase stored on the EMS case
const currentPhase = Number(selectedCase.current_phase || 1);

if (currentPhase === 1) {

    if (phase1Workflow) {
        phase1Workflow.classList.remove('hidden');
    }

    renderEmsPhase1(selectedCase);

} else if (currentPhase === 2) {

    if (phase2Workflow) {
        phase2Workflow.classList.remove('hidden');
    }

}

workflowSection.classList.remove('hidden');
    renderEmsStepTracker(selectedCase).catch(console.error);
    workflowSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}


function closeEmsWorkflow() {

    const workflowSection =
        document.getElementById('emsWorkflowSection');

    if (workflowSection) {
        workflowSection.classList.add('hidden');
    }
}
document.addEventListener('click', (event) => {

    const viewButton =
        event.target.closest('[data-ems-id]');

    if (viewButton) {
        openEmsWorkflow(
            viewButton.dataset.emsId
        );
    }

});


document.addEventListener('DOMContentLoaded', () => {

    const closeWorkflowButton =
        document.getElementById('closeEmsWorkflowButton');

    if (closeWorkflowButton) {
        closeWorkflowButton.addEventListener(
            'click',
            closeEmsWorkflow
        );
    }

});
/* =========================================================
   EMS PHASE 1
   VEHICLE ARRIVAL
========================================================= */

const confirmEmsArrivalButton =
    document.getElementById('confirmEmsArrivalButton');

if (confirmEmsArrivalButton) {

    confirmEmsArrivalButton.addEventListener('click', async () => {

        if (!emsSelectedCase) {
            alert('No EMS vehicle selected.');
            return;
        }

        const confirmed = confirm(
            `Confirm that ${emsSelectedCase.registration_no || emsSelectedCase.vin} has arrived?`
        );

        if (!confirmed) return;

        try {

            confirmEmsArrivalButton.disabled = true;
            confirmEmsArrivalButton.textContent = 'Confirming...';

            /* Get signed-in user */
            const {
                data: { user },
                error: userError
            } = await supabaseClient.auth.getUser();

            if (userError) throw userError;

            if (!user) {
                throw new Error('No signed-in user found.');
            }

            const arrivalTime = new Date().toISOString();

            /* Update EMS case */
            const { data, error } = await supabaseClient
                .from('ems_cases')
                .update({
                    vehicle_arrived_at: arrivalTime,
                    vehicle_arrived_by: user.id,
                    current_step: 2,
                    current_step_started_at: arrivalTime,
                    updated_at: arrivalTime
                })
                .eq('id', emsSelectedCase.id)
                .select()
                .single();

            if (error) throw error;

            console.log('EMS VEHICLE ARRIVAL CONFIRMED:', data);

            /* Update local selected case */
            emsSelectedCase = data;

            /* Refresh dashboard data */
            await loadEmsCases();

           /* Refresh workflow display */
             openEmsWorkflow(data.id);
            alert(
                `${data.registration_no || data.vin} arrival confirmed successfully.`
            );

        } catch (error) {

            console.error('EMS arrival confirmation failed:', error);

            alert(
                'Vehicle arrival could not be confirmed.\n\n' +
                (error.message || 'Unknown error')
            );

            confirmEmsArrivalButton.disabled = false;
            confirmEmsArrivalButton.textContent =
                'Confirm Vehicle Arrived';
        }
    });
}
/* ============================================================
   EMS PHASE 1
   JOB CARD / REPAIR ORDER OPENED
============================================================ */

const confirmEmsJobCardButton =
    document.getElementById('confirmEmsJobCardButton');

if (confirmEmsJobCardButton) {

    confirmEmsJobCardButton.addEventListener('click', async () => {

        if (!emsSelectedCase) {
            alert('No EMS vehicle selected.');
            return;
        }

        const jobCardInput =
            document.getElementById('emsActualJobCard');

        const jobCardNo =
            jobCardInput?.value.trim();

        if (!jobCardNo) {
            alert('Please enter the Repair Order / Job Card number.');
            return;
        }

        const confirmed = confirm(
            `Confirm Repair Order / Job Card ${jobCardNo}?`
        );

        if (!confirmed) return;

        try {

            confirmEmsJobCardButton.disabled = true;
            confirmEmsJobCardButton.textContent = 'Saving...';

            /* Get signed-in user */

            const {
                data: { user },
                error: userError
            } = await supabaseClient.auth.getUser();

            if (userError) throw userError;

            if (!user) {
                throw new Error('No signed-in user found.');
            }

            const jobCardTime = new Date().toISOString();

            /* Update EMS case */

            const { data, error } = await supabaseClient
                .from('ems_cases')
                .update({
                    job_card_no: jobCardNo,
                    job_card_opened_at: jobCardTime,
                    current_phase: 2,
                    current_step: 1,
                    current_step_started_at: jobCardTime,
                    updated_at: jobCardTime
                })
                .eq('id', emsSelectedCase.id)
                .select()
                .single();

            if (error) throw error;

            console.log(
                'EMS JOB CARD OPENED:',
                data
            );

            /* Update selected vehicle */

            emsSelectedCase = data;

            /* Reload dashboard */

            await loadEmsCases();

            /* Re-render workflow */

            openEmsWorkflow(data.id);

            alert(
                `Repair Order / Job Card ${jobCardNo} opened successfully.`
            );

        } catch (error) {

            console.error(
                'EMS job card confirmation failed:',
                error
            );

            alert(
                'Job Card could not be confirmed.\n\n' +
                (error.message || 'Unknown error')
            );

            confirmEmsJobCardButton.disabled = false;
            confirmEmsJobCardButton.textContent =
                'Confirm Job Card Opened';
        }
    });
}
/* =========================================================
   EMS PHASE 2
   FOREMAN CONFIRMS PHYSICAL RECEIPT OF JOB CARD
========================================================= */

document.addEventListener('click', async (event) => {

    const confirmForemanJobCardButton =
        event.target.closest('#confirmEmsForemanReceivedButton');

    if (!confirmForemanJobCardButton) return;
        if (!emsSelectedCase) {
            alert('No EMS vehicle selected.');
            return;
        }

        const confirmed = confirm(
            `Confirm that Job Card ${emsSelectedCase.job_card_no || ''} has been physically received by the Foreman?`
        );

        if (!confirmed) return;

        try {

            confirmForemanJobCardButton.disabled = true;
            confirmForemanJobCardButton.textContent = 'Confirming...';

            /* Get signed-in user */

            const {
                data: { user },
                error: userError
            } = await supabaseClient.auth.getUser();

            if (userError) throw userError;

            if (!user) {
                throw new Error('No signed-in user found.');
            }

            const receivedTime = new Date().toISOString();

            /* Update EMS case */

            const { data, error } = await supabaseClient
                .from('ems_cases')
                .update({
                    foreman_job_card_received_at: receivedTime,
                    foreman_job_card_received_by: user.id,
                    current_step: 2,
                    current_step_started_at: receivedTime,
                    updated_at: receivedTime
                })
                .eq('id', emsSelectedCase.id)
                .select()
                .single();

            if (error) throw error;

            console.log(
                'EMS JOB CARD RECEIVED BY FOREMAN:',
                data
            );

            /* Update selected EMS case */

            emsSelectedCase = data;

            /* Refresh dashboard */

            await loadEmsCases();

            /* Re-open workflow using updated record */

            openEmsWorkflow(data.id);

        } catch (error) {

            console.error(
                'EMS Foreman Job Card receipt failed:',
                error
            );

            alert(
                'Job Card receipt could not be confirmed.\n\n' +
                (error.message || 'Unknown error')
            );

            confirmForemanJobCardButton.disabled = false;
            confirmForemanJobCardButton.textContent =
                'Confirm Job Card Received';
                }

});
// Filter dashboard rows instantly while preserving phase totals.
document.addEventListener('input', event => {
    if (event.target?.id === 'emsSearchInput') renderEmsDashboard();
});

/* EMS phase dropdown, persisted audit steps and CSV reporting (TEST branch). */
const EMS_PHASE_STEPS = [
 ['1','booking','Vehicle booked'],['1','arrival','Vehicle arrives'],['1','jobcard','Job card opened'],
 ['2','foreman','Foreman receives job card'],['2','technician','Technician assigned'],
 ['3','assessed','Vehicle assessed'],['3','estimate','Estimate completed'],
 ['3','frontoffice','Estimate submitted to Front Office'],
 ['3','authrequest','Estimate submitted for authorisation'],
 ['3','assessor','Assessor required / not required'],
 ['3','authorised','Authorisation received (document required)'],
 ['3','repairsstart','Repairs in progress'],['3','repairsdone','Repairs completed'],
 ['3','qc','Quality control passed'],['3','handover','Job card handed to Front Office'],
 ['3','accepted','Job card accepted by Front Office'],
 ['3','invoiced','Job card invoiced (invoice number)'],
 ['4','released','Vehicle released (release note required)'],
 ['4','signed','Signed invoice / proof attached']
];

// Respect legacy workflow timestamps; never force users to repeat completed actions.
function emsLegacyStepDone(c,key){
 return Boolean((key==='booking'&&c.booking_date)||
 (key==='arrival'&&c.vehicle_arrived_at)||
 (key==='jobcard'&&c.job_card_opened_at)||
 (key==='foreman'&&c.foreman_job_card_received_at));
}
const emsEscape = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function renderEmsStepTracker(c){
 const panel=document.getElementById('emsStepTracker'), body=document.getElementById('emsStepTrackerBody');
 if(!panel||!body)return;
 panel.classList.remove('hidden');
 const {data,error}=await supabaseClient.from('ems_step_events')
   .select('step_key,completed_at,notes,attachment_path').eq('ems_case_id',c.id);
 if(error){body.textContent='Step history unavailable: '+error.message+' (TEST migration required).';return;}
 const events=data||[];
 body.innerHTML=[1,2,3,4].map(phase=>{
  const steps=EMS_PHASE_STEPS.filter(x=>Number(x[0])===phase);
  const completed=steps.filter(x=>events.some(e=>e.step_key===x[1])||emsLegacyStepDone(c,x[1])).length;
  const active=phase===Number(c.current_phase||1);
  const phaseName=['Booking & Receiving','Workshop Control','Assessment, Authorisation & Repairs','Final Close-Out'][phase-1];
  return `<details class="ems-tracker-phase ${active?'is-current':''}" ${active?'open':''}>
    <summary class="ems-tracker-summary">
      <span class="ems-tracker-phase-number">${String(phase).padStart(2,'0')}</span>
      <span class="ems-tracker-phase-title"><strong>Phase ${phase}</strong><span>${phaseName}</span></span>
      <span class="ems-tracker-progress">${completed} / ${steps.length} complete</span>
      <span class="ems-tracker-chevron" aria-hidden="true">⌄</span>
    </summary>
    <div class="ems-tracker-list">
      ${steps.map(([_,key,label],index)=>{
        const event=events.find(e=>e.step_key===key);
        const done=Boolean(event||emsLegacyStepDone(c,key));
        return `<div class="ems-tracker-row ${done?'is-done':''}">
          <span class="ems-tracker-index">${done?'✓':index+1}</span>
          <div class="ems-tracker-description">
            <strong>${emsEscape(label)}</strong>
            ${event?.notes?'<p>'+emsEscape(event.notes)+'</p>':''}
            ${event?.completed_at?'<small>Completed '+new Date(event.completed_at).toLocaleString('en-ZA')+'</small>':''}
          </div>
          <span class="ems-tracker-status ${done?'is-done':''}">${done?'Completed':'Outstanding'}</span>
          <div class="ems-tracker-actions">
            ${event?.attachment_path?'<button type="button" class="secondary-button" data-ems-file="'+emsEscape(event.attachment_path)+'">View document</button>':''}
            ${!done&&active&&['authorised','released','signed'].includes(key)?'<label class="ems-step-file-label">Attach document <input type="file" data-ems-attachment="'+key+'" accept=".pdf,.jpg,.jpeg,.png,.webp" aria-label="Attach supporting document for '+emsEscape(label)+'"></label><span class="ems-step-file-name" data-ems-file-name="'+key+'">No file selected</span>':''}
            ${!done&&active?'<button type="button" class="secondary-button" data-ems-step="'+key+'">Complete step</button>':''}
          </div>
        </div>`;
      }).join('')}
    </div>
  </details>`;
 }).join('');
}
document.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-ems-step]');if(!btn||!emsSelectedCase)return;
 const key=btn.dataset.emsStep;
 
 const stepDef=EMS_PHASE_STEPS.find(x=>x[1]===key);
 const phase=Number(stepDef?.[0]);
 if(phase!==Number(emsSelectedCase.current_phase||1)){alert('Complete the current phase first.');return;}
 const note=prompt('Completion notes / reference (Cancel to stop):');if(note===null)return;
 const requiresFile=['authorised','released','signed'].includes(key);
 let attachmentPath=null;
 if(requiresFile){
  const file=document.querySelector('[data-ems-attachment="'+key+'"]')?.files?.[0];
  if(!file){alert('Please attach the required authorisation or release document before completing this step.');return;}
  const extension=file.name.split('.').pop().toLowerCase();
  if(!['pdf','jpg','jpeg','png','webp'].includes(extension)||file.size>10485760){
   alert('Please select a PDF or image smaller than 10 MB.');return;
  }
  const {data:{user},error:authError}=await supabaseClient.auth.getUser();
  if(authError||!user){alert('Please sign in.');return;}
  attachmentPath=String(emsSelectedCase.id)+'/'+key+'/'+crypto.randomUUID()+'.'+extension;
  const {error:uploadError}=await supabaseClient.storage.from('ems-supporting-documents')
   .upload(attachmentPath,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(uploadError){alert('Document upload failed: '+uploadError.message);return;}
 }
 if(['technician','invoiced'].includes(key)&&!note.trim()){alert('Technician name or invoice number is required.');return;}
 btn.disabled=true;
 try{
 const {data:{user},error:authError}=await supabaseClient.auth.getUser();
 if(authError||!user)throw authError||new Error('Please sign in');
 const {error}=await supabaseClient.from('ems_step_events').insert({
  ems_case_id:emsSelectedCase.id,step_key:key,notes:note,completed_by:user.id,attachment_path:attachmentPath
 });
 if(error)throw error;
 const phaseSteps=EMS_PHASE_STEPS.filter(x=>Number(x[0])===phase);
 const {data:recorded,error:readError}=await supabaseClient.from('ems_step_events')
 .select('step_key').eq('ems_case_id',emsSelectedCase.id);
 if(readError)throw readError;
 const finished=new Set((recorded||[]).map(x=>x.step_key));
 const phaseComplete=phaseSteps.every(x=>finished.has(x[1])||emsLegacyStepDone(emsSelectedCase,x[1]));
 if(phaseComplete&&phase===4){
   const {error:closeError}=await supabaseClient.from('ems_cases')
    .update({workflow_status:'Completed',updated_at:new Date().toISOString()})
    .eq('id',emsSelectedCase.id).eq('current_phase',4);
   if(closeError)throw new Error('Step saved, but case close-out failed: '+closeError.message);
 }
 if(phaseComplete&&phase<4){
   const timestamp=new Date().toISOString();
   const {data:updated,error:updateError}=await supabaseClient.from('ems_cases')
   .update({current_phase:phase+1,current_step:1,current_step_started_at:timestamp,updated_at:timestamp})
   .eq('id',emsSelectedCase.id).eq('current_phase',phase).select().single();
   if(updateError)throw new Error('Step saved, but phase progression failed: '+updateError.message);
   emsSelectedCase=updated;
 }
 await loadEmsCases();
 openEmsWorkflow(emsSelectedCase.id);
 }catch(err){alert('Unable to save step: '+err.message);btn.disabled=false;}
});
document.getElementById('emsSaveAuthNumber')?.addEventListener('click',async event=>{
 const button=event.currentTarget;
 if(!emsSelectedCase)return;
 const value=document.getElementById('emsWorkflowAuthNumber')?.value.trim()||'';
 button.disabled=true;
 try{
  const {data,error}=await supabaseClient.from('ems_cases')
    .update({pre_auth_number:value||null,updated_at:new Date().toISOString()})
    .eq('id',emsSelectedCase.id).select().single();
  if(error)throw error;
  emsSelectedCase=data;
  await loadEmsCases();
  openEmsWorkflow(data.id);
  document.getElementById('emsAuthSaveMessage').textContent='Authorisation reference saved successfully.';
 }catch(error){alert('Unable to save authorisation reference: '+error.message);}
 finally{button.disabled=false;}
});

/* Client-ready Excel report, with title, metadata, useful columns and filters. */
document.getElementById('downloadEmsReportButton')?.addEventListener('click',async()=>{
 const button=document.getElementById('downloadEmsReportButton');
 button.disabled=true;
 try{
  if(!window.ExcelJS)throw Error('Excel report styling library did not load. Check your internet connection and refresh.');
  const {data:history,error}=await supabaseClient.from('ems_step_events')
    .select('ems_case_id,step_key,completed_at');
  if(error)throw error;
  const events=new Map();
  for(const row of history||[]){
    const id=String(row.ems_case_id);
    if(!events.has(id))events.set(id,[]);
    events.get(id).push(row);
  }
  const headers=['EMS Reference','Registration','VIN','Job Card','Customer',
    'Booking Date','Reason for Booking','Pre-Auth / Auth Number','Phase',
    'Client Status','Days Open','Completed Steps','Outstanding Steps','Next Action','Last Update'];
  const active=emsCases.filter(c=>!['archived','deleted'].includes(String(c.workflow_status||'').toLowerCase()));
  const rows=active.map(c=>{
    const entries=events.get(String(c.id))||[];
    const done=new Set(entries.map(e=>e.step_key));
    const complete=EMS_PHASE_STEPS.filter(x=>done.has(x[1])||emsLegacyStepDone(c,x[1]));
    const outstanding=EMS_PHASE_STEPS.filter(x=>!done.has(x[1])&&!emsLegacyStepDone(c,x[1]));
    const age=c.started_at?Math.max(0,Math.floor((Date.now()-new Date(c.started_at))/86400000)):'';
    const last=entries.map(e=>e.completed_at).filter(Boolean).sort().at(-1)||c.updated_at||'';
    return [c.ems_no,c.registration_no,c.vin,c.job_card_no,c.customer_name,
      c.booking_date,c.booking_details,c.pre_auth_number,Number(c.current_phase||1),
      emsClientStatus(c,done),age,complete.length,outstanding.length,
      outstanding[0]?.[2]||'None',last];
  });
  const safe=v=>typeof v==='string'&&/^[=+@]/.test(v.trim())?"'"+v:v??'';
  const date=new Date().toISOString().slice(0,10);
  const wb=new ExcelJS.Workbook();
  wb.creator='ELT Group (PTY) Ltd';
  wb.subject='EMS Vehicle Status Report';
  wb.title='ELT EMS Client Status Report';
  wb.created=new Date();
  const ws=wb.addWorksheet('EMS Client Report',{views:[{state:'frozen',ySplit:9,xSplit:0,activeCell:'A10'}],properties:{defaultRowHeight:20}});
  const navy='123451',blue='164A72',pale='EDF3F8',white='FFFFFF',slate='52687D',line='DDE6EF';
  const fill=color=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+color}});
  const widths=[21,17,26,18,29,17,55,28,10,30,13,19,21,40,24];
  ws.columns=widths.map(width=>({width}));
  ws.mergeCells('A1:O2');
  const title=ws.getCell('A1');
  title.value='ELT GROUP (PTY) LTD   |   EMS VEHICLE STATUS REPORT';
  title.fill=fill(navy);
  title.font={name:'Aptos Display',size:19,bold:true,color:{argb:'FF'+white}};
  title.alignment={vertical:'middle',horizontal:'left',indent:1};
  ws.getRow(1).height=28;ws.getRow(2).height=25;
  ws.mergeCells('A3:E3');ws.getCell('A3').value='CLIENT OPERATIONS  /  VEHICLE PROGRESS';
  ws.mergeCells('F3:J3');ws.getCell('F3').value='REPORT DATE  '+date;
  ws.mergeCells('K3:O3');ws.getCell('K3').value='VEHICLES REPORTED  '+rows.length;
  for(const address of ['A3','F3','K3']){
    const c=ws.getCell(address);c.fill=fill(blue);c.font={name:'Aptos',size:11,bold:true,color:{argb:'FF'+white}};
    c.alignment={vertical:'middle',indent:1};
  }
  ws.getRow(3).height=30;
  ws.mergeCells('A5:O5');
  ws.getCell('A5').value='STATUS OVERVIEW';
  ws.getCell('A5').font={name:'Aptos',size:12,bold:true,color:{argb:'FF'+navy}};
  ws.getRow(5).height=25;
  const statuses=['In Assessment','Awaiting Auth','Auth Received / In Progress','Complete'];
  const counts=statuses.map(status=>rows.filter(row=>row[9]===status).length);
  const ranges=[['A6:C7',0,'E7F0F9','245D8C'],['D6:F7',1,'FFF1E1','9C5700'],['G6:K7',2,'E6F3EB','1D6C42'],['L6:O7',3,'E9ECF5','384C82']];
  for(const [range,i,bg,fg] of ranges){
    ws.mergeCells(range);
    const cell=ws.getCell(range.split(':')[0]);
    cell.value=statuses[i]+'   |   '+counts[i];
    cell.fill=fill(bg);
    cell.font={name:'Aptos',size:12,bold:true,color:{argb:'FF'+fg}};
    cell.alignment={horizontal:'center',vertical:'middle',wrapText:true};
  }
  ws.getRow(6).height=20;ws.getRow(7).height=23;
  ws.getRow(8).height=12;
  ws.getRow(9).values=headers;
  ws.getRow(9).height=34;
  ws.getRow(9).eachCell({includeEmpty:true},cell=>{
    cell.fill=fill(navy);
    cell.font={name:'Aptos',size:10,bold:true,color:{argb:'FF'+white}};
    cell.alignment={vertical:'middle',wrapText:true,indent:1};
    cell.border={bottom:{style:'medium',color:{argb:'FF'+blue}}};
  });
  for(let i=0;i<rows.length;i++){
    const row=ws.addRow(rows[i].map(safe));
    row.height=30;
    row.eachCell({includeEmpty:true},(cell,col)=>{
      cell.font={name:'Aptos',size:10,color:{argb:'FF'+navy}};
      cell.fill=fill(i%2===0?'FFFFFF':'F4F7FA');
      cell.alignment={vertical:'middle',wrapText:col===7||col===14,indent:1};
      cell.border={bottom:{style:'hair',color:{argb:'FF'+line}}};
    });
    for(const col of [1,2,3,4,5,6,7,8,10,14,15])row.getCell(col).numFmt='@';
    for(const col of [9,11,12,13])row.getCell(col).alignment={horizontal:'center',vertical:'middle'};
    const status=String(rows[i][9]||'');
    const colors={
      'In Assessment':['E7F0F9','245D8C'],
      'Awaiting Auth':['FFF1E1','9C5700'],
      'Auth Received / In Progress':['E6F3EB','1D6C42'],
      'Complete':['E9ECF5','384C82']
    };
    const [bg,fg]=colors[status]||['EDF3F8',navy];
    const statusCell=row.getCell(10);
    statusCell.fill=fill(bg);statusCell.font={name:'Aptos',size:10,bold:true,color:{argb:'FF'+fg}};
    statusCell.alignment={vertical:'middle',indent:1,wrapText:true};
  }
  ws.autoFilter={from:'A9',to:'O'+Math.max(9,9+rows.length)};
  ws.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,
    margins:{left:0.25,right:0.25,top:0.5,bottom:0.5,header:0.2,footer:0.2}};
  ws.headerFooter.oddFooter='ELT GROUP (PTY) LTD  •  EMS VEHICLE STATUS REPORT    |    Page &P of &N';
  ws.printTitlesRow='1:9';
  ws.printArea='A1:O'+Math.max(9,9+rows.length);
  const buffer=await wb.xlsx.writeBuffer();
  const url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const link=document.createElement('a');
  link.href=url;link.download='ELT_EMS_Client_Report_'+date+'.xlsx';
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
 }catch(error){alert('EMS report export failed: '+error.message);}
 finally{button.disabled=false;}
});

function emsChooseDocument(){
 return new Promise(resolve=>{
  const input=document.createElement('input');input.type='file';
  input.accept='.pdf,.jpg,.jpeg,.png,.webp';
  input.style.display='none';document.body.appendChild(input);
  let chosen=false;
  input.addEventListener('change',()=>{chosen=true;const file=input.files?.[0]||null;input.remove();resolve(file);},{once:true});
  input.addEventListener('cancel',()=>{if(!chosen){input.remove();resolve(null);}},{once:true});
  input.click();
 });
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-ems-file]');if(!button)return;
 button.disabled=true;
 try{
  const {data,error}=await supabaseClient.storage.from('ems-supporting-documents')
   .createSignedUrl(button.dataset.emsFile,120);
  if(error)throw error;
  window.open(data.signedUrl,'_blank','noopener,noreferrer');
 }catch(error){alert('Unable to open document: '+error.message);}
 finally{button.disabled=false;}
});

document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-ems-archive]');
 if(!button)return;
 await loadEmsUserProfile();
 if(!emsUserProfile?.is_admin){alert('Only administrators can delete EMS vehicles. Signed in as '+(emsSession?.user?.email||'unknown')+'.');return;}
 const c=emsCases.find(x=>String(x.id)===button.dataset.emsArchive);
 if(!c)return;
 const name=c.registration_no||c.vin||c.ems_no;
 if(!confirm('Remove '+name+' from the active EMS dashboard?\n\nIts history and documents will be preserved.'))return;
 const confirmation=prompt('FINAL CONFIRMATION: Type the word DELETE (not a comment or reason) to archive '+name+'.\\n\\nThe vehicle and its documents will be preserved.');
 if(confirmation===null)return;
 if(confirmation.trim().toUpperCase()!=='DELETE'){
  alert('Vehicle was NOT deleted. Please type DELETE in the confirmation field, not a comment.');
  return;
 }
 button.disabled=true;
 try{
  const {error}=await supabaseClient.rpc('archive_ems_case',{p_case_id:c.id});
  if(error)throw error;
  const {data:verified,error:verifyError}=await supabaseClient.from('ems_cases').select('id,workflow_status').eq('id',c.id).single();
  if(verifyError)throw new Error('Archive requested, but status could not be verified: '+verifyError.message);
  if(!['archived','deleted'].includes(String(verified.workflow_status||'').trim().toLowerCase()))throw new Error('Archive did not change workflow_status (current value: '+(verified.workflow_status||'blank')+'). Database archive_ems_case function needs inspection.');
  if(String(emsSelectedCase?.id)===String(c.id))closeEmsWorkflow();
  await loadEmsCases();
  alert('Vehicle archived. Its history has been preserved.');
 }catch(error){alert('Unable to archive EMS vehicle: '+error.message);}
 finally{button.disabled=false;}
});

/* EMS Excel bulk import: previews before writing to LIVE, skips existing job cards. */
let emsImportRows=[];
const emsBulkPanel=()=>document.getElementById('emsBulkUploadPanel');
document.getElementById('emsBulkUploadButton')?.addEventListener('click',()=>{
 emsBulkPanel()?.classList.remove('hidden');
 emsBulkPanel()?.scrollIntoView({behavior:'smooth'});
});
document.getElementById('emsBulkCloseButton')?.addEventListener('click',()=>emsBulkPanel()?.classList.add('hidden'));
document.getElementById('emsBulkFile')?.addEventListener('change',async event=>{
 const summary=document.getElementById('emsBulkSummary'),preview=document.getElementById('emsBulkPreview');
 const commit=document.getElementById('emsBulkCommitButton');
 commit.disabled=true;emsImportRows=[];
 try{
  if(!window.XLSX)throw Error('Excel reader unavailable. Check internet connection.');
  const file=event.target.files?.[0];if(!file)return;
  const workbook=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});
  const rows=XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{defval:''});
  if(!rows.length)throw Error('Spreadsheet has no data rows.');
  const required=['RO Number','Date Created','Customer Name','VIN Number','Registration Number'];
  for(const header of required)if(!(header in rows[0]))throw Error('Missing required column: '+header);
  const existing=new Set(emsCases.map(c=>String(c.job_card_no||'').trim().toUpperCase()).filter(Boolean));
  const seen=new Set();
  const dateString=value=>{
   if(value instanceof Date&&!isNaN(value))return value.toISOString().slice(0,10);
   if(typeof value==='number'){const d=XLSX.SSF.parse_date_code(value);if(d)return [d.y,String(d.m).padStart(2,'0'),String(d.d).padStart(2,'0')].join('-');}
   const d=new Date(value);return isNaN(d)?'':d.toISOString().slice(0,10);
  };
  emsImportRows=rows.map((row,index)=>{
   const job=String(row['RO Number']||'').trim(),vin=String(row['VIN Number']||'').trim();
   const customer=String(row['Customer Name']||'').trim(),registration=String(row['Registration Number']||'').trim();
   const date=dateString(row['Date Created']);
   const key=job.toUpperCase();
   const reason=!job||!vin||!customer||!date?'Missing required data':existing.has(key)?'Already in EMS':seen.has(key)?'Duplicate in file':'';
   seen.add(key);
   const sourceStatus=String(row['Job Status']||'').trim();
   const phase=sourceStatus.toUpperCase()==='WIP'?3:2;
   return {index:index+2,job,vin,customer,registration,date,reason,sourceStatus,phase,
    advisor:String(row['Service Advisor']||'').trim(),jobType:String(row['Job Type']||'').trim(),
    company:String(row['Co Number']||'').trim(),description:String(row['Customer States / Delete Reason']||'').trim()};
  });
  const valid=emsImportRows.filter(x=>!x.reason);
  summary.textContent=rows.length+' rows found · '+valid.length+' ready · '+(rows.length-valid.length)+' skipped. Status mapping: Estimate → Phase 2; WIP → Phase 3.';
  preview.innerHTML='<table class="ems-import-table"><thead><tr><th>Row</th><th>Job Card</th><th>Registration</th><th>Customer</th><th>Phase</th><th>Result</th></tr></thead><tbody>'+
   emsImportRows.map(x=>'<tr><td>'+x.index+'</td><td>'+emsEscape(x.job)+'</td><td>'+emsEscape(x.registration)+'</td><td>'+emsEscape(x.customer)+'</td><td>'+x.phase+'</td><td>'+emsEscape(x.reason||'Ready')+'</td></tr>').join('')+'</tbody></table>';
  commit.disabled=!valid.length;
 }catch(error){summary.textContent='Import preview failed: '+error.message;preview.innerHTML='';}
});
document.getElementById('emsBulkCommitButton')?.addEventListener('click',async event=>{
 const button=event.currentTarget,valid=emsImportRows.filter(x=>!x.reason);
 if(!valid.length)return;
 if(!confirm('Import '+valid.length+' EMS vehicles into the LIVE database?'))return;
 button.disabled=true;
 const summary=document.getElementById('emsBulkSummary');
 let imported=0,failed=[];
 try{
  const {data:{user},error:authError}=await supabaseClient.auth.getUser();
  if(authError||!user)throw authError||Error('Please sign in');
  // Reload immediately before import to prevent obvious duplicate job cards.
  const {data:current,error:readError}=await supabaseClient.from('ems_cases').select('job_card_no');
  if(readError)throw readError;
  const existing=new Set((current||[]).map(x=>String(x.job_card_no||'').trim().toUpperCase()));
  for(const x of valid){
   if(existing.has(x.job.toUpperCase())){failed.push(x.job+': already exists');continue;}
   const started=x.date+'T08:00:00+02:00';
   const payload={ems_no:'EMS-IMP-'+x.job.replace(/[^A-Za-z0-9]/g,'').slice(0,30),
    vin:x.vin,registration_no:x.registration||null,vehicle_make:'Not specified',vehicle_model:'Not specified',
    customer_name:x.customer,job_card_no:x.job,booking_date:x.date,
    booking_details:x.description||'Existing EMS job imported',
    notes:['Bulk import 11 Nov 2026','Service advisor: '+x.advisor,'Source job status: '+x.sourceStatus,
     'Job type: '+x.jobType,'Company: '+x.company].join(' | '),
    workflow_status:x.sourceStatus.toUpperCase()==='WIP'?'Repairs in Progress':'Estimate',
    current_phase:x.phase,current_step:1,started_at:started,current_step_started_at:started,
    updated_at:new Date().toISOString(),created_by:user.id};
   const {error}=await supabaseClient.from('ems_cases').insert(payload);
   if(error)failed.push(x.job+': '+error.message);
   else{imported++;existing.add(x.job.toUpperCase());}
  }
  summary.textContent=imported+' vehicles imported; '+failed.length+' skipped or failed. '+failed.slice(0,8).join(' | ');
  await loadEmsCases();
  emsImportRows=[];document.getElementById('emsBulkFile').value='';
 }catch(error){summary.textContent='Import stopped: '+error.message;}
 finally{button.disabled=true;}
});

document.addEventListener('change',event=>{
 const input=event.target.closest('[data-ems-attachment]');
 if(!input)return;
 const label=document.querySelector('[data-ems-file-name="'+input.dataset.emsAttachment+'"]');
 if(label)label.textContent=input.files?.[0]?.name||'No file selected';
});

/* Admin correction of an existing EMS job card number. */
document.getElementById('emsEditJobNumberButton')?.addEventListener('click',async()=>{
 await loadEmsUserProfile();
 if(!emsUserProfile?.is_admin){alert('Administrator permission required to edit job numbers.');return;}
 const c=emsSelectedCase;
 if(!c)return;
 const next=prompt('Correct job card number for '+(c.registration_no||c.vin)+':',c.job_card_no||'');
 if(next===null)return;
 const value=next.trim();
 if(!value){alert('Job card number cannot be empty.');return;}
 if(value===String(c.job_card_no||'').trim())return;
 if(!confirm('Change job card number from '+(c.job_card_no||'-')+' to '+value+'?'))return;
 try{
  const {data,error}=await supabaseClient.from('ems_cases').update({job_card_no:value}).eq('id',c.id).select('id,job_card_no').single();
  if(error)throw error;
  if(!data)throw new Error('Update was not confirmed by the database.');
  await loadEmsCases();
  openEmsWorkflow(c.id);
  alert('Job card number updated successfully.');
 }catch(error){alert('Unable to update job card number: '+error.message);}
});
